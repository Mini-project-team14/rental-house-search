#include "processManager.h"
#include "searchCoordinator.h"
#include "synchronizationManager.h"
#include "workerProcess.h"

#include <cassert>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

namespace {

std::string buildTempLogPath(const std::string& tag) {
  char tempDir[MAX_PATH] = {0};
  GetTempPathA(MAX_PATH, tempDir);
  return std::string(tempDir) + "e3_sync_" + tag + "_" +
         std::to_string(GetCurrentProcessId()) + ".log";
}

} // namespace

int main(int argc, char* argv[]) {
  if (e3::isWorkerInvocation(argc, argv)) {
    e3::WorkerTaskConfig config;
    std::string err;
    if (!e3::parseWorkerArgs(argc, argv, config, err)) {
      return 1;
    }
    return e3::executeWorkerTask(config);
  }

  const std::string exePath = e3::ProcessManager::getCurrentExecutablePath();
  assert(!exePath.empty());

  // 1. Repeated concurrent multi-process synchronized writes via Win32 Named Mutex
  //    (3 runs x 4 concurrent workers x 10 writes = 120 synchronized lines, zero corruption)
  const std::string logPath = buildTempLogPath("concurrent");
  std::remove(logPath.c_str());

  e3::SearchCoordinator coordinator;
  double totalSyncWaitMs = 0.0;

  for (int run = 1; run <= 3; ++run) {
    std::vector<e3::SearchTaskRequest> tasks;
    for (int w = 1; w <= 4; ++w) {
      tasks.push_back(e3::SearchTaskRequest{
          "sync-run-" + std::to_string(run) + "-w" + std::to_string(w),
          "concurrent-sync-test",
          "normal"});
    }

    e3::CoordinatorIpcOptions opts;
    opts.timeoutMs = e3::kDefaultIpcTimeoutMs;
    opts.sharedLogPath = logPath;
    opts.syncIterations = 10;

    e3::IpcCoordinatorReport report = coordinator.runIpcSearchWorkload(exePath, tasks, opts);
    assert(report.totalTasks == 4);
    assert(report.completedTasks == 4);
    assert(report.failedTasks == 0);
    assert(report.allResourcesCleaned == true);
    totalSyncWaitMs += report.totalSyncWaitMs;
  }

  // Verify every single written line is intact (no interleaved partial lines)
  {
    std::ifstream in(logPath);
    assert(in.is_open());
    std::string line;
    int lineCount = 0;
    while (std::getline(in, line)) {
      assert(line.rfind("worker=", 0) == 0);
      assert(line.find("|pid=") != std::string::npos);
      assert(line.find("|task=") != std::string::npos);
      assert(line.find("|iter=") != std::string::npos);
      assert(line.find("|abandoned_recovered=") != std::string::npos);
      lineCount += 1;
    }
    assert(lineCount == 120);
  }
  std::remove(logPath.c_str());

  // 2. WAIT_ABANDONED recovery: child process crashes while holding Win32 Named Mutex
  {
    const std::string crashLogPath = buildTempLogPath("abandoned");
    std::remove(crashLogPath.c_str());

    const std::string mutexName = e3::buildLocalMutexName(GetCurrentProcessId(), 7777);
    e3::NamedMutex parentMutex;
    std::string err;
    assert(parentMutex.createOrOpen(mutexName, err) == true);

    e3::ProcessManager pm;
    e3::WorkerLaunchOptions launchOpts;
    launchOpts.taskMode = "crash_with_mutex";
    launchOpts.mutexName = mutexName;
    launchOpts.sharedLogPath = crashLogPath;
    assert(pm.spawnWorkerWithOptions(exePath, 1, launchOpts) == true);

    pm.waitForAllWorkers(5000);
    assert(pm.getWorkers()[0].status == e3::WorkerStatus::ABNORMAL_EXIT);
    assert(pm.getWorkers()[0].exitCode == 98);

    // Parent acquires the mutex and must detect WAIT_ABANDONED rather than deadlocking
    e3::MutexAcquireResult acq = parentMutex.acquire(1000);
    assert(acq.acquired == true);
    assert(acq.abandoned == true);
    assert(parentMutex.release() == true);

    parentMutex.close();
    pm.cleanup();
    assert(pm.allHandlesClosed() == true);
    std::remove(crashLogPath.c_str());
  }

  std::cout << "ALL E3 WIN32 NAMED MUTEX SYNCHRONIZATION TESTS PASSED (total_sync_wait_ms="
            << totalSyncWaitMs << ").\n";
  return 0;
}
