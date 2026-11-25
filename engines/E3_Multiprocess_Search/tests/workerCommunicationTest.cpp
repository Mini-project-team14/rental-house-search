#include "processManager.h"
#include "searchCoordinator.h"
#include "workerProcess.h"

#include <cassert>
#include <iostream>
#include <set>
#include <string>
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
  const DWORD parentPid = GetCurrentProcessId();

  e3::SearchCoordinator coordinator;

  // 1. Single worker IPC communication
  {
    std::vector<e3::SearchTaskRequest> singleTask = {
        {"task-single-1", "query=PG;city=Pune", "normal"}};

    e3::IpcCoordinatorReport report = coordinator.runIpcSearchWorkload(exePath, singleTask);
    assert(report.totalTasks == 1);
    assert(report.completedTasks == 1);
    assert(report.failedTasks == 0);
    assert(report.allResourcesCleaned == true);
    assert(report.results[0].taskId == "task-single-1");
    assert(report.results[0].workerId == 1);
    assert(report.results[0].processId != parentPid);
    assert(report.results[0].success == true);
    assert(report.results[0].summary.find("checksum=5050") != std::string::npos);
  }

  // 2. Repeated concurrent multi-worker IPC communication (3 runs x 3 concurrent OS workers)
  double totalMs = 0.0;
  double ipcMs = 0.0;

  for (int iter = 1; iter <= 3; ++iter) {
    std::vector<e3::SearchTaskRequest> tasks = {
        {"task-" + std::to_string(iter) + "-a", "shard=1;query=2BHK", "normal"},
        {"task-" + std::to_string(iter) + "-b", "shard=2;query=PG", "normal"},
        {"task-" + std::to_string(iter) + "-c", "shard=3;query=1BHK", "normal"}};

    e3::IpcCoordinatorReport report = coordinator.runIpcSearchWorkload(exePath, tasks);
    assert(report.totalTasks == 3);
    assert(report.completedTasks == 3);
    assert(report.failedTasks == 0);
    assert(report.timedOutTasks == 0);
    assert(report.invalidMessageTasks == 0);
    assert(report.allResourcesCleaned == true);

    std::set<unsigned long> pids;
    for (size_t i = 0; i < tasks.size(); ++i) {
      assert(report.results[i].taskId == tasks[i].taskId);
      assert(report.results[i].workerId == static_cast<int>(i + 1));
      assert(report.results[i].success == true);
      assert(report.results[i].processId != parentPid);
      pids.insert(report.results[i].processId);
    }
    assert(pids.size() == 3);

    totalMs += report.totalExecutionMs;
    ipcMs += report.ipcCommunicationMs;
  }

  std::cout << "ALL E3 WORKER COMMUNICATION IPC TESTS PASSED (3x3 runs, avg_total_ms="
            << (totalMs / 3.0) << ", avg_ipc_ms=" << (ipcMs / 3.0) << ").\n";
  return 0;
}
