#ifndef E3_SEARCH_COORDINATOR_H
#define E3_SEARCH_COORDINATOR_H

#include "ipcManager.h"
#include "processManager.h"
#include "synchronizationManager.h"

#include <string>
#include <vector>

namespace e3 {

struct SearchTaskPlaceholder {
  int workerId = 0;
  std::string taskLabel;
};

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

// Step 9 IPC & Synchronization Task / Result structures
struct SearchTaskRequest {
  std::string taskId;
  std::string payload;
  std::string taskMode = "normal";
};

struct CoordinatorIpcOptions {
  DWORD timeoutMs = kDefaultIpcTimeoutMs; // Approved: 5000 ms
  std::string sharedLogPath;
  int syncIterations = 1;
};

struct CollectedTaskResult {
  std::string taskId;
  int workerId = 0;
  unsigned long processId = 0;
  bool success = false;
  bool timedOut = false;
  bool invalidMessage = false;
  bool communicationError = false;
  WorkerStatus processStatus = WorkerStatus::PENDING;
  std::string summary;
  std::string errorMessage;
};

struct IpcCoordinatorReport {
  unsigned long coordinatorProcessId = 0;
  int totalTasks = 0;
  int completedTasks = 0;
  int failedTasks = 0;
  int timedOutTasks = 0;
  int invalidMessageTasks = 0;
  int abandonedMutexRecoveries = 0;
  double totalExecutionMs = 0.0;
  double ipcCommunicationMs = 0.0;
  double totalSyncWaitMs = 0.0;
  bool allResourcesCleaned = false;
  std::vector<CollectedTaskResult> results;
};

// Step 10 Persistent Coordinator Server configuration
struct PersistentServerConfig {
  std::string coordinatorPipeName = "\\\\.\\pipe\\e3_coordinator";
  std::string runnerScriptPath;
  int workerCount = 2;
  DWORD timeoutMs = kDefaultIpcTimeoutMs; // 5000 ms
  bool allowTestFaults = false;
};

/**
 * Coordinates worker process creation, Named Pipe IPC task/result exchange,
 * Win32 Named Mutex synchronization, and persistent E2 <-> E3 <-> E4 search service.
 */
class SearchCoordinator {
public:
  std::vector<SearchTaskPlaceholder> prepareTestTasks(int workerCount) const;

  // Step 8 standalone process verification workload
  CoordinatorReport runTestWorkload(
      const std::string& executablePath,
      int workerCount,
      const std::string& taskMode = "normal");

  // Step 9 Named Pipe IPC + Win32 Named Mutex workload (no automatic retry)
  IpcCoordinatorReport runIpcSearchWorkload(
      const std::string& executablePath,
      const std::vector<SearchTaskRequest>& tasks,
      const CoordinatorIpcOptions& options = CoordinatorIpcOptions{});

  // Step 10 persistent Windows Named Pipe server on \\.\pipe\e3_coordinator
  int runPersistentServer(
      const std::string& executablePath,
      const PersistentServerConfig& config);
};

} // namespace e3

#endif // E3_SEARCH_COORDINATOR_H
