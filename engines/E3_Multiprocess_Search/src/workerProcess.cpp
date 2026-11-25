#include "workerProcess.h"
#include "ipcManager.h"
#include "synchronizationManager.h"

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <chrono>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>

namespace e3 {

namespace {

bool isSupportedTaskMode(const std::string& mode) {
  return mode == "normal" ||
         mode == "fail" ||
         mode == "abnormal" ||
         mode == "hang" ||
         mode == "invalid_msg" ||
         mode == "crash_with_mutex";
}

bool appendSynchronizedRecord(
    const std::string& mutexName,
    const std::string& sharedLogPath,
    int workerId,
    DWORD pid,
    const std::string& taskId,
    int iterations,
    bool crashWhileHolding) {
  if (mutexName.empty() || sharedLogPath.empty()) {
    return true;
  }

  NamedMutex mutex;
  std::string err;
  if (!mutex.createOrOpen(mutexName, err)) {
    std::cerr << "[Worker " << workerId << "] Failed to open mutex: " << err << '\n';
    return false;
  }

  for (int iter = 1; iter <= iterations; ++iter) {
    MutexAcquireResult acq = mutex.acquire(kDefaultSyncTimeoutMs);
    if (!acq.acquired) {
      std::cerr << "[Worker " << workerId << "] Failed to acquire mutex: " << acq.errorMessage << '\n';
      return false;
    }

    if (crashWhileHolding) {
      std::cerr << "[Worker " << workerId << "] Crashing intentionally while holding Named Mutex.\n";
      std::cerr.flush();
      TerminateProcess(GetCurrentProcess(), 98);
      return false;
    }

    {
      std::ofstream out(sharedLogPath, std::ios::app);
      if (!out.is_open()) {
        mutex.release();
        return false;
      }
      out << "worker=" << workerId
          << "|pid=" << pid
          << "|task=" << taskId
          << "|iter=" << iter
          << "|abandoned_recovered=" << (acq.abandoned ? "true" : "false")
          << "\n";
      out.flush();
    }

    mutex.release();
  }

  return true;
}

} // namespace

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
      if (!isSupportedTaskMode(outConfig.taskMode)) {
        outError = "Unsupported --task-mode.";
        return false;
      }
    } else if (arg == "--pipe") {
      if (i + 1 >= argc) {
        outError = "Missing value after --pipe.";
        return false;
      }
      outConfig.pipeName = argv[++i];
    } else if (arg == "--mutex") {
      if (i + 1 >= argc) {
        outError = "Missing value after --mutex.";
        return false;
      }
      outConfig.mutexName = argv[++i];
    } else if (arg == "--shared-log") {
      if (i + 1 >= argc) {
        outError = "Missing value after --shared-log.";
        return false;
      }
      outConfig.sharedLogPath = argv[++i];
    } else if (arg == "--sync-iters") {
      if (i + 1 >= argc) {
        outError = "Missing value after --sync-iters.";
        return false;
      }
      try {
        int iters = std::stoi(argv[++i]);
        if (iters <= 0) {
          outError = "--sync-iters must be positive.";
          return false;
        }
        outConfig.syncIterations = iters;
      } catch (...) {
        outError = "Invalid integer for --sync-iters.";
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

  // Standalone Step 8 modes without Named Pipe
  if (config.pipeName.empty()) {
    if (config.taskMode == "abnormal") {
      std::cerr << "[Worker " << config.workerId
                << "] Simulating abnormal worker termination (PID=" << pid << ").\n";
      std::cerr.flush();
      TerminateProcess(GetCurrentProcess(), 99);
      return 99;
    }

    if (config.taskMode == "crash_with_mutex") {
      appendSynchronizedRecord(
          config.mutexName,
          config.sharedLogPath,
          config.workerId,
          pid,
          "sync-crash",
          1,
          true);
      return 98;
    }

    if (!config.mutexName.empty() && !config.sharedLogPath.empty()) {
      if (!appendSynchronizedRecord(
              config.mutexName,
              config.sharedLogPath,
              config.workerId,
              pid,
              "sync-task-" + std::to_string(config.workerId),
              config.syncIterations,
              false)) {
        return 2;
      }
    }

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

  // Step 9 IPC Mode: Connect to Coordinator Named Pipe
  NamedPipeClient pipeClient;
  IpcOperationResult connRes = pipeClient.connect(config.pipeName, kDefaultIpcTimeoutMs);
  if (!connRes.ok) {
    std::cerr << "[Worker " << config.workerId << "] Named Pipe connect failed: "
              << connRes.errorMessage << '\n';
    return 3;
  }

  // Receive TaskMessage from Coordinator
  std::string rawTask;
  IpcOperationResult recvRes = pipeClient.receiveMessage(rawTask, kDefaultIpcTimeoutMs);
  if (!recvRes.ok) {
    std::cerr << "[Worker " << config.workerId << "] Failed to receive task: "
              << recvRes.errorMessage << '\n';
    return 3;
  }

  TaskMessage task;
  std::string parseError;
  if (!parseTaskMessage(rawTask, task, parseError)) {
    ResultMessage errResult{
        "unknown",
        config.workerId,
        pid,
        "FAIL",
        "Task parse error: " + parseError};
    pipeClient.sendMessage(serializeResultMessage(errResult), kDefaultIpcTimeoutMs);
    return 2;
  }

  // Failure simulations requested by tests
  if (config.taskMode == "abnormal") {
    std::cerr.flush();
    TerminateProcess(GetCurrentProcess(), 99);
    return 99;
  }

  if (config.taskMode == "hang") {
    // Exceeds approved 5000 ms timeout so coordinator tests timeout detection
    Sleep(6500);
    return 0;
  }

  if (config.taskMode == "invalid_msg") {
    pipeClient.sendMessage("CORRUPT_FRAME_WITHOUT_FIELDS\n", kDefaultIpcTimeoutMs);
    return 2;
  }

  const auto start = std::chrono::steady_clock::now();

  if (config.taskMode == "crash_with_mutex") {
    appendSynchronizedRecord(
        config.mutexName,
        config.sharedLogPath,
        config.workerId,
        pid,
        task.taskId,
        1,
        true);
    return 98;
  }

  if (config.taskMode == "fail") {
    ResultMessage failMsg{
        task.taskId,
        config.workerId,
        pid,
        "FAIL",
        "Simulated task execution failure"};
    pipeClient.sendMessage(serializeResultMessage(failMsg), kDefaultIpcTimeoutMs);
    return 2;
  }

  // Execute bounded test task and synchronize optional shared resource write
  long long checksum = 0;
  const int startVal = (config.workerId - 1) * 100 + 1;
  const int endVal = config.workerId * 100;
  for (int i = startVal; i <= endVal; ++i) {
    checksum += i;
  }

  if (!appendSynchronizedRecord(
          config.mutexName,
          config.sharedLogPath,
          config.workerId,
          pid,
          task.taskId,
          config.syncIterations,
          false)) {
    ResultMessage failMsg{
        task.taskId,
        config.workerId,
        pid,
        "FAIL",
        "Synchronized resource write failed"};
    pipeClient.sendMessage(serializeResultMessage(failMsg), kDefaultIpcTimeoutMs);
    return 2;
  }

  const auto end = std::chrono::steady_clock::now();
  const auto elapsedMs =
      std::chrono::duration_cast<std::chrono::milliseconds>(end - start).count();

  std::ostringstream summary;
  summary << "checksum=" << checksum << ";elapsed_ms=" << elapsedMs
          << ";payload=" << task.payload;

  ResultMessage okMsg{
      task.taskId,
      config.workerId,
      pid,
      "OK",
      summary.str()};

  IpcOperationResult sendRes = pipeClient.sendMessage(
      serializeResultMessage(okMsg),
      kDefaultIpcTimeoutMs);
  pipeClient.close();

  if (!sendRes.ok) {
    std::cerr << "[Worker " << config.workerId << "] Failed to send result: "
              << sendRes.errorMessage << '\n';
    return 3;
  }

  std::cout << "[Worker " << config.workerId << "] Completed IPC task " << task.taskId
            << " (PID=" << pid << ").\n";
  return 0;
}

} // namespace e3
