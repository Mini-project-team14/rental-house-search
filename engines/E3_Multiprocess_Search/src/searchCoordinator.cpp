#include "searchCoordinator.h"

#include <atomic>
#include <chrono>
#include <set>

namespace e3 {

namespace {
std::atomic<unsigned long> gRunSequence{1};
}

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

IpcCoordinatorReport SearchCoordinator::runIpcSearchWorkload(
    const std::string& executablePath,
    const std::vector<SearchTaskRequest>& tasks,
    const CoordinatorIpcOptions& options) {
  const auto totalStart = std::chrono::steady_clock::now();

  IpcCoordinatorReport report;
  report.coordinatorProcessId = GetCurrentProcessId();
  report.totalTasks = static_cast<int>(tasks.size());

  if (tasks.empty()) {
    report.allResourcesCleaned = true;
    return report;
  }

  const unsigned long runId = gRunSequence.fetch_add(1);
  const std::string mutexName = buildLocalMutexName(report.coordinatorProcessId, runId);

  NamedMutex coordinatorMutex;
  std::string mutexErr;
  if (!coordinatorMutex.createOrOpen(mutexName, mutexErr)) {
    for (size_t i = 0; i < tasks.size(); ++i) {
      report.failedTasks += 1;
      report.results.push_back(CollectedTaskResult{
          tasks[i].taskId,
          static_cast<int>(i + 1),
          0,
          false,
          false,
          false,
          true,
          WorkerStatus::STARTUP_FAILED,
          "",
          "Synchronization setup failed: " + mutexErr});
    }
    return report;
  }

  // Prevent duplicate task IDs in a single coordinator batch
  std::set<std::string> seenTaskIds;
  struct ActiveWorkerSlot {
    int workerId = 0;
    SearchTaskRequest task;
    NamedPipeServer pipeServer;
    bool pipeCreated = false;
    bool spawned = false;
    bool taskSent = false;
    std::string initError;
  };

  std::vector<ActiveWorkerSlot> slots(tasks.size());
  ProcessManager processManager;

  // 1. Create Named Pipes and spawn all independent OS worker processes concurrently
  for (size_t i = 0; i < tasks.size(); ++i) {
    ActiveWorkerSlot& slot = slots[i];
    slot.workerId = static_cast<int>(i + 1);
    slot.task = tasks[i];
    if (slot.task.taskId.empty()) {
      slot.task.taskId = "task-" + std::to_string(slot.workerId);
    }

    if (!seenTaskIds.insert(slot.task.taskId).second) {
      slot.initError = "Duplicate taskId detected: " + slot.task.taskId;
      continue;
    }

    const std::string pipeName =
        buildWorkerPipeName(report.coordinatorProcessId, runId, slot.workerId);
    std::string pipeErr;
    if (!slot.pipeServer.create(pipeName, pipeErr)) {
      slot.initError = pipeErr;
      continue;
    }
    slot.pipeCreated = true;

    WorkerLaunchOptions launchOpts;
    launchOpts.taskMode = slot.task.taskMode;
    launchOpts.pipeName = pipeName;
    launchOpts.mutexName = mutexName;
    launchOpts.sharedLogPath = options.sharedLogPath;
    launchOpts.syncIterations = options.syncIterations;

    slot.spawned = processManager.spawnWorkerWithOptions(
        executablePath,
        slot.workerId,
        launchOpts);
    if (!slot.spawned) {
      slot.initError = "Failed to spawn worker process.";
    }
  }

  // 2. Distribute tasks over Named Pipes (5000 ms timeout, fail-fast, no automatic retry)
  const auto ipcStart = std::chrono::steady_clock::now();
  for (auto& slot : slots) {
    if (!slot.pipeCreated || !slot.spawned) {
      continue;
    }

    IpcOperationResult connRes = slot.pipeServer.waitForClient(options.timeoutMs);
    if (!connRes.ok) {
      slot.initError = connRes.errorMessage;
      if (connRes.timedOut) {
        processManager.terminateWorker(slot.workerId, 124);
      }
      continue;
    }

    const std::string serializedTask = serializeTaskMessage(TaskMessage{
        slot.task.taskId,
        slot.workerId,
        slot.task.payload});
    if (serializedTask.empty()) {
      slot.initError = "Invalid task payload or taskId cannot contain delimiters.";
      continue;
    }

    IpcOperationResult sendRes = slot.pipeServer.sendMessage(serializedTask, options.timeoutMs);
    if (!sendRes.ok) {
      slot.initError = sendRes.errorMessage;
      if (sendRes.timedOut) {
        processManager.terminateWorker(slot.workerId, 124);
      }
      continue;
    }

    slot.taskSent = true;
  }

  // 3. Collect and validate results from workers, synchronizing aggregation under Win32 Named Mutex
  std::vector<CollectedTaskResult> collectedResults;
  collectedResults.reserve(slots.size());

  for (auto& slot : slots) {
    CollectedTaskResult res;
    res.taskId = slot.task.taskId;
    res.workerId = slot.workerId;

    if (!slot.taskSent) {
      res.success = false;
      res.communicationError = true;
      res.errorMessage = slot.initError.empty() ? "Task could not be dispatched." : slot.initError;
    } else {
      std::string rawReply;
      IpcOperationResult recvRes = slot.pipeServer.receiveMessage(rawReply, options.timeoutMs);
      if (!recvRes.ok) {
        res.success = false;
        res.timedOut = recvRes.timedOut;
        res.communicationError = true;
        res.errorMessage = recvRes.errorMessage;
        if (recvRes.timedOut) {
          processManager.terminateWorker(slot.workerId, 124);
        }
      } else {
        ResultMessage parsed;
        std::string parseErr;
        if (!parseResultMessage(rawReply, parsed, parseErr)) {
          res.success = false;
          res.invalidMessage = true;
          res.errorMessage = parseErr;
        } else if (parsed.taskId != slot.task.taskId || parsed.workerId != slot.workerId) {
          res.success = false;
          res.invalidMessage = true;
          res.errorMessage = "Mismatched taskId or workerId in worker IPC response.";
        } else {
          res.processId = parsed.processId;
          res.summary = parsed.summary;
          res.success = (parsed.status == "OK");
          if (!res.success) {
            res.errorMessage = parsed.summary;
          }
        }
      }
    }

    slot.pipeServer.close();

    // Protect shared result aggregation with Win32 Named Mutex
    MutexAcquireResult lockRes = coordinatorMutex.acquire(options.timeoutMs);
    report.totalSyncWaitMs += lockRes.waitTimeMs;
    if (lockRes.abandoned) {
      report.abandonedMutexRecoveries += 1;
    }
    if (!lockRes.acquired) {
      res.success = false;
      res.errorMessage = "Mutex acquisition failed: " + lockRes.errorMessage;
      collectedResults.push_back(res);
    } else {
      collectedResults.push_back(res);
      coordinatorMutex.release();
    }
  }
  const auto ipcEnd = std::chrono::steady_clock::now();
  report.ipcCommunicationMs =
      std::chrono::duration<double, std::milli>(ipcEnd - ipcStart).count();

  // 4. Wait for child processes to finish cleanly and correlate OS exit statuses
  processManager.waitForAllWorkers(options.timeoutMs);
  const auto& procWorkers = processManager.getWorkers();

  for (auto& res : collectedResults) {
    for (const auto& pw : procWorkers) {
      if (pw.workerId == res.workerId) {
        res.processId = res.processId != 0 ? res.processId : pw.processId;
        res.processStatus = pw.status;
        if (pw.status == WorkerStatus::ABNORMAL_EXIT || pw.status == WorkerStatus::STARTUP_FAILED) {
          if (res.success) {
            res.success = false;
            res.errorMessage = pw.errorMessage;
          }
        }
        break;
      }
    }

    if (res.success) {
      report.completedTasks += 1;
    } else {
      report.failedTasks += 1;
      if (res.timedOut) {
        report.timedOutTasks += 1;
      }
      if (res.invalidMessage) {
        report.invalidMessageTasks += 1;
      }
    }
  }

  report.results = std::move(collectedResults);

  // 5. Release all child handles and Win32 Named Mutex
  processManager.cleanup();
  coordinatorMutex.close();

  bool pipesClosed = true;
  for (const auto& slot : slots) {
    if (slot.pipeServer.isOpen()) {
      pipesClosed = false;
      break;
    }
  }
  report.allResourcesCleaned =
      processManager.allHandlesClosed() && pipesClosed && !coordinatorMutex.isOpen();

  const auto totalEnd = std::chrono::steady_clock::now();
  report.totalExecutionMs =
      std::chrono::duration<double, std::milli>(totalEnd - totalStart).count();

  return report;
}

} // namespace e3
