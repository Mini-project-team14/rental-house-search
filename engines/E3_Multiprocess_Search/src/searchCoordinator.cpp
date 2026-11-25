#include "searchCoordinator.h"

#include <iostream>

namespace e3 {

std::vector<SearchTaskPlaceholder> SearchCoordinator::prepareTestTasks(int workerCount) const {
  std::vector<SearchTaskPlaceholder> tasks;
  if (workerCount <= 0) {
    return tasks;
  }

  tasks.reserve(static_cast<size_t>(workerCount));
  for (int i = 1; i <= workerCount; ++i) {
    tasks.push_back(SearchTaskPlaceholder{
        i,
        "Step 8 Test Task for Worker " + std::to_string(i)});
  }
  return tasks;
}

CoordinatorReport SearchCoordinator::runTestWorkload(
    const std::string& executablePath,
    int workerCount,
    const std::string& taskMode) {
  CoordinatorReport report;
  report.coordinatorProcessId = GetCurrentProcessId();

  const auto tasks = prepareTestTasks(workerCount);
  report.totalWorkers = static_cast<int>(tasks.size());

  ProcessManager manager;
  for (const auto& task : tasks) {
    manager.spawnWorker(executablePath, task.workerId, taskMode);
  }

  manager.waitForAllWorkers();

  for (const auto& worker : manager.getWorkers()) {
    switch (worker.status) {
      case WorkerStatus::COMPLETED:
        report.completedWorkers += 1;
        break;
      case WorkerStatus::FAILED:
        report.failedWorkers += 1;
        break;
      case WorkerStatus::STARTUP_FAILED:
        report.startupFailedWorkers += 1;
        break;
      case WorkerStatus::ABNORMAL_EXIT:
        report.abnormalExitWorkers += 1;
        break;
      default:
        break;
    }

    report.results.push_back(WorkerResultPlaceholder{
        worker.workerId,
        worker.processId,
        worker.status,
        worker.exitCode,
        worker.errorMessage});
  }

  manager.cleanup();
  return report;
}

} // namespace e3
