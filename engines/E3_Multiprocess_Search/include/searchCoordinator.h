#ifndef E3_SEARCH_COORDINATOR_H
#define E3_SEARCH_COORDINATOR_H

#include "processManager.h"

#include <string>
#include <vector>

namespace e3 {

/**
 * Placeholder structure for Step 9 task distribution (IPC PENDING APPROVAL).
 */
struct SearchTaskPlaceholder {
  int workerId = 0;
  std::string taskLabel;
};

/**
 * Placeholder structure for Step 9 worker result collection (IPC PENDING APPROVAL).
 */
struct WorkerResultPlaceholder {
  int workerId = 0;
  unsigned long processId = 0;
  WorkerStatus status = WorkerStatus::PENDING;
  unsigned long exitCode = 0;
  std::string errorMessage;
};

struct CoordinatorReport {
  unsigned long coordinatorProcessId = 0;
  int totalWorkers = 0;
  int completedWorkers = 0;
  int failedWorkers = 0;
  int startupFailedWorkers = 0;
  int abnormalExitWorkers = 0;
  std::vector<WorkerResultPlaceholder> results;
};

/**
 * Coordinates worker process creation, tracking, and cleanup for E3.
 * Production search distribution and IPC result merging are deferred to Step 9.
 */
class SearchCoordinator {
public:
  /**
   * Prepares placeholder test task descriptors for `workerCount` workers.
   */
  std::vector<SearchTaskPlaceholder> prepareTestTasks(int workerCount) const;

  /**
   * Spawns `workerCount` independent OS worker processes using `executablePath`,
   * waits for completion, tracks statuses, and cleans up OS handles.
   */
  CoordinatorReport runTestWorkload(
      const std::string& executablePath,
      int workerCount,
      const std::string& taskMode = "normal");
};

} // namespace e3

#endif // E3_SEARCH_COORDINATOR_H
