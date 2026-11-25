#include "workerProcess.h"

#include <cassert>
#include <iostream>
#include <string>

int main() {
  // 1. Valid worker argument parsing
  {
    char arg0[] = "e3_coordinator.exe";
    char arg1[] = "--worker";
    char arg2[] = "--worker-id";
    char arg3[] = "2";
    char arg4[] = "--task-mode";
    char arg5[] = "normal";
    char* argv[] = {arg0, arg1, arg2, arg3, arg4, arg5};

    assert(e3::isWorkerInvocation(6, argv) == true);

    e3::WorkerTaskConfig cfg;
    std::string err;
    assert(e3::parseWorkerArgs(6, argv, cfg, err) == true);
    assert(cfg.workerId == 2);
    assert(cfg.taskMode == "normal");
  }

  // 2. Reject missing or invalid worker ID
  {
    char arg0[] = "e3_coordinator.exe";
    char arg1[] = "--worker";
    char arg2[] = "--worker-id";
    char arg3[] = "0";
    char* argv[] = {arg0, arg1, arg2, arg3};

    e3::WorkerTaskConfig cfg;
    std::string err;
    assert(e3::parseWorkerArgs(4, argv, cfg, err) == false);
  }

  // 3. Normal task returns exit code 0
  {
    e3::WorkerTaskConfig cfg;
    cfg.workerId = 1;
    cfg.taskMode = "normal";
    assert(e3::executeWorkerTask(cfg) == 0);
  }

  // 4. Fail task returns exit code 2
  {
    e3::WorkerTaskConfig cfg;
    cfg.workerId = 1;
    cfg.taskMode = "fail";
    assert(e3::executeWorkerTask(cfg) == 2);
  }

  std::cout << "ALL E3 WORKER PROCESS UNIT TESTS PASSED.\n";
  return 0;
}
