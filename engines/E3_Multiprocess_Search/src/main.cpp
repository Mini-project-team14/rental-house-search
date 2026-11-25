#include "searchCoordinator.h"
#include "workerProcess.h"

#include <iostream>
#include <string>
#include <vector>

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

  bool useIpc = true;
  int workerCount = 3;

  for (int i = 1; i < argc; ++i) {
    std::string arg = argv[i];
    if (arg == "--no-ipc") {
      useIpc = false;
    } else if (arg == "--ipc") {
      useIpc = true;
    } else {
      try {
        workerCount = std::stoi(arg);
      } catch (...) {
        std::cerr << "[Coordinator] Invalid worker count argument: " << arg << '\n';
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
