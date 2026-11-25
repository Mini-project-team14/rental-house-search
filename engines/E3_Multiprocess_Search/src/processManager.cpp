#include "processManager.h"

#include <sstream>

namespace e3 {

ProcessManager::~ProcessManager() {
  cleanup();
}

std::string ProcessManager::getCurrentExecutablePath() {
  char buffer[MAX_PATH] = {0};
  DWORD length = GetModuleFileNameA(nullptr, buffer, MAX_PATH);
  if (length == 0 || length >= MAX_PATH) {
    return "";
  }
  return std::string(buffer, length);
}

bool ProcessManager::spawnWorker(
    const std::string& executablePath,
    int workerId,
    const std::string& taskMode) {
  WorkerLaunchOptions opts;
  opts.taskMode = taskMode;
  return spawnWorkerWithOptions(executablePath, workerId, opts);
}

bool ProcessManager::spawnWorkerWithOptions(
    const std::string& executablePath,
    int workerId,
    const WorkerLaunchOptions& options) {
  WorkerProcessInfo info;
  info.workerId = workerId;
  info.status = WorkerStatus::PENDING;

  if (executablePath.empty() || workerId <= 0) {
    info.status = WorkerStatus::STARTUP_FAILED;
    info.errorMessage = "Invalid executable path or workerId.";
    workers_.push_back(info);
    return false;
  }

  std::ostringstream cmdStream;
  cmdStream << "\"" << executablePath << "\" --worker --worker-id " << workerId
            << " --task-mode " << options.taskMode;
  if (options.persistent) {
    cmdStream << " --persistent";
  }
  if (options.allowTestFaults) {
    cmdStream << " --allow-test-faults";
  }
  if (!options.pipeName.empty()) {
    cmdStream << " --pipe \"" << options.pipeName << "\"";
  }
  if (!options.mutexName.empty()) {
    cmdStream << " --mutex \"" << options.mutexName << "\"";
  }
  if (!options.sharedLogPath.empty()) {
    cmdStream << " --shared-log \"" << options.sharedLogPath << "\"";
  }
  if (!options.runnerScriptPath.empty()) {
    cmdStream << " --runner \"" << options.runnerScriptPath << "\"";
  }
  if (options.syncIterations > 1) {
    cmdStream << " --sync-iters " << options.syncIterations;
  }

  std::string cmdLine = cmdStream.str();

  STARTUPINFOA si;
  ZeroMemory(&si, sizeof(si));
  si.cb = sizeof(si);

  PROCESS_INFORMATION pi;
  ZeroMemory(&pi, sizeof(pi));

  std::vector<char> mutableCmd(cmdLine.begin(), cmdLine.end());
  mutableCmd.push_back('\0');

  BOOL created = CreateProcessA(
      nullptr,
      mutableCmd.data(),
      nullptr,
      nullptr,
      FALSE,
      0,
      nullptr,
      nullptr,
      &si,
      &pi);

  if (!created) {
    DWORD err = GetLastError();
    info.status = WorkerStatus::STARTUP_FAILED;
    info.exitCode = err;
    info.errorMessage = "CreateProcessA failed with Win32 error code " + std::to_string(err);
    workers_.push_back(info);
    return false;
  }

  CloseHandle(pi.hThread);

  info.processId = pi.dwProcessId;
  info.processHandle = pi.hProcess;
  info.status = WorkerStatus::RUNNING;
  workers_.push_back(info);
  return true;
}

bool ProcessManager::isWorkerAlive(int workerId) const {
  for (const auto& worker : workers_) {
    if (worker.workerId == workerId && worker.processHandle != nullptr) {
      return WaitForSingleObject(worker.processHandle, 0) == WAIT_TIMEOUT;
    }
  }
  return false;
}

DWORD ProcessManager::getWorkerProcessId(int workerId) const {
  for (const auto& worker : workers_) {
    if (worker.workerId == workerId) {
      return worker.processId;
    }
  }
  return 0;
}

void ProcessManager::terminateWorker(int workerId, DWORD exitCode) {
  for (auto& worker : workers_) {
    if (worker.workerId == workerId && worker.processHandle != nullptr) {
      if (WaitForSingleObject(worker.processHandle, 0) == WAIT_TIMEOUT) {
        TerminateProcess(worker.processHandle, exitCode);
        WaitForSingleObject(worker.processHandle, 2000);
      }
      worker.status = WorkerStatus::ABNORMAL_EXIT;
      worker.exitCode = exitCode;
      worker.errorMessage = "Worker terminated due to timeout or shutdown.";
    }
  }
}

void ProcessManager::removeWorkerRecord(int workerId) {
  for (auto it = workers_.begin(); it != workers_.end();) {
    if (it->workerId == workerId) {
      if (it->processHandle != nullptr) {
        if (WaitForSingleObject(it->processHandle, 0) == WAIT_TIMEOUT) {
          TerminateProcess(it->processHandle, 1);
          WaitForSingleObject(it->processHandle, 1000);
        }
        CloseHandle(it->processHandle);
      }
      it = workers_.erase(it);
    } else {
      ++it;
    }
  }
}

void ProcessManager::waitForAllWorkers(DWORD timeoutMs) {
  for (auto& worker : workers_) {
    if (worker.status != WorkerStatus::RUNNING || worker.processHandle == nullptr) {
      continue;
    }

    DWORD waitResult = WaitForSingleObject(worker.processHandle, timeoutMs);
    if (waitResult == WAIT_TIMEOUT) {
      TerminateProcess(worker.processHandle, 124);
      worker.status = WorkerStatus::ABNORMAL_EXIT;
      worker.exitCode = 124;
      worker.errorMessage = "Worker process timed out and was terminated.";
      continue;
    }

    if (waitResult != WAIT_OBJECT_0) {
      worker.status = WorkerStatus::ABNORMAL_EXIT;
      worker.errorMessage = "WaitForSingleObject failed.";
      continue;
    }

    DWORD exitCode = 0;
    if (!GetExitCodeProcess(worker.processHandle, &exitCode)) {
      worker.status = WorkerStatus::ABNORMAL_EXIT;
      worker.errorMessage = "GetExitCodeProcess failed.";
      continue;
    }

    worker.exitCode = exitCode;
    if (exitCode == 0) {
      worker.status = WorkerStatus::COMPLETED;
    } else if (exitCode == 1 || exitCode == 2) {
      worker.status = WorkerStatus::FAILED;
      worker.errorMessage = "Worker exited with task failure code " + std::to_string(exitCode);
    } else {
      worker.status = WorkerStatus::ABNORMAL_EXIT;
      worker.errorMessage = "Worker terminated abnormally with exit code " + std::to_string(exitCode);
    }
  }
}

void ProcessManager::cleanup() {
  for (auto& worker : workers_) {
    if (worker.processHandle != nullptr) {
      if (WaitForSingleObject(worker.processHandle, 0) == WAIT_TIMEOUT) {
        TerminateProcess(worker.processHandle, 1);
        WaitForSingleObject(worker.processHandle, 1000);
        worker.status = WorkerStatus::ABNORMAL_EXIT;
      }
      CloseHandle(worker.processHandle);
      worker.processHandle = nullptr;
    }
  }
}

const std::vector<WorkerProcessInfo>& ProcessManager::getWorkers() const {
  return workers_;
}

bool ProcessManager::allHandlesClosed() const {
  for (const auto& worker : workers_) {
    if (worker.processHandle != nullptr) {
      return false;
    }
  }
  return true;
}

std::string workerStatusToString(WorkerStatus status) {
  switch (status) {
    case WorkerStatus::PENDING:
      return "PENDING";
    case WorkerStatus::RUNNING:
      return "RUNNING";
    case WorkerStatus::COMPLETED:
      return "COMPLETED";
    case WorkerStatus::FAILED:
      return "FAILED";
    case WorkerStatus::STARTUP_FAILED:
      return "STARTUP_FAILED";
    case WorkerStatus::ABNORMAL_EXIT:
      return "ABNORMAL_EXIT";
  }
  return "UNKNOWN";
}

} // namespace e3
