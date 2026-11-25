#include "nodeBridge.h"

#include <vector>

namespace e3 {

namespace {

std::wstring utf8ToWide(const std::string& str) {
  if (str.empty()) {
    return L"";
  }
  int len = MultiByteToWideChar(CP_UTF8, 0, str.c_str(), static_cast<int>(str.size()), nullptr, 0);
  if (len <= 0) {
    return L"";
  }
  std::wstring out(static_cast<size_t>(len), L'\0');
  MultiByteToWideChar(CP_UTF8, 0, str.c_str(), static_cast<int>(str.size()), &out[0], len);
  return out;
}

} // namespace

NodeBridge::~NodeBridge() {
  stop();
}

bool NodeBridge::start(const std::string& runnerScriptPath, std::string& outError) {
  stop();
  if (runnerScriptPath.empty()) {
    outError = "E4 workerRunner script path is empty.";
    return false;
  }

  SECURITY_ATTRIBUTES sa;
  ZeroMemory(&sa, sizeof(sa));
  sa.nLength = sizeof(sa);
  sa.bInheritHandle = TRUE;
  sa.lpSecurityDescriptor = nullptr;

  HANDLE stdinRead = nullptr;
  HANDLE stdinWrite = nullptr;
  HANDLE stdoutRead = nullptr;
  HANDLE stdoutWrite = nullptr;

  if (!CreatePipe(&stdinRead, &stdinWrite, &sa, 0)) {
    outError = "CreatePipe (stdin) failed with error " + std::to_string(GetLastError());
    return false;
  }
  if (!SetHandleInformation(stdinWrite, HANDLE_FLAG_INHERIT, 0)) {
    CloseHandle(stdinRead);
    CloseHandle(stdinWrite);
    outError = "SetHandleInformation (stdinWrite) failed.";
    return false;
  }

  if (!CreatePipe(&stdoutRead, &stdoutWrite, &sa, 0)) {
    CloseHandle(stdinRead);
    CloseHandle(stdinWrite);
    outError = "CreatePipe (stdout) failed with error " + std::to_string(GetLastError());
    return false;
  }
  if (!SetHandleInformation(stdoutRead, HANDLE_FLAG_INHERIT, 0)) {
    CloseHandle(stdinRead);
    CloseHandle(stdinWrite);
    CloseHandle(stdoutRead);
    CloseHandle(stdoutWrite);
    outError = "SetHandleInformation (stdoutRead) failed.";
    return false;
  }

  STARTUPINFOW si;
  ZeroMemory(&si, sizeof(si));
  si.cb = sizeof(si);
  si.dwFlags = STARTF_USESTDHANDLES;
  si.hStdInput = stdinRead;
  si.hStdOutput = stdoutWrite;
  si.hStdError = GetStdHandle(STD_ERROR_HANDLE);

  PROCESS_INFORMATION pi;
  ZeroMemory(&pi, sizeof(pi));

  std::wstring wideScript = utf8ToWide(runnerScriptPath);
  std::wstring cmdLine = L"node.exe \"" + wideScript + L"\"";
  std::vector<wchar_t> mutableCmd(cmdLine.begin(), cmdLine.end());
  mutableCmd.push_back(L'\0');

  BOOL created = CreateProcessW(
      nullptr,
      mutableCmd.data(),
      nullptr,
      nullptr,
      TRUE,
      0,
      nullptr,
      nullptr,
      &si,
      &pi);

  // Close child pipe ends in parent immediately so EOF/broken-pipe works reliably
  CloseHandle(stdinRead);
  CloseHandle(stdoutWrite);

  if (!created) {
    DWORD err = GetLastError();
    CloseHandle(stdinWrite);
    CloseHandle(stdoutRead);
    outError = "CreateProcessW failed to launch node.exe E4 runner (Win32 error " +
               std::to_string(err) + ")";
    return false;
  }

  CloseHandle(pi.hThread);
  stdinWrite_ = stdinWrite;
  stdoutRead_ = stdoutRead;
  nodeProcess_ = pi.hProcess;
  nodePid_ = pi.dwProcessId;
  readBuffer_.clear();
  return true;
}

bool NodeBridge::readLineWithTimeout(
    std::string& outLine,
    DWORD timeoutMs,
    bool& outTimedOut,
    std::string& outError) {
  outLine.clear();
  outTimedOut = false;
  const ULONGLONG deadline = GetTickCount64() + timeoutMs;

  while (true) {
    size_t nlPos = readBuffer_.find('\n');
    if (nlPos != std::string::npos) {
      outLine = readBuffer_.substr(0, nlPos);
      if (!outLine.empty() && outLine.back() == '\r') {
        outLine.pop_back();
      }
      readBuffer_.erase(0, nlPos + 1);
      return true;
    }

    DWORD bytesAvail = 0;
    if (!PeekNamedPipe(stdoutRead_, nullptr, 0, nullptr, &bytesAvail, nullptr)) {
      DWORD err = GetLastError();
      outError = "Node E4 runner stdout pipe closed (Win32 error " + std::to_string(err) + ")";
      return false;
    }

    if (bytesAvail > 0) {
      std::vector<char> buf(bytesAvail > 8192 ? 8192 : bytesAvail);
      DWORD bytesRead = 0;
      if (!ReadFile(stdoutRead_, buf.data(), static_cast<DWORD>(buf.size()), &bytesRead, nullptr) ||
          bytesRead == 0) {
        outError = "Failed reading from Node E4 runner pipe.";
        return false;
      }
      readBuffer_.append(buf.data(), bytesRead);
      continue;
    }

    if (WaitForSingleObject(nodeProcess_, 0) == WAIT_OBJECT_0) {
      // Drain any trailing bytes before reporting exit
      DWORD finalAvail = 0;
      if (PeekNamedPipe(stdoutRead_, nullptr, 0, nullptr, &finalAvail, nullptr) && finalAvail > 0) {
        continue;
      }
      outError = "Persistent Node E4 runner exited unexpectedly.";
      return false;
    }

    if (GetTickCount64() >= deadline) {
      outTimedOut = true;
      outError = "Timed out waiting for Node E4 runner response.";
      return false;
    }

    Sleep(5);
  }
}

bool NodeBridge::sendJsonRequest(
    const std::string& jsonLine,
    std::string& outJsonLine,
    DWORD timeoutMs,
    bool& outTimedOut,
    std::string& outError) {
  outTimedOut = false;
  if (!isRunning()) {
    outError = "Persistent Node E4 runner is not running.";
    return false;
  }

  std::string payload = jsonLine;
  if (payload.empty() || payload.back() != '\n') {
    payload.push_back('\n');
  }

  DWORD totalWritten = 0;
  while (totalWritten < payload.size()) {
    DWORD chunkWritten = 0;
    if (!WriteFile(
            stdinWrite_,
            payload.data() + totalWritten,
            static_cast<DWORD>(payload.size() - totalWritten),
            &chunkWritten,
            nullptr)) {
      outError = "Failed writing JSON request to Node E4 runner stdin (error " +
                 std::to_string(GetLastError()) + ")";
      return false;
    }
    totalWritten += chunkWritten;
  }

  return readLineWithTimeout(outJsonLine, timeoutMs, outTimedOut, outError);
}

void NodeBridge::stop() {
  if (stdinWrite_ != nullptr) {
    if (nodeProcess_ != nullptr && WaitForSingleObject(nodeProcess_, 0) == WAIT_TIMEOUT) {
      const std::string shutdownCmd = "{\"op\":\"shutdown\"}\n";
      DWORD written = 0;
      WriteFile(stdinWrite_, shutdownCmd.data(), static_cast<DWORD>(shutdownCmd.size()), &written, nullptr);
    }
    CloseHandle(stdinWrite_);
    stdinWrite_ = nullptr;
  }

  if (nodeProcess_ != nullptr) {
    if (WaitForSingleObject(nodeProcess_, 500) == WAIT_TIMEOUT) {
      TerminateProcess(nodeProcess_, 1);
      WaitForSingleObject(nodeProcess_, 1000);
    }
    CloseHandle(nodeProcess_);
    nodeProcess_ = nullptr;
  }

  if (stdoutRead_ != nullptr) {
    CloseHandle(stdoutRead_);
    stdoutRead_ = nullptr;
  }

  nodePid_ = 0;
  readBuffer_.clear();
}

bool NodeBridge::isRunning() const {
  return nodeProcess_ != nullptr && WaitForSingleObject(nodeProcess_, 0) == WAIT_TIMEOUT;
}

DWORD NodeBridge::nodeProcessId() const {
  return nodePid_;
}

} // namespace e3
