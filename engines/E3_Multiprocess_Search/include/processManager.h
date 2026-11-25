#ifndef E3_PROCESS_MANAGER_H
#define E3_PROCESS_MANAGER_H

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <string>
#include <vector>

namespace e3 {

enum class WorkerStatus {
  PENDING,
  RUNNING,
  COMPLETED,
  FAILED,
  STARTUP_FAILED,
  ABNORMAL_EXIT
};

struct WorkerProcessInfo {
  int workerId = 0;
  DWORD processId = 0;
  HANDLE processHandle = nullptr;
  WorkerStatus status = WorkerStatus::PENDING;
  DWORD exitCode = 0;
  std::string errorMessage;
};

/**
 * Manages independent Windows OS child processes via Win32 CreateProcessA.
 * Does NOT use threads, pipes, sockets, shared memory, or cross-process IPC.
 */
class ProcessManager {
public:
  ProcessManager() = default;
  ~ProcessManager();

  ProcessManager(const ProcessManager&) = delete;
  ProcessManager& operator=(const ProcessManager&) = delete;

  /**
   * Resolves the absolute path of the current executable.
   */
  static std::string getCurrentExecutablePath();

  /**
   * Spawns a single independent worker OS process.
   */
  bool spawnWorker(
      const std::string& executablePath,
      int workerId,
      const std::string& taskMode = "normal");

  /**
   * Waits for all spawned worker processes to finish and records exit status.
   */
  void waitForAllWorkers(DWORD timeoutMs = 15000);

  /**
   * Terminates any still-running workers (if needed) and closes all Win32 handles.
   */
  void cleanup();

  const std::vector<WorkerProcessInfo>& getWorkers() const;
  bool allHandlesClosed() const;

private:
  std::vector<WorkerProcessInfo> workers_;
};

std::string workerStatusToString(WorkerStatus status);

} // namespace e3

#endif // E3_PROCESS_MANAGER_H
