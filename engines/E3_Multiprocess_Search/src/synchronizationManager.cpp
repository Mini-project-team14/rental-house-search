#include "synchronizationManager.h"

#include <chrono>
#include <sstream>

// Function	Purpose
// CreateMutexA()	Creates or opens a named mutex
// WaitForSingleObject()	Waits to acquire the lock
// ReleaseMutex()	Releases the lock
// CloseHandle()	Closes the mutex handle


namespace e3 {

std::string buildLocalMutexName(unsigned long coordinatorPid, unsigned long runId) {
  std::ostringstream oss;
  oss << "Local\\E3_Search_Mutex_" << coordinatorPid << "_" << runId;
  return oss.str();
}

NamedMutex::~NamedMutex() {
  close();
}

bool NamedMutex::createOrOpen(const std::string& mutexName, std::string& outError) {
  close();
  if (mutexName.empty()) {
    outError = "Mutex name cannot be empty.";
    return false;
  }

  mutexName_ = mutexName;
  mutexHandle_ = CreateMutexA(nullptr, FALSE, mutexName.c_str());
  if (mutexHandle_ == nullptr) {
    DWORD err = GetLastError();
    outError = "CreateMutexA failed with Win32 error " + std::to_string(err);
    return false;
  }
  return true;
}

MutexAcquireResult NamedMutex::acquire(DWORD timeoutMs) {
  MutexAcquireResult res;
  if (mutexHandle_ == nullptr) {
    res.errorMessage = "NamedMutex handle is not initialized.";
    return res;
  }

  const auto start = std::chrono::steady_clock::now();
  DWORD waitRes = WaitForSingleObject(mutexHandle_, timeoutMs);
  const auto end = std::chrono::steady_clock::now();
  res.waitTimeMs = std::chrono::duration<double, std::milli>(end - start).count();

  if (waitRes == WAIT_OBJECT_0) {
    owned_ = true;
    res.acquired = true;
    return res;
  }

  if (waitRes == WAIT_ABANDONED) {
    // Previous owner process terminated without calling ReleaseMutex; OS grants us ownership.
    owned_ = true;
    res.acquired = true;
    res.abandoned = true;
    return res;
  }

  if (waitRes == WAIT_TIMEOUT) {
    res.timedOut = true;
    res.errorMessage = "Timed out waiting for Win32 Named Mutex.";
    return res;
  }

  res.win32Error = GetLastError();
  res.errorMessage = "WaitForSingleObject on Named Mutex failed with error " +
                     std::to_string(res.win32Error);
  return res;
}

bool NamedMutex::release() {
  if (mutexHandle_ != nullptr && owned_) {
    BOOL ok = ReleaseMutex(mutexHandle_);
    owned_ = false;
    return ok != FALSE;
  }
  return false;
}

void NamedMutex::close() {
  if (mutexHandle_ != nullptr) {
    if (owned_) {
      ReleaseMutex(mutexHandle_);
      owned_ = false;
    }
    CloseHandle(mutexHandle_);
    mutexHandle_ = nullptr;
  }
}

bool NamedMutex::isOpen() const {
  return mutexHandle_ != nullptr;
}

bool NamedMutex::isOwned() const {
  return owned_;
}

const std::string& NamedMutex::name() const {
  return mutexName_;
}

ScopedNamedMutexLock::ScopedNamedMutexLock(NamedMutex& mutex, DWORD timeoutMs)
    : mutex_(mutex), result_(mutex.acquire(timeoutMs)) {}

ScopedNamedMutexLock::~ScopedNamedMutexLock() {
  if (result_.acquired) {
    mutex_.release();
  }
}

const MutexAcquireResult& ScopedNamedMutexLock::result() const {
  return result_;
}

} // namespace e3
