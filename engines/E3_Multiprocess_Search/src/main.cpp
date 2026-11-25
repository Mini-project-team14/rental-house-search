#include "searchCoordinator.h"
#include "workerProcess.h"

#include <cstdlib>
#include <iostream>
#include <string>
#include <vector>

namespace {

std::string getEnvOrDefault(const char* name, const std::string& fallback) {
  const char* val = std::getenv(name);
  return (val && *val) ? std::string(val) : fallback;
}

std::string resolveDefaultRunnerPath(const std::string& exePath) {
  const std::string fromEnv = getEnvOrDefault("E4_RUNNER_PATH", "");
  if (!fromEnv.empty()) {
    return fromEnv;
  }

  // Resolve relative to <repo>/engines/E3_Multiprocess_Search/build/e3_coordinator.exe
  size_t pos = exePath.rfind("\\engines\\E3_Multiprocess_Search\\");
  if (pos == std::string::npos) {
    pos = exePath.rfind("/engines/E3_Multiprocess_Search/");
  }
  if (pos != std::string::npos) {
    return exePath.substr(0, pos) +
           "\\engines\\E4_Search_and_Ranking\\src\\workerRunner.js";
  }
  return "..\\E4_Search_and_Ranking\\src\\workerRunner.js";
}

} // namespace

int main(int argc, char* argv[]) {
  if (e3::isWorkerInvocation(argc, argv)) {
    e3::WorkerTaskConfig config;
    std::string parseError;
    if (!e3::parseWorkerArgs(argc, argv, config, parseError)) {
      std::cerr << "[Worker] Argument error: " << parseError << '\n';
      return 1;
    }
    return e3::executeWorkerTask(config);
  }

  bool serveMode = false;
  bool useIpc = true;
  bool allowTestFaults = (getEnvOrDefault("E3_ALLOW_TEST_FAULTS", "0") == "1");
  int workerCount = std::stoi(getEnvOrDefault("E3_WORKER_COUNT", "2"));
  std::string pipeName = getEnvOrDefault("E3_COORDINATOR_PIPE", "\\\\.\\pipe\\e3_coordinator");
  std::string runnerPath;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--serve") {
      serveMode = true;
    } else if (arg == "--no-ipc") {
      useIpc = false;
    } else if (arg == "--ipc") {
      useIpc = true;
    } else if (arg == "--allow-test-faults") {
      allowTestFaults = true;
    } else if ((arg == "--workers" || arg == "-w") && i + 1 < argc) {
      workerCount = std::stoi(argv[++i]);
    } else if (arg == "--pipe" && i + 1 < argc) {
      pipeName = argv[++i];
    } else if (arg == "--runner" && i + 1 < argc) {
      runnerPath = argv[++i];
    } else {
      try {
        workerCount = std::stoi(arg);
      } catch (...) {
        std::cerr << "[Coordinator] Unknown or invalid argument: " << arg << '\n';
        return 1;
      }
    }
  }

  if (workerCount <= 0) {
    std::cerr << "[Coordinator] Worker count must be a positive integer.\n";
    return 1;
  }

  const std::string exePath = e3::ProcessManager::getCurrentExecutablePath();
  if (exePath.empty()) {
    std::cerr << "[Coordinator] Could not resolve executable path.\n";
    return 1;
  }

  e3::SearchCoordinator coordinator;

  if (serveMode) {
    e3::PersistentServerConfig srvCfg;
    srvCfg.coordinatorPipeName = pipeName;
    srvCfg.workerCount = workerCount;
    srvCfg.timeoutMs = static_cast<DWORD>(std::stoul(getEnvOrDefault("E3_TIMEOUT_MS", "5000")));
    srvCfg.runnerScriptPath = runnerPath.empty() ? resolveDefaultRunnerPath(exePath) : runnerPath;
    srvCfg.allowTestFaults = allowTestFaults;
    return coordinator.runPersistentServer(exePath, srvCfg);
  }

  if (!useIpc) {
    const e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, workerCount, "normal");
    std::cout << "\n[Coordinator PID=" << report.coordinatorProcessId << "] Step 8 Summary:\n"
              << "  Total Workers: " << report.totalWorkers << '\n'
              << "  Completed:     " << report.completedWorkers << '\n';
    return (report.completedWorkers == report.totalWorkers) ? 0 : 1;
  }

  std::vector<e3::SearchTaskRequest> tasks;
  for (int i = 1; i <= workerCount; ++i) {
    tasks.push_back(e3::SearchTaskRequest{
        "task-" + std::to_string(i),
        "shard=" + std::to_string(i) + ";query=rental_house_pg",
        "normal"});
  }

  const e3::IpcCoordinatorReport report = coordinator.runIpcSearchWorkload(exePath, tasks);

  std::cout << "\n[Coordinator PID=" << report.coordinatorProcessId << "] Step 9 IPC Summary:\n"
            << "  Total Tasks:        " << report.totalTasks << '\n'
            << "  Completed Tasks:    " << report.completedTasks << '\n'
            << "  Failed Tasks:       " << report.failedTasks << '\n'
            << "  TimedOut Tasks:     " << report.timedOutTasks << '\n'
            << "  Invalid Messages:   " << report.invalidMessageTasks << '\n'
            << "  Total Time (ms):    " << report.totalExecutionMs << '\n'
            << "  IPC Overhead (ms):  " << report.ipcCommunicationMs << '\n'
            << "  Sync Wait (ms):     " << report.totalSyncWaitMs << '\n'
            << "  Resources Cleaned:  " << (report.allResourcesCleaned ? "YES" : "NO") << '\n';

  for (const auto& res : report.results) {
    std::cout << "  - " << res.taskId
              << " | Worker " << res.workerId
              << " | OS PID=" << res.processId
              << " | Status=" << (res.success ? "OK" : "FAIL")
              << " | Summary=" << res.summary << '\n';
  }

  return (report.completedTasks == report.totalTasks) ? 0 : 1;
}
