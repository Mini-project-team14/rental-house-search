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
  int syncIterations = 1;
};

/**
 * Checks whether command-line arguments request worker-process execution mode.
 */
bool isWorkerInvocation(int argc, char* argv[]);

/**
 * Parses worker CLI flags (--worker-id, --task-mode, --pipe, --mutex, --shared-log, --sync-iters).
 */
bool parseWorkerArgs(int argc, char* argv[], WorkerTaskConfig& outConfig, std::string& outError);

/**
 * Executes the worker task inside an independent OS child process.
 * When `pipeName` is set, receives TaskMessage via Named Pipe, optionally writes to a
 * shared resource synchronized by Win32 Named Mutex, and sends ResultMessage back.
 */
int executeWorkerTask(const WorkerTaskConfig& config);

} // namespace e3

#endif // E3_WORKER_PROCESS_H
