#include "workerProcess.h"

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <cstdlib>
#include <iostream>
#include <string>

namespace e3 {

bool isWorkerInvocation(int argc, char* argv[]) {
  for (int i = 1; i < argc; ++i) {
    if (std::string(argv[i]) == "--worker") {
      return true;
    }
  }
  return false;
}

bool parseWorkerArgs(int argc, char* argv[], WorkerTaskConfig& outConfig, std::string& outError) {
  outConfig = WorkerTaskConfig{};
  bool hasWorkerId = false;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--worker") {
      continue;
    } else if (arg == "--worker-id") {
      if (i + 1 >= argc) {
        outError = "Missing value after --worker-id.";
        return false;
      }
      try {
        int id = std::stoi(argv[++i]);
        if (id <= 0) {
          outError = "--worker-id must be a positive integer.";
          return false;
        }
        outConfig.workerId = id;
        hasWorkerId = true;
      } catch (...) {
        outError = "Invalid integer for --worker-id.";
        return false;
      }
    } else if (arg == "--task-mode") {
      if (i + 1 >= argc) {
        outError = "Missing value after --task-mode.";
        return false;
      }
      outConfig.taskMode = argv[++i];
      if (outConfig.taskMode != "normal" &&
          outConfig.taskMode != "fail" &&
          outConfig.taskMode != "abnormal") {
        outError = "Unsupported --task-mode. Expected normal, fail, or abnormal.";
        return false;
      }
    }
  }

  if (!hasWorkerId) {
    outError = "Missing required --worker-id argument.";
    return false;
  }
  return true;
}

int executeWorkerTask(const WorkerTaskConfig& config) {
  if (config.workerId <= 0) {
    std::cerr << "[Worker] Invalid worker ID: " << config.workerId << '\n';
    return 1;
  }

  const DWORD pid = GetCurrentProcessId();
  std::cout << "[Worker " << config.workerId << "] Started independent OS process (PID="
            << pid << ", mode=" << config.taskMode << ").\n";

  if (config.taskMode == "abnormal") {
    std::cerr << "[Worker " << config.workerId
              << "] Simulating abnormal worker termination (PID=" << pid << ").\n";
    std::cerr.flush();
    TerminateProcess(GetCurrentProcess(), 99);
    return 99;
  }

  // Simple Step 8 test workload (no production search or IPC)
  long long checksum = 0;
  const int startVal = (config.workerId - 1) * 100 + 1;
  const int endVal = config.workerId * 100;
  for (int i = startVal; i <= endVal; ++i) {
    checksum += i;
  }

  if (config.taskMode == "fail") {
    std::cerr << "[Worker " << config.workerId << "] Test task failed intentionally (PID="
              << pid << ").\n";
    return 2;
  }

  std::cout << "[Worker " << config.workerId << "] Completed test task (PID=" << pid
            << ", checksum=" << checksum << "). Exiting safely.\n";
  return 0;
}

} // namespace e3
