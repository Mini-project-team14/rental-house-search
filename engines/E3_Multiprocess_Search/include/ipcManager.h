#ifndef E3_IPC_MANAGER_H
#define E3_IPC_MANAGER_H

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <string>

namespace e3 {

constexpr DWORD kDefaultIpcTimeoutMs = 5000;
constexpr DWORD kPipeBufferSize = 4096;

struct TaskMessage {
  std::string taskId;
  int workerId = 0;
  std::string payload;
};

struct ResultMessage {
  std::string taskId;
  int workerId = 0;
  unsigned long processId = 0;
  std::string status; // "OK" or "FAIL"
  std::string summary;
};

struct IpcOperationResult {
  bool ok = false;
  bool timedOut = false;
  bool brokenPipe = false;
  DWORD win32Error = 0;
  std::string errorMessage;
};

/**
 * Serialization and strict validation helpers for IPC messages.
 */
std::string serializeTaskMessage(const TaskMessage& msg);
bool parseTaskMessage(const std::string& raw, TaskMessage& outMsg, std::string& outError);

std::string serializeResultMessage(const ResultMessage& msg);
bool parseResultMessage(const std::string& raw, ResultMessage& outMsg, std::string& outError);

/**
 * Generates a unique Windows Named Pipe path for a worker instance.
 */
std::string buildWorkerPipeName(unsigned long coordinatorPid, unsigned long runId, int workerId);

/**
 * Coordinator-side Windows Named Pipe server (duplex, message-mode, overlapped I/O
 * so every connect/read/write honors the approved 5000 ms timeout cleanly).
 */
class NamedPipeServer {
public:
  NamedPipeServer() = default;
  ~NamedPipeServer();

  NamedPipeServer(const NamedPipeServer&) = delete;
  NamedPipeServer& operator=(const NamedPipeServer&) = delete;

  NamedPipeServer(NamedPipeServer&& other) noexcept;
  NamedPipeServer& operator=(NamedPipeServer&& other) noexcept;

  bool create(const std::string& pipeName, std::string& outError);
  IpcOperationResult waitForClient(DWORD timeoutMs = kDefaultIpcTimeoutMs);
  IpcOperationResult sendMessage(const std::string& message, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  IpcOperationResult receiveMessage(std::string& outMessage, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  void close();

  bool isOpen() const;
  const std::string& pipeName() const;

private:
  HANDLE pipeHandle_ = INVALID_HANDLE_VALUE;
  bool connected_ = false;
  std::string pipeName_;
};

/**
 * Worker-side Windows Named Pipe client (duplex, message-mode, overlapped I/O).
 */
class NamedPipeClient {
public:
  NamedPipeClient() = default;
  ~NamedPipeClient();

  NamedPipeClient(const NamedPipeClient&) = delete;
  NamedPipeClient& operator=(const NamedPipeClient&) = delete;

  IpcOperationResult connect(const std::string& pipeName, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  IpcOperationResult sendMessage(const std::string& message, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  IpcOperationResult receiveMessage(std::string& outMessage, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  void close();

  bool isConnected() const;

private:
  HANDLE pipeHandle_ = INVALID_HANDLE_VALUE;
};

} // namespace e3

#endif // E3_IPC_MANAGER_H
