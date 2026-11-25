#include "processManager.h"
#include "searchCoordinator.h"
#include "workerProcess.h"

#include <cassert>
#include <iostream>
#include <set>
#include <string>

int main(int argc, char* argv[]) {
  // Allow this test binary to act as the worker OS child process when spawned with --worker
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
  const DWORD parentPid = GetCurrentProcessId();

  // Test 1: Single worker process starts, completes, and has distinct OS PID
  {
    e3::SearchCoordinator coordinator;
    e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, 1, "normal");
    assert(report.totalWorkers == 1);
    assert(report.completedWorkers == 1);
    assert(report.results.size() == 1);
    assert(report.results[0].workerId == 1);
    assert(report.results[0].processId != 0);
    assert(report.results[0].processId != parentPid);
    assert(report.results[0].status == e3::WorkerStatus::COMPLETED);
    assert(report.results[0].exitCode == 0);
  }

  // Test 2: Multiple (3) independent workers start, have unique worker IDs & distinct OS PIDs
  {
    e3::SearchCoordinator coordinator;
    e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, 3, "normal");
    assert(report.totalWorkers == 3);
    assert(report.completedWorkers == 3);
    assert(report.failedWorkers == 0);
    assert(report.startupFailedWorkers == 0);
    assert(report.abnormalExitWorkers == 0);

    std::set<int> workerIds;
    std::set<unsigned long> pids;
    for (const auto& res : report.results) {
      assert(res.status == e3::WorkerStatus::COMPLETED);
      assert(res.processId != parentPid);
      workerIds.insert(res.workerId);
      pids.insert(res.processId);
    }
    assert(workerIds.size() == 3);
    assert(pids.size() == 3);
  }

  // Test 3: Worker startup failure handled cleanly
  {
    e3::ProcessManager pm;
    bool started = pm.spawnWorker("C:\\nonexistent\\missing_e3_worker.exe", 1, "normal");
    assert(started == false);
    assert(pm.getWorkers().size() == 1);
    assert(pm.getWorkers()[0].status == e3::WorkerStatus::STARTUP_FAILED);
    assert(pm.getWorkers()[0].processId == 0);
    pm.cleanup();
    assert(pm.allHandlesClosed() == true);
  }

  // Test 4: Abnormal worker termination detected and cleaned up
  {
    e3::SearchCoordinator coordinator;
    e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, 1, "abnormal");
    assert(report.totalWorkers == 1);
    assert(report.completedWorkers == 0);
    assert(report.abnormalExitWorkers == 1);
    assert(report.results[0].status == e3::WorkerStatus::ABNORMAL_EXIT);
    assert(report.results[0].exitCode == 99);
  }

  // Test 5: Graceful task failure (exit code 2) detected
  {
    e3::SearchCoordinator coordinator;
    e3::CoordinatorReport report = coordinator.runTestWorkload(exePath, 1, "fail");
    assert(report.totalWorkers == 1);
    assert(report.failedWorkers == 1);
    assert(report.results[0].status == e3::WorkerStatus::FAILED);
    assert(report.results[0].exitCode == 2);
  }

  std::cout << "ALL E3 PROCESS MANAGER OS-PROCESS TESTS PASSED.\n";
  return 0;
}
