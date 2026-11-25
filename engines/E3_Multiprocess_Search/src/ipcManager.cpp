#include "ipcManager.h"

#include <sstream>
#include <vector>

namespace e3 {

namespace {

std::vector<std::string> splitPipeFields(const std::string& input, char delimiter) {
  std::vector<std::string> parts;
  std::string current;
  for (char ch : input) {
    if (ch == '\n' || ch == '\r') {
      continue;
    }
    if (ch == delimiter) {
      parts.push_back(current);
      current.clear();
    } else {
      current.push_back(ch);
    }
  }
  parts.push_back(current);
  return parts;
}

bool containsDisallowedDelimiter(const std::string& value) {
  return value.find('|') != std::string::npos ||
         value.find('\n') != std::string::npos ||
         value.find('\r') != std::string::npos;
}

IpcOperationResult writeOverlappedPipe(
    HANDLE handle,
    const std::string& message,
    DWORD timeoutMs) {
  IpcOperationResult result;
  if (handle == INVALID_HANDLE_VALUE) {
    result.errorMessage = "Pipe handle is invalid.";
    return result;
  }

  HANDLE eventHandle = CreateEventA(nullptr, TRUE, FALSE, nullptr);
  if (eventHandle == nullptr) {
    result.win32Error = GetLastError();
    result.errorMessage = "Failed to create overlapped write event.";
    return result;
  }

  OVERLAPPED ov;
  ZeroMemory(&ov, sizeof(ov));
  ov.hEvent = eventHandle;

  DWORD bytesWritten = 0;
  BOOL writeOk = WriteFile(
      handle,
      message.data(),
      static_cast<DWORD>(message.size()),
      &bytesWritten,
      &ov);

  if (!writeOk) {
    DWORD err = GetLastError();
    if (err == ERROR_IO_PENDING) {
      DWORD waitRes = WaitForSingleObject(eventHandle, timeoutMs);
      if (waitRes == WAIT_TIMEOUT) {
        CancelIoEx(handle, &ov);
        CloseHandle(eventHandle);
        result.timedOut = true;
        result.errorMessage = "Timed out writing to Named Pipe.";
        return result;
      }
      if (waitRes != WAIT_OBJECT_0 ||
          !GetOverlappedResult(handle, &ov, &bytesWritten, FALSE)) {
        DWORD ovErr = GetLastError();
        CloseHandle(eventHandle);
        result.win32Error = ovErr;
        result.brokenPipe = (ovErr == ERROR_BROKEN_PIPE || ovErr == ERROR_NO_DATA);
        result.errorMessage = "Named Pipe write failed with Win32 error " + std::to_string(ovErr);
        return result;
      }
    } else {
      CloseHandle(eventHandle);
      result.win32Error = err;
      result.brokenPipe = (err == ERROR_BROKEN_PIPE || err == ERROR_NO_DATA);
      result.errorMessage = "WriteFile failed with Win32 error " + std::to_string(err);
      return result;
    }
  }

  CloseHandle(eventHandle);
  result.ok = (bytesWritten == message.size());
  if (!result.ok) {
    result.errorMessage = "Incomplete write to Named Pipe.";
  }
  return result;
}

IpcOperationResult readOverlappedPipe(
    HANDLE handle,
    std::string& outMessage,
    DWORD timeoutMs) {
  outMessage.clear();
  IpcOperationResult result;
  if (handle == INVALID_HANDLE_VALUE) {
    result.errorMessage = "Pipe handle is invalid.";
    return result;
  }

  HANDLE eventHandle = CreateEventA(nullptr, TRUE, FALSE, nullptr);
  if (eventHandle == nullptr) {
    result.win32Error = GetLastError();
    result.errorMessage = "Failed to create overlapped read event.";
    return result;
  }

  std::vector<char> buffer(kPipeBufferSize, '\0');
  OVERLAPPED ov;
  ZeroMemory(&ov, sizeof(ov));
  ov.hEvent = eventHandle;

  DWORD bytesRead = 0;
  BOOL readOk = ReadFile(
      handle,
      buffer.data(),
      static_cast<DWORD>(buffer.size()),
      &bytesRead,
      &ov);

  if (!readOk) {
    DWORD err = GetLastError();
    if (err == ERROR_IO_PENDING) {
      DWORD waitRes = WaitForSingleObject(eventHandle, timeoutMs);
      if (waitRes == WAIT_TIMEOUT) {
        CancelIoEx(handle, &ov);
        CloseHandle(eventHandle);
        result.timedOut = true;
        result.errorMessage = "Timed out waiting for Named Pipe message.";
        return result;
      }
      if (waitRes != WAIT_OBJECT_0 ||
          !GetOverlappedResult(handle, &ov, &bytesRead, FALSE)) {
        DWORD ovErr = GetLastError();
        CloseHandle(eventHandle);
        result.win32Error = ovErr;
        result.brokenPipe = (ovErr == ERROR_BROKEN_PIPE || ovErr == ERROR_NO_DATA);
        result.errorMessage = "Named Pipe read failed with Win32 error " + std::to_string(ovErr);
        return result;
      }
    } else if (err == ERROR_MORE_DATA) {
      // Message larger than single buffer chunk: append and read remainder
      outMessage.append(buffer.data(), bytesRead);
      while (true) {
        ZeroMemory(&ov, sizeof(ov));
        ResetEvent(eventHandle);
        ov.hEvent = eventHandle;
        DWORD moreBytes = 0;
        BOOL moreOk = ReadFile(
            handle,
            buffer.data(),
            static_cast<DWORD>(buffer.size()),
            &moreBytes,
            &ov);
        if (moreOk) {
          outMessage.append(buffer.data(), moreBytes);
          break;
        }
        DWORD moreErr = GetLastError();
        if (moreErr == ERROR_MORE_DATA) {
          outMessage.append(buffer.data(), moreBytes);
          continue;
        }
        if (moreErr == ERROR_IO_PENDING) {
          if (WaitForSingleObject(eventHandle, timeoutMs) != WAIT_OBJECT_0 ||
              !GetOverlappedResult(handle, &ov, &moreBytes, FALSE)) {
            CloseHandle(eventHandle);
            result.errorMessage = "Failed reading remainder of Named Pipe message.";
            return result;
          }
          outMessage.append(buffer.data(), moreBytes);
          break;
        }
        CloseHandle(eventHandle);
        result.win32Error = moreErr;
        result.errorMessage = "Error reading remainder of message.";
        return result;
      }
      CloseHandle(eventHandle);
      result.ok = true;
      return result;
    } else {
      CloseHandle(eventHandle);
      result.win32Error = err;
      result.brokenPipe = (err == ERROR_BROKEN_PIPE || err == ERROR_NO_DATA);
      result.errorMessage = "ReadFile failed with Win32 error " + std::to_string(err);
      return result;
    }
  }

  CloseHandle(eventHandle);
  outMessage.assign(buffer.data(), bytesRead);
  result.ok = !outMessage.empty();
  if (!result.ok) {
    result.errorMessage = "Received empty message from Named Pipe.";
  }
  return result;
}

} // namespace

std::string serializeTaskMessage(const TaskMessage& msg) {
  if (msg.taskId.empty() || msg.workerId <= 0 || msg.payload.empty()) {
    return "";
  }
  if (containsDisallowedDelimiter(msg.taskId) || containsDisallowedDelimiter(msg.payload)) {
    return "";
  }
  std::ostringstream oss;
  oss << "TASK|" << msg.taskId << "|" << msg.workerId << "|" << msg.payload << "\n";
  return oss.str();
}

bool parseTaskMessage(const std::string& raw, TaskMessage& outMsg, std::string& outError) {
  const auto parts = splitPipeFields(raw, '|');
  if (parts.size() != 4) {
    outError = "Invalid TASK message format: expected 4 pipe-delimited fields.";
    return false;
  }
  if (parts[0] != "TASK") {
    outError = "Invalid message type: expected TASK prefix.";
    return false;
  }
  if (parts[1].empty() || parts[3].empty()) {
    outError = "TASK message missing taskId or payload.";
    return false;
  }
  try {
    int workerId = std::stoi(parts[2]);
    if (workerId <= 0) {
      outError = "TASK workerId must be positive.";
      return false;
    }
    outMsg.taskId = parts[1];
    outMsg.workerId = workerId;
    outMsg.payload = parts[3];
    return true;
  } catch (...) {
    outError = "TASK workerId is not a valid integer.";
    return false;
  }
}

std::string serializeResultMessage(const ResultMessage& msg) {
  if (msg.taskId.empty() || msg.workerId <= 0 || msg.processId == 0 ||
      (msg.status != "OK" && msg.status != "FAIL") || msg.summary.empty()) {
    return "";
  }
  if (containsDisallowedDelimiter(msg.taskId) || containsDisallowedDelimiter(msg.summary)) {
    return "";
  }
  std::ostringstream oss;
  oss << "RESULT|" << msg.taskId << "|" << msg.workerId << "|" << msg.processId
      << "|" << msg.status << "|" << msg.summary << "\n";
  return oss.str();
}

bool parseResultMessage(const std::string& raw, ResultMessage& outMsg, std::string& outError) {
  const auto parts = splitPipeFields(raw, '|');
  if (parts.size() != 6) {
    outError = "Invalid RESULT message format: expected 6 pipe-delimited fields.";
    return false;
  }
  if (parts[0] != "RESULT") {
    outError = "Invalid message type: expected RESULT prefix.";
    return false;
  }
  if (parts[1].empty() || parts[5].empty()) {
    outError = "RESULT message missing taskId or summary.";
    return false;
  }
  if (parts[4] != "OK" && parts[4] != "FAIL") {
    outError = "RESULT status must be OK or FAIL.";
    return false;
  }
  try {
    int workerId = std::stoi(parts[2]);
    unsigned long pid = std::stoul(parts[3]);
    if (workerId <= 0 || pid == 0) {
      outError = "RESULT workerId and processId must be positive.";
      return false;
    }
    outMsg.taskId = parts[1];
    outMsg.workerId = workerId;
    outMsg.processId = pid;
    outMsg.status = parts[4];
    outMsg.summary = parts[5];
    return true;
  } catch (...) {
    outError = "RESULT workerId or processId is not numeric.";
    return false;
  }
}

std::string buildWorkerPipeName(unsigned long coordinatorPid, unsigned long runId, int workerId) {
  std::ostringstream oss;
  oss << "\\\\.\\pipe\\e3_search_" << coordinatorPid << "_" << runId << "_w" << workerId;
  return oss.str();
}

NamedPipeServer::~NamedPipeServer() {
  close();
}

NamedPipeServer::NamedPipeServer(NamedPipeServer&& other) noexcept
    : pipeHandle_(other.pipeHandle_),
      connected_(other.connected_),
      pipeName_(std::move(other.pipeName_)) {
  other.pipeHandle_ = INVALID_HANDLE_VALUE;
  other.connected_ = false;
}

NamedPipeServer& NamedPipeServer::operator=(NamedPipeServer&& other) noexcept {
  if (this != &other) {
    close();
    pipeHandle_ = other.pipeHandle_;
    connected_ = other.connected_;
    pipeName_ = std::move(other.pipeName_);
    other.pipeHandle_ = INVALID_HANDLE_VALUE;
    other.connected_ = false;
  }
  return *this;
}

bool NamedPipeServer::create(const std::string& pipeName, std::string& outError) {
  close();
  pipeName_ = pipeName;

  pipeHandle_ = CreateNamedPipeA(
      pipeName.c_str(),
      PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED,
      PIPE_TYPE_MESSAGE | PIPE_READMODE_MESSAGE | PIPE_WAIT,
      1,
      kPipeBufferSize,
      kPipeBufferSize,
      kDefaultIpcTimeoutMs,
      nullptr);

  if (pipeHandle_ == INVALID_HANDLE_VALUE) {
    DWORD err = GetLastError();
    outError = "CreateNamedPipeA failed with Win32 error " + std::to_string(err);
    return false;
  }
  return true;
}

IpcOperationResult NamedPipeServer::waitForClient(DWORD timeoutMs) {
  IpcOperationResult result;
  if (pipeHandle_ == INVALID_HANDLE_VALUE) {
    result.errorMessage = "Named pipe server is not initialized.";
    return result;
  }

  HANDLE eventHandle = CreateEventA(nullptr, TRUE, FALSE, nullptr);
  if (eventHandle == nullptr) {
    result.win32Error = GetLastError();
    result.errorMessage = "Failed to create connect event.";
    return result;
  }

  OVERLAPPED ov;
  ZeroMemory(&ov, sizeof(ov));
  ov.hEvent = eventHandle;

  BOOL ok = ConnectNamedPipe(pipeHandle_, &ov);
  if (ok) {
    CloseHandle(eventHandle);
    connected_ = true;
    result.ok = true;
    return result;
  }

  DWORD err = GetLastError();
  if (err == ERROR_PIPE_CONNECTED) {
    CloseHandle(eventHandle);
    connected_ = true;
    result.ok = true;
    return result;
  }

  if (err == ERROR_IO_PENDING) {
    DWORD waitRes = WaitForSingleObject(eventHandle, timeoutMs);
    if (waitRes == WAIT_TIMEOUT) {
      CancelIoEx(pipeHandle_, &ov);
      CloseHandle(eventHandle);
      result.timedOut = true;
      result.errorMessage = "Timed out waiting for worker to connect to Named Pipe.";
      return result;
    }

    DWORD dummy = 0;
    if (waitRes == WAIT_OBJECT_0 && GetOverlappedResult(pipeHandle_, &ov, &dummy, FALSE)) {
      CloseHandle(eventHandle);
      connected_ = true;
      result.ok = true;
      return result;
    }
    err = GetLastError();
  }

  CloseHandle(eventHandle);
  result.win32Error = err;
  result.errorMessage = "ConnectNamedPipe failed with Win32 error " + std::to_string(err);
  return result;
}

IpcOperationResult NamedPipeServer::sendMessage(const std::string& message, DWORD timeoutMs) {
  return writeOverlappedPipe(pipeHandle_, message, timeoutMs);
}

IpcOperationResult NamedPipeServer::receiveMessage(std::string& outMessage, DWORD timeoutMs) {
  return readOverlappedPipe(pipeHandle_, outMessage, timeoutMs);
}

void NamedPipeServer::close() {
  if (pipeHandle_ != INVALID_HANDLE_VALUE) {
    if (connected_) {
      DisconnectNamedPipe(pipeHandle_);
      connected_ = false;
    }
    CloseHandle(pipeHandle_);
    pipeHandle_ = INVALID_HANDLE_VALUE;
  }
}

bool NamedPipeServer::isOpen() const {
  return pipeHandle_ != INVALID_HANDLE_VALUE;
}

const std::string& NamedPipeServer::pipeName() const {
  return pipeName_;
}

NamedPipeClient::~NamedPipeClient() {
  close();
}

IpcOperationResult NamedPipeClient::connect(const std::string& pipeName, DWORD timeoutMs) {
  close();
  IpcOperationResult result;
  const ULONGLONG deadline = GetTickCount64() + timeoutMs;

  while (true) {
    pipeHandle_ = CreateFileA(
        pipeName.c_str(),
        GENERIC_READ | GENERIC_WRITE,
        0,
        nullptr,
        OPEN_EXISTING,
        FILE_FLAG_OVERLAPPED,
        nullptr);

    if (pipeHandle_ != INVALID_HANDLE_VALUE) {
      DWORD mode = PIPE_READMODE_MESSAGE;
      if (!SetNamedPipeHandleState(pipeHandle_, &mode, nullptr, nullptr)) {
        result.win32Error = GetLastError();
        result.errorMessage = "SetNamedPipeHandleState failed.";
        close();
        return result;
      }
      result.ok = true;
      return result;
    }

    DWORD err = GetLastError();
    if (err != ERROR_PIPE_BUSY && err != ERROR_FILE_NOT_FOUND) {
      result.win32Error = err;
      result.errorMessage = "CreateFileA failed on Named Pipe with error " + std::to_string(err);
      return result;
    }

    const ULONGLONG now = GetTickCount64();
    if (now >= deadline) {
      result.timedOut = true;
      result.win32Error = err;
      result.errorMessage = "Timed out connecting to Named Pipe.";
      return result;
    }

    DWORD remaining = static_cast<DWORD>(deadline - now);
    DWORD waitSlice = remaining < 100 ? remaining : 100;
    if (err == ERROR_PIPE_BUSY) {
      WaitNamedPipeA(pipeName.c_str(), waitSlice);
    } else {
      Sleep(waitSlice < 10 ? waitSlice : 10);
    }
  }
}

IpcOperationResult NamedPipeClient::sendMessage(const std::string& message, DWORD timeoutMs) {
  return writeOverlappedPipe(pipeHandle_, message, timeoutMs);
}

IpcOperationResult NamedPipeClient::receiveMessage(std::string& outMessage, DWORD timeoutMs) {
  return readOverlappedPipe(pipeHandle_, outMessage, timeoutMs);
}

void NamedPipeClient::close() {
  if (pipeHandle_ != INVALID_HANDLE_VALUE) {
    CloseHandle(pipeHandle_);
    pipeHandle_ = INVALID_HANDLE_VALUE;
  }
}

bool NamedPipeClient::isConnected() const {
  return pipeHandle_ != INVALID_HANDLE_VALUE;
}

} // namespace e3
