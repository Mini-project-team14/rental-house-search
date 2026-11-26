#include "searchCoordinator.h"
#include "jsonMini.h"
// const std::string idPayload =
//     encodePipeField("{\"op\":\"get_ids\"}");

//  allPropertyIds

// divide ids 
// for (size_t idx = 0; idx < allPropertyIds.size(); ++idx) {
//     shards[idx % config.workerCount].push_back(
//         allPropertyIds[idx]
//     );
// }

// serializeTaskMessage


// parseResultMessage(rawReply, parsed, parseErr)

#include <atomic>
#include <chrono>
#include <csignal>
#include <iostream>
#include <set>
#include <sstream>

namespace e3 {

namespace {
std::atomic<unsigned long> gRunSequence{1};
std::atomic<bool> gServerStopRequested{false};

void handleShutdownSignal(int) {
  gServerStopRequested.store(true);
}

std::string buildErrorJson(
    int statusCode,
    const std::string& code,
    const std::string& message,
    int failedWorkerId = 0) {
  std::ostringstream oss;
  oss << "{\"ok\":false,\"statusCode\":" << statusCode
      << ",\"code\":\"" << jsonmini::escapeString(code) << "\""
      << ",\"message\":\"" << jsonmini::escapeString(message) << "\"";
  if (failedWorkerId > 0) {
    oss << ",\"failed_worker_id\":" << failedWorkerId;
  }
  oss << "}";
  return oss.str();
}

std::string intVectorToJsonArray(const std::vector<int>& values) {
  std::ostringstream oss;
  oss << "[";
  for (size_t i = 0; i < values.size(); ++i) {
    if (i > 0) oss << ",";
    oss << values[i];
  }
  oss << "]";
  return oss.str();
}

} // namespace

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

int SearchCoordinator::runPersistentServer(
    const std::string& executablePath,
    const PersistentServerConfig& config) {
  if (config.workerCount <= 0 || config.runnerScriptPath.empty()) {
    std::cerr << "[E3 Server] Invalid workerCount or missing E4 runnerScriptPath.\n";
    return 1;
  }

  gServerStopRequested.store(false);
  std::signal(SIGINT, handleShutdownSignal);
  std::signal(SIGTERM, handleShutdownSignal);

  const DWORD coordinatorPid = GetCurrentProcessId();
  const unsigned long runId = gRunSequence.fetch_add(1);
  const std::string mutexName = buildLocalMutexName(coordinatorPid, runId);

  NamedMutex aggregationMutex;
  std::string mutexErr;
  if (!aggregationMutex.createOrOpen(mutexName, mutexErr)) {
    std::cerr << "[E3 Server] Failed to create Win32 Named Mutex: " << mutexErr << '\n';
    return 1;
  }

  CoordinatorPipeListener pipeListener;
  std::string listenerErr;
  if (!pipeListener.create(config.coordinatorPipeName, listenerErr)) {
    std::cerr << "[E3 Server] Failed to create coordinator pipe "
              << config.coordinatorPipeName << ": " << listenerErr << '\n';
    return 1;
  }

  struct PersistentWorkerSlot {
    int workerId = 0;
    NamedPipeServer pipeServer;
    std::string pipeName;
    bool ready = false;
  };

  std::vector<PersistentWorkerSlot> workers(static_cast<size_t>(config.workerCount));
  ProcessManager processManager;

  auto startWorkerSlot = [&](PersistentWorkerSlot& slot) -> bool {
    slot.pipeServer.close();
    processManager.removeWorkerRecord(slot.workerId);

    const unsigned long slotSeq = gRunSequence.fetch_add(1);
    slot.pipeName = buildWorkerPipeName(coordinatorPid, slotSeq, slot.workerId);
    std::string pipeErr;
    if (!slot.pipeServer.create(slot.pipeName, pipeErr)) {
      slot.ready = false;
      return false;
    }

    WorkerLaunchOptions launchOpts;
    launchOpts.persistent = true;
    launchOpts.allowTestFaults = config.allowTestFaults;
    launchOpts.taskMode = "normal";
    launchOpts.pipeName = slot.pipeName;
    launchOpts.mutexName = mutexName;
    launchOpts.runnerScriptPath = config.runnerScriptPath;

    if (!processManager.spawnWorkerWithOptions(executablePath, slot.workerId, launchOpts)) {
      slot.pipeServer.close();
      slot.ready = false;
      return false;
    }

    IpcOperationResult connRes = slot.pipeServer.waitForClient(config.timeoutMs);
    if (!connRes.ok) {
      processManager.terminateWorker(slot.workerId, 124);
      slot.pipeServer.close();
      slot.ready = false;
      return false;
    }

    slot.ready = true;
    return true;
  };

  // Start all persistent C++ worker processes (each keeps 1 persistent Node E4 runner alive)
  for (int i = 0; i < config.workerCount; ++i) {
    workers[static_cast<size_t>(i)].workerId = i + 1;
    if (!startWorkerSlot(workers[static_cast<size_t>(i)])) {
      std::cerr << "[E3 Server] Failed to start persistent Worker " << (i + 1) << ".\n";
      processManager.cleanup();
      pipeListener.close();
      aggregationMutex.close();
      return 1;
    }
  }

  // Pre-warm database connection pool on persistent workers
  for (size_t i = 0; i < workers.size(); ++i) {
    const std::string warmFrame = serializeTaskMessage(TaskMessage{
        "warmup-" + std::to_string(workers[i].workerId),
        workers[i].workerId,
        encodePipeField("{\"op\":\"get_ids\"}")});
    workers[i].pipeServer.sendMessage(warmFrame, config.timeoutMs);
    std::string dummyReply;
    workers[i].pipeServer.receiveMessage(dummyReply, config.timeoutMs);
  }

  std::cout << "[E3 Server] Listening on " << config.coordinatorPipeName
            << " (PID=" << coordinatorPid << ", workers=" << config.workerCount
            << ", timeout_ms=" << config.timeoutMs << ", retry=0).\n";
  std::cout.flush();

  unsigned long requestSeq = 1;

  while (!gServerStopRequested.load()) {
    IpcOperationResult acceptRes = pipeListener.acceptClient(250);
    if (!acceptRes.ok) {
      if (acceptRes.timedOut) {
        continue;
      }
      std::cerr << "[E3 Server] Accept failed: " << acceptRes.errorMessage << '\n';
      break;
    }

    std::string requestLine;
    IpcOperationResult readRes = pipeListener.receiveLine(requestLine, config.timeoutMs);
    if (!readRes.ok) {
      pipeListener.sendLine(
          buildErrorJson(readRes.timedOut ? 504 : 400,
                         readRes.timedOut ? "REQUEST_TIMEOUT" : "VALIDATION_ERROR",
                         readRes.errorMessage),
          config.timeoutMs);
      pipeListener.disconnectClient();
      continue;
    }

    std::string op = "search";
    jsonmini::extractTopLevelString(requestLine, "op", op);

    if (op == "ping" || op == "health") {
      std::ostringstream oss;
      oss << "{\"ok\":true,\"status\":\"ready\",\"coordinator_pid\":" << coordinatorPid
          << ",\"worker_count\":" << config.workerCount
          << ",\"timeout_ms\":" << config.timeoutMs
          << ",\"retry_count\":0}";
      pipeListener.sendLine(oss.str(), config.timeoutMs);
      pipeListener.disconnectClient();
      continue;
    }

    if (op == "shutdown") {
      pipeListener.sendLine("{\"ok\":true,\"shutdown\":true}", config.timeoutMs);
      pipeListener.disconnectClient();
      break;
    }

    // Extract search_request object (fall back to whole JSON if op=="search" wasn't wrapped)
    std::string searchRequestJson;
    if (!jsonmini::extractTopLevelRaw(requestLine, "search_request", searchRequestJson)) {
      searchRequestJson = requestLine;
    }

    // Optional test fault configuration (active only when --allow-test-faults is enabled)
    int faultWorkerId = 0;
    std::string faultMode;
    if (config.allowTestFaults) {
      std::string faultJson;
      if (jsonmini::extractTopLevelRaw(requestLine, "__test_fault", faultJson)) {
        jsonmini::extractTopLevelInt(faultJson, "worker_id", faultWorkerId);
        jsonmini::extractTopLevelString(faultJson, "mode", faultMode);
      }
    }

    const auto searchStart = std::chrono::steady_clock::now();
    const unsigned long currentReqId = requestSeq++;

    // Ensure all persistent workers are alive before starting (never retrying failed requests!)
    bool poolHealthy = true;
    int unhealthyWorkerId = 0;
    for (auto& slot : workers) {
      if (!slot.ready || !processManager.isWorkerAlive(slot.workerId)) {
        if (!startWorkerSlot(slot)) {
          poolHealthy = false;
          unhealthyWorkerId = slot.workerId;
          break;
        }
      }
    }

    if (!poolHealthy) {
      pipeListener.sendLine(
          buildErrorJson(
              503,
              "ENGINE_UNAVAILABLE",
              "Worker " + std::to_string(unhealthyWorkerId) + " is unavailable.",
              unhealthyWorkerId),
          config.timeoutMs);
      pipeListener.disconnectClient();
      continue;
    }

    // Step 1: Query E1 property IDs via Worker 1 so IDs can be partitioned across all workers
    std::vector<int> allPropertyIds;
    {
      const std::string idTaskId = "req-" + std::to_string(currentReqId) + "-ids";
      const std::string idPayload = encodePipeField("{\"op\":\"get_ids\"}");
      const std::string taskFrame = serializeTaskMessage(TaskMessage{idTaskId, 1, idPayload});
      IpcOperationResult sendRes = workers[0].pipeServer.sendMessage(taskFrame, config.timeoutMs);
      std::string replyRaw;
      IpcOperationResult recvRes = sendRes.ok
          ? workers[0].pipeServer.receiveMessage(replyRaw, config.timeoutMs)
          : sendRes;

      if (!recvRes.ok) {
        if (recvRes.timedOut) {
          processManager.terminateWorker(1, 124);
        }
        workers[0].ready = false;
        pipeListener.sendLine(
            buildErrorJson(
                recvRes.timedOut ? 504 : 503,
                recvRes.timedOut ? "REQUEST_TIMEOUT" : "ENGINE_UNAVAILABLE",
                "Worker 1 failed retrieving property IDs from E1: " + recvRes.errorMessage,
                1),
            config.timeoutMs);
        pipeListener.disconnectClient();
        continue;
      }

      ResultMessage idMsg;
      std::string parseErr;
      if (!parseResultMessage(replyRaw, idMsg, parseErr) || idMsg.taskId != idTaskId) {
        workers[0].ready = false;
        pipeListener.sendLine(
            buildErrorJson(503, "ENGINE_UNAVAILABLE", "Invalid E1 property ID response from Worker 1.", 1),
            config.timeoutMs);
        pipeListener.disconnectClient();
        continue;
      }

      const std::string idJson = decodePipeField(idMsg.summary);
      if (idMsg.status != "OK") {
        std::string errCode = "DATA_PROVIDER_ERROR";
        std::string errMsg = "E1 property ID lookup failed.";
        jsonmini::extractTopLevelString(idJson, "code", errCode);
        jsonmini::extractTopLevelString(idJson, "message", errMsg);
        int statusCode = (errCode == "DATABASE_UNAVAILABLE") ? 503 : 500;
        pipeListener.sendLine(buildErrorJson(statusCode, errCode, errMsg, 1), config.timeoutMs);
        pipeListener.disconnectClient();
        continue;
      }

      jsonmini::extractTopLevelIntArray(idJson, "property_ids", allPropertyIds);
    }

    // Step 2: Partition property IDs evenly across workers (round-robin)
    std::vector<std::vector<int>> shards(static_cast<size_t>(config.workerCount));
    for (size_t idx = 0; idx < allPropertyIds.size(); ++idx) {
      shards[idx % static_cast<size_t>(config.workerCount)].push_back(allPropertyIds[idx]);
    }

    // Step 3: Dispatch search_shard simultaneously to all workers over Windows Named Pipes
    std::vector<std::string> taskIds(static_cast<size_t>(config.workerCount));
    std::vector<bool> dispatched(static_cast<size_t>(config.workerCount), false);
    bool dispatchFailed = false;
    std::string failureJson;

    for (int i = 0; i < config.workerCount; ++i) {
      PersistentWorkerSlot& slot = workers[static_cast<size_t>(i)];
      taskIds[static_cast<size_t>(i)] =
          "req-" + std::to_string(currentReqId) + "-w" + std::to_string(slot.workerId);

      std::ostringstream payloadOss;
      payloadOss << "{\"op\":\"search_shard\",\"property_ids\":"
                 << intVectorToJsonArray(shards[static_cast<size_t>(i)])
                 << ",\"search_request\":" << searchRequestJson;
      if (config.allowTestFaults && faultWorkerId == slot.workerId && !faultMode.empty()) {
        payloadOss << ",\"__worker_fault\":\"" << jsonmini::escapeString(faultMode) << "\"";
      }
      payloadOss << "}";

      const std::string taskFrame = serializeTaskMessage(TaskMessage{
          taskIds[static_cast<size_t>(i)],
          slot.workerId,
          encodePipeField(payloadOss.str())});

      IpcOperationResult sendRes = slot.pipeServer.sendMessage(taskFrame, config.timeoutMs);
      if (!sendRes.ok) {
        if (sendRes.timedOut) {
          processManager.terminateWorker(slot.workerId, 124);
        }
        slot.ready = false;
        dispatchFailed = true;
        failureJson = buildErrorJson(
            sendRes.timedOut ? 504 : 503,
            sendRes.timedOut ? "REQUEST_TIMEOUT" : "ENGINE_UNAVAILABLE",
            "Failed dispatching search task to Worker " + std::to_string(slot.workerId) +
                ": " + sendRes.errorMessage,
            slot.workerId);
        break;
      }
      dispatched[static_cast<size_t>(i)] = true;
    }

    // Step 4: Collect responses (5000 ms timeout, no retry, Win32 Named Mutex for shared aggregation)
    std::vector<std::string> aggregatedItemObjects;
    std::vector<unsigned long> workerPids;
    int abandonedRecoveries = 0;

    for (int i = 0; i < config.workerCount; ++i) {
      if (!dispatched[static_cast<size_t>(i)]) {
        continue;
      }

      PersistentWorkerSlot& slot = workers[static_cast<size_t>(i)];
      std::string rawReply;
      IpcOperationResult recvRes = slot.pipeServer.receiveMessage(rawReply, config.timeoutMs);

      if (dispatchFailed) {
        // Drain remaining workers if an earlier worker already failed dispatch
        if (!recvRes.ok) {
          if (recvRes.timedOut) {
            processManager.terminateWorker(slot.workerId, 124);
          }
          slot.ready = false;
        }
        continue;
      }

      if (!recvRes.ok) {
        if (recvRes.timedOut) {
          processManager.terminateWorker(slot.workerId, 124);
        }
        slot.ready = false;
        dispatchFailed = true;
        failureJson = buildErrorJson(
            recvRes.timedOut ? 504 : 503,
            recvRes.timedOut ? "REQUEST_TIMEOUT" : "ENGINE_UNAVAILABLE",
            "Worker " + std::to_string(slot.workerId) +
                (recvRes.timedOut ? " timed out after 5000 ms." : " disconnected or crashed: " + recvRes.errorMessage),
            slot.workerId);
        continue;
      }

      ResultMessage parsed;
      std::string parseErr;
      if (!parseResultMessage(rawReply, parsed, parseErr) ||
          parsed.taskId != taskIds[static_cast<size_t>(i)] ||
          parsed.workerId != slot.workerId) {
        slot.ready = false;
        dispatchFailed = true;
        failureJson = buildErrorJson(
            503,
            "ENGINE_UNAVAILABLE",
            "Worker " + std::to_string(slot.workerId) + " returned an invalid IPC message: " + parseErr,
            slot.workerId);
        continue;
      }

      const std::string replyJson = decodePipeField(parsed.summary);
      if (parsed.status != "OK") {
        std::string errCode = "ENGINE_UNAVAILABLE";
        std::string errMsg = "Worker " + std::to_string(slot.workerId) + " failed executing search shard.";
        jsonmini::extractTopLevelString(replyJson, "code", errCode);
        jsonmini::extractTopLevelString(replyJson, "message", errMsg);
        int statusCode = 503;
        if (errCode == "VALIDATION_ERROR") statusCode = 400;
        else if (errCode == "REQUEST_TIMEOUT") statusCode = 504;

        dispatchFailed = true;
        failureJson = buildErrorJson(statusCode, errCode, errMsg, slot.workerId);
        continue;
      }

      std::string itemsRaw;
      if (!jsonmini::extractTopLevelRaw(replyJson, "items", itemsRaw) ||
          itemsRaw.size() < 2 || itemsRaw.front() != '[' || itemsRaw.back() != ']') {
        dispatchFailed = true;
        failureJson = buildErrorJson(
            503,
            "ENGINE_UNAVAILABLE",
            "Worker " + std::to_string(slot.workerId) + " returned malformed items array.",
            slot.workerId);
        continue;
      }

      // Synchronize shared result aggregation using Win32 Named Mutex
      MutexAcquireResult lockRes = aggregationMutex.acquire(config.timeoutMs);
      if (lockRes.abandoned) {
        abandonedRecoveries += 1;
      }
      if (!lockRes.acquired) {
        dispatchFailed = true;
        failureJson = buildErrorJson(
            504,
            "REQUEST_TIMEOUT",
            "Failed acquiring Win32 Named Mutex during result aggregation: " + lockRes.errorMessage,
            slot.workerId);
        continue;
      }

      workerPids.push_back(parsed.processId);
      const std::string inner = itemsRaw.substr(1, itemsRaw.size() - 2);
      if (!inner.empty()) {
        // Split top-level objects inside items JSON array
        size_t pos = 0;
        while (pos < inner.size()) {
          pos = jsonmini::skipWhitespace(inner, pos);
          if (pos >= inner.size()) break;
          if (inner[pos] == ',') {
            pos += 1;
            continue;
          }
          size_t objEnd = jsonmini::findValueEnd(inner, pos);
          if (objEnd == std::string::npos) break;
          aggregatedItemObjects.push_back(inner.substr(pos, objEnd - pos));
          pos = objEnd;
        }
      }

      aggregationMutex.release();
    }

    if (dispatchFailed) {
      pipeListener.sendLine(failureJson, config.timeoutMs);
      pipeListener.disconnectClient();
      // Respawn any dead worker slots for subsequent requests (without retrying the failed search)
      for (auto& slot : workers) {
        if (!slot.ready || !processManager.isWorkerAlive(slot.workerId)) {
          startWorkerSlot(slot);
        }
      }
      continue;
    }

    // Step 5: Combine aggregated items using E4 PropertyHashTable + Quick Sort (when requested)
    std::ostringstream combinedItemsArray;
    combinedItemsArray << "[";
    for (size_t k = 0; k < aggregatedItemObjects.size(); ++k) {
      if (k > 0) combinedItemsArray << ",";
      combinedItemsArray << aggregatedItemObjects[k];
    }
    combinedItemsArray << "]";

    std::ostringstream combinePayload;
    combinePayload << "{\"op\":\"combine\",\"search_request\":" << searchRequestJson
                   << ",\"items\":" << combinedItemsArray.str() << "}";

    const std::string combineTaskId = "req-" + std::to_string(currentReqId) + "-combine";
    const std::string combineFrame = serializeTaskMessage(TaskMessage{
        combineTaskId,
        1,
        encodePipeField(combinePayload.str())});

    IpcOperationResult combSend = workers[0].pipeServer.sendMessage(combineFrame, config.timeoutMs);
    std::string combRawReply;
    IpcOperationResult combRecv = combSend.ok
        ? workers[0].pipeServer.receiveMessage(combRawReply, config.timeoutMs)
        : combSend;

    if (!combRecv.ok) {
      if (combRecv.timedOut) {
        processManager.terminateWorker(1, 124);
      }
      workers[0].ready = false;
      pipeListener.sendLine(
          buildErrorJson(
              combRecv.timedOut ? 504 : 503,
              combRecv.timedOut ? "REQUEST_TIMEOUT" : "ENGINE_UNAVAILABLE",
              "Failed during E4 result combination on Worker 1: " + combRecv.errorMessage,
              1),
          config.timeoutMs);
      pipeListener.disconnectClient();
      continue;
    }

    ResultMessage combParsed;
    std::string combParseErr;
    if (!parseResultMessage(combRawReply, combParsed, combParseErr) ||
        combParsed.taskId != combineTaskId ||
        combParsed.status != "OK") {
      pipeListener.sendLine(
          buildErrorJson(503, "ENGINE_UNAVAILABLE", "E4 combination failed on Worker 1.", 1),
          config.timeoutMs);
      pipeListener.disconnectClient();
      continue;
    }

    const std::string combJson = decodePipeField(combParsed.summary);
    std::string totalResultsRaw = "0";
    std::string pageRaw = "1";
    std::string limitRaw = "20";
    std::string sortAppliedRaw = "null";
    std::string dsaMetaRaw = "{}";
    std::string finalItemsRaw = "[]";
    std::string queryStr;

    jsonmini::extractTopLevelRaw(combJson, "total_results", totalResultsRaw);
    jsonmini::extractTopLevelRaw(combJson, "page", pageRaw);
    jsonmini::extractTopLevelRaw(combJson, "limit", limitRaw);
    jsonmini::extractTopLevelRaw(combJson, "sort_applied", sortAppliedRaw);
    jsonmini::extractTopLevelRaw(combJson, "dsa_metadata", dsaMetaRaw);
    jsonmini::extractTopLevelRaw(combJson, "items", finalItemsRaw);
    jsonmini::extractTopLevelString(searchRequestJson, "query", queryStr);

    const auto searchEnd = std::chrono::steady_clock::now();
    const double totalMs =
        std::chrono::duration<double, std::milli>(searchEnd - searchStart).count();

    std::ostringstream workerPidsJson;
    workerPidsJson << "[";
    for (size_t idx = 0; idx < workerPids.size(); ++idx) {
      if (idx > 0) workerPidsJson << ",";
      workerPidsJson << workerPids[idx];
    }
    workerPidsJson << "]";

    std::ostringstream finalResponse;
    finalResponse << "{\"ok\":true,\"data\":{"
                  << "\"query\":\"" << jsonmini::escapeString(queryStr) << "\","
                  << "\"total_results\":" << totalResultsRaw << ","
                  << "\"page\":" << pageRaw << ","
                  << "\"limit\":" << limitRaw << ","
                  << "\"sort_applied\":" << sortAppliedRaw << ","
                  << "\"engine_source\":\"E3_Multiprocess_Search -> E4_Search_and_Ranking -> E1_Persistent_Index_Management\","
                  << "\"ipc_mechanism\":\"WINDOWS_NAMED_PIPES\","
                  << "\"sync_mechanism\":\"WIN32_NAMED_MUTEX\","
                  << "\"worker_count\":" << config.workerCount << ","
                  << "\"worker_pids\":" << workerPidsJson.str() << ","
                  << "\"abandoned_mutex_recoveries\":" << abandonedRecoveries << ","
                  << "\"dsa_metadata\":" << dsaMetaRaw << ","
                  << "\"execution_time_ms\":" << totalMs << ","
                  << "\"items\":" << finalItemsRaw
                  << "}}";

    pipeListener.sendLine(finalResponse.str(), config.timeoutMs);
    pipeListener.disconnectClient();
  }

  // Graceful shutdown of all persistent workers and Node.js E4 runners
  for (auto& slot : workers) {
    if (slot.ready && slot.pipeServer.isOpen()) {
      const std::string stopFrame = serializeTaskMessage(TaskMessage{
          "shutdown-" + std::to_string(slot.workerId),
          slot.workerId,
          "SHUTDOWN"});
      slot.pipeServer.sendMessage(stopFrame, 1000);
      std::string dummy;
      slot.pipeServer.receiveMessage(dummy, 1000);
    }
    slot.pipeServer.close();
  }

  processManager.waitForAllWorkers(2000);
  processManager.cleanup();
  pipeListener.close();
  aggregationMutex.close();
  std::cout << "[E3 Server] Stopped gracefully.\n";
  return 0;
}

} // namespace e3
