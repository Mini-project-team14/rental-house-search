#ifndef E3_WORKER_PROCESS_H
#define E3_WORKER_PROCESS_H

#include <string>

namespace e3 {

struct WorkerTaskConfig {
  int workerId = 0;
  std::string taskMode = "normal"; // normal, fail, abnormal, hang, invalid_msg, crash_with_mutex
  std::string pipeName;
  std::string mutexName;
  std::string sharedLogPath;
  std::string runnerScriptPath;
  int syncIterations = 1;
  bool persistent = false;
  bool allowTestFaults = false;
};

/**
 * Checks whether command-line arguments request worker-process execution mode.
 */
bool isWorkerInvocation(int argc, char* argv[]);

/**
 * Parses worker CLI flags.
 */
bool parseWorkerArgs(int argc, char* argv[], WorkerTaskConfig& outConfig, std::string& outError);

/**
 * Executes the worker task inside an independent OS child process.
 * In persistent mode, launches one persistent Node.js E4 runner via Win32 CreateProcessW
 * and processes multiple tasks over Named Pipes.
 */
int executeWorkerTask(const WorkerTaskConfig& config);

} // namespace e3

#endif // E3_WORKER_PROCESS_H
