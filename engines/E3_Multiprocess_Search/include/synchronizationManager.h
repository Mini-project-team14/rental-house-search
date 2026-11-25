#ifndef E3_SYNCHRONIZATION_MANAGER_H
#define E3_SYNCHRONIZATION_MANAGER_H

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <string>

namespace e3 {

constexpr DWORD kDefaultSyncTimeoutMs = 5000;

struct MutexAcquireResult {
  bool acquired = false;
  bool abandoned = false; // True when previous owner process exited without releasing (WAIT_ABANDONED)
  bool timedOut = false;
  DWORD win32Error = 0;
  double waitTimeMs = 0.0;
  std::string errorMessage;
};

/**
 * Generates a unique Win32 Local-namespace Named Mutex name.
 */
std::string buildLocalMutexName(unsigned long coordinatorPid, unsigned long runId);

/**
 * Win32 Named Mutex wrapper for cross-process synchronization in E3.
 * Handles WAIT_ABANDONED safely when a worker crashes while holding the mutex.
 */
class NamedMutex {
public:
  NamedMutex() = default;
  ~NamedMutex();

  NamedMutex(const NamedMutex&) = delete;
  NamedMutex& operator=(const NamedMutex&) = delete;

  bool createOrOpen(const std::string& mutexName, std::string& outError);
  MutexAcquireResult acquire(DWORD timeoutMs = kDefaultSyncTimeoutMs);
  bool release();
  void close();

  bool isOpen() const;
  bool isOwned() const;
  const std::string& name() const;

private:
  HANDLE mutexHandle_ = nullptr;
  bool owned_ = false;
  std::string mutexName_;
};

/**
 * RAII scope guard for NamedMutex.
 */
class ScopedNamedMutexLock {
public:
  explicit ScopedNamedMutexLock(NamedMutex& mutex, DWORD timeoutMs = kDefaultSyncTimeoutMs);
  ~ScopedNamedMutexLock();

  ScopedNamedMutexLock(const ScopedNamedMutexLock&) = delete;
  ScopedNamedMutexLock& operator=(const ScopedNamedMutexLock&) = delete;

  const MutexAcquireResult& result() const;

private:
  NamedMutex& mutex_;
  MutexAcquireResult result_;
};

} // namespace e3

#endif // E3_SYNCHRONIZATION_MANAGER_H
