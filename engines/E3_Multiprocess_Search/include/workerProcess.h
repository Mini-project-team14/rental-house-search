#ifndef E3_WORKER_PROCESS_H
#define E3_WORKER_PROCESS_H

#include <string>

namespace e3 {

struct WorkerTaskConfig {
  int workerId = 0;
  std::string taskMode = "normal"; // "normal", "fail", or "abnormal"
};

/**
 * Checks whether command-line arguments request worker-process execution mode.
 */
bool isWorkerInvocation(int argc, char* argv[]);

/**
 * Parses --worker-id and --task-mode from command-line arguments.
 * Returns false if required arguments are missing or invalid.
 */
bool parseWorkerArgs(int argc, char* argv[], WorkerTaskConfig& outConfig, std::string& outError);

/**
 * Executes the worker test task inside an independent OS child process.
 * NOTE: Worker-to-coordinator IPC result delivery is PENDING APPROVAL (Step 9).
 * Completion status for Step 8 is reported via the OS process exit code.
 */
int executeWorkerTask(const WorkerTaskConfig& config);

} // namespace e3

#endif // E3_WORKER_PROCESS_H
