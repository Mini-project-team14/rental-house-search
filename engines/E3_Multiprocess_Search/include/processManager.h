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

struct WorkerLaunchOptions {
  std::string taskMode = "normal";
  std::string pipeName;
  std::string mutexName;
  std::string sharedLogPath;
  std::string runnerScriptPath;
  int syncIterations = 1;
  bool persistent = false;
  bool allowTestFaults = false;
};

/**
 * Manages independent Windows OS child processes via Win32 CreateProcessA.
 */
class ProcessManager {
public:
  ProcessManager() = default;
  ~ProcessManager();

  ProcessManager(const ProcessManager&) = delete;
  ProcessManager& operator=(const ProcessManager&) = delete;

  static std::string getCurrentExecutablePath();

  bool spawnWorker(
      const std::string& executablePath,
      int workerId,
      const std::string& taskMode = "normal");

  bool spawnWorkerWithOptions(
      const std::string& executablePath,
      int workerId,
      const WorkerLaunchOptions& options);

  bool isWorkerAlive(int workerId) const;
  DWORD getWorkerProcessId(int workerId) const;
  void waitForAllWorkers(DWORD timeoutMs = 15000);
  void terminateWorker(int workerId, DWORD exitCode = 124);
  void removeWorkerRecord(int workerId);
  void cleanup();

  const std::vector<WorkerProcessInfo>& getWorkers() const;
  bool allHandlesClosed() const;

private:
  std::vector<WorkerProcessInfo> workers_;
};

std::string workerStatusToString(WorkerStatus status);

} // namespace e3

#endif // E3_PROCESS_MANAGER_H
