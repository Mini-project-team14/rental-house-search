#include "searchCoordinator.h"
#include "workerProcess.h"

#include <iostream>
#include <string>

int main(int argc, char* argv[]) {
  // Child OS process entry point
  if (e3::isWorkerInvocation(argc, argv)) {
    e3::WorkerTaskConfig config;
    std::string parseError;
    if (!e3::parseWorkerArgs(argc, argv, config, parseError)) {
      std::cerr << "[Worker] Argument error: " << parseError << '\n';
      return 1;
    }
    return e3::executeWorkerTask(config);
  }

  // Parent coordinator process entry point
  int workerCount = 3;
  if (argc >= 2) {
    try {
      workerCount = std::stoi(argv[1]);
    } catch (...) {
      std::cerr << "[Coordinator] Invalid worker count argument.\n";
      return 1;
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
  const e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, workerCount, "normal");

  std::cout << "\n[Coordinator PID=" << report.coordinatorProcessId << "] Summary:\n"
            << "  Total Workers: " << report.totalWorkers << '\n'
            << "  Completed:     " << report.completedWorkers << '\n'
            << "  Failed:        " << report.failedWorkers << '\n'
            << "  StartupFailed: " << report.startupFailedWorkers << '\n'
            << "  AbnormalExit:  " << report.abnormalExitWorkers << '\n';

  for (const auto& res : report.results) {
    std::cout << "  - Worker " << res.workerId
              << " | OS PID=" << res.processId
              << " | Status=" << e3::workerStatusToString(res.status)
              << " | ExitCode=" << res.exitCode << '\n';
  }

  return (report.completedWorkers == report.totalWorkers) ? 0 : 1;
}
