#include "processManager.h"
#include "searchCoordinator.h"
#include "synchronizationManager.h"
#include "workerProcess.h"

#include <cassert>
#include <iostream>
#include <string>
#include <thread>
#include <vector>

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
  e3::SearchCoordinator coordinator;

  // 1. Worker exits unexpectedly (abnormal termination)
  {
    std::vector<e3::SearchTaskRequest> tasks = {{"t-abnormal", "query=test", "abnormal"}};
    auto report = coordinator.runIpcSearchWorkload(exePath, tasks);
    assert(report.totalTasks == 1);
    assert(report.completedTasks == 0);
    assert(report.failedTasks == 1);
    assert(report.results[0].success == false);
    assert(report.results[0].communicationError == true);
    assert(report.allResourcesCleaned == true);
  }

  // 2. Worker fails task execution -> fail-fast, no automatic retry
  {
    std::vector<e3::SearchTaskRequest> tasks = {
        {"t-ok", "shard=1", "normal"},
        {"t-fail", "shard=2", "fail"}};
    auto report = coordinator.runIpcSearchWorkload(exePath, tasks);
    assert(report.totalTasks == 2);
    assert(report.completedTasks == 1);
    assert(report.failedTasks == 1);
    assert(report.results[0].success == true);
    assert(report.results[1].success == false);
    assert(report.results[1].processStatus == e3::WorkerStatus::FAILED);
    assert(report.allResourcesCleaned == true);
  }

  // 3. Invalid / corrupted message received from worker
  {
    std::vector<e3::SearchTaskRequest> tasks = {{"t-corrupt", "shard=1", "invalid_msg"}};
    auto report = coordinator.runIpcSearchWorkload(exePath, tasks);
    assert(report.totalTasks == 1);
    assert(report.completedTasks == 0);
    assert(report.failedTasks == 1);
    assert(report.invalidMessageTasks == 1);
    assert(report.results[0].invalidMessage == true);
    assert(report.allResourcesCleaned == true);
  }

  // 4. Communication failure (worker executable missing)
  {
    std::vector<e3::SearchTaskRequest> tasks = {{"t-missing-exe", "shard=1", "normal"}};
    e3::CoordinatorIpcOptions opts;
    opts.timeoutMs = 300;
    auto report = coordinator.runIpcSearchWorkload("C:\\missing\\no_such_worker.exe", tasks, opts);
    assert(report.totalTasks == 1);
    assert(report.failedTasks == 1);
    assert(report.results[0].communicationError == true);
    assert(report.allResourcesCleaned == true);
  }

  // 5. Worker exceeds approved 5000 ms timeout -> terminated and cleaned up
  {
    std::vector<e3::SearchTaskRequest> tasks = {{"t-hang", "shard=1", "hang"}};
    e3::CoordinatorIpcOptions opts;
    opts.timeoutMs = e3::kDefaultIpcTimeoutMs; // 5000 ms
    auto report = coordinator.runIpcSearchWorkload(exePath, tasks, opts);
    assert(report.totalTasks == 1);
    assert(report.completedTasks == 0);
    assert(report.failedTasks == 1);
    assert(report.timedOutTasks == 1);
    assert(report.results[0].timedOut == true);
    assert(report.totalExecutionMs >= 4800.0);
    assert(report.allResourcesCleaned == true);
  }

  // 6. Synchronization resource cannot be acquired (held by another thread -> WAIT_TIMEOUT)
  {
    const std::string mutexName = e3::buildLocalMutexName(GetCurrentProcessId(), 8888);
    HANDLE holderReady = CreateEventA(nullptr, TRUE, FALSE, nullptr);
    HANDLE releaseSignal = CreateEventA(nullptr, TRUE, FALSE, nullptr);
    assert(holderReady != nullptr && releaseSignal != nullptr);

    std::thread holder([&]() {
      e3::NamedMutex m;
      std::string err;
      assert(m.createOrOpen(mutexName, err) == true);
      auto acq = m.acquire(1000);
      assert(acq.acquired == true);
      SetEvent(holderReady);
      WaitForSingleObject(releaseSignal, 3000);
      m.release();
      m.close();
    });

    WaitForSingleObject(holderReady, 2000);

    e3::NamedMutex contender;
    std::string err;
    assert(contender.createOrOpen(mutexName, err) == true);
    auto acq = contender.acquire(150);
    assert(acq.acquired == false);
    assert(acq.timedOut == true);

    SetEvent(releaseSignal);
    holder.join();
    contender.close();
    CloseHandle(holderReady);
    CloseHandle(releaseSignal);
  }

  std::cout << "ALL E3 FAILURE HANDLING & TIMEOUT TESTS PASSED.\n";
  return 0;
}
