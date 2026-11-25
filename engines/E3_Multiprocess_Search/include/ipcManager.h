#ifndef E3_IPC_MANAGER_H
#define E3_IPC_MANAGER_H

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <string>

namespace e3 {

constexpr DWORD kDefaultIpcTimeoutMs = 5000;
constexpr DWORD kPipeBufferSize = 65536;
constexpr DWORD kCoordinatorPipeBufferSize = 65536;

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
 * Escapes/unescapes field delimiters ('|', '\n', '\r', '%') so arbitrary JSON payloads
 * can be safely transported inside TASK|... and RESULT|... frames.
 */
std::string encodePipeField(const std::string& raw);
std::string decodePipeField(const std::string& encoded);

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
 * Coordinator-side Windows Named Pipe server (duplex, message-mode, overlapped I/O).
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
  void disconnectClient();
  void close();

  bool isOpen() const;
  bool isConnected() const;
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

/**
 * Persistent E2-facing Windows Named Pipe server (byte-stream mode with newline JSON framing)
 * compatible with Node.js `net.connect("\\\\.\\pipe\\e3_coordinator")`.
 */
class CoordinatorPipeListener {
public:
  CoordinatorPipeListener() = default;
  ~CoordinatorPipeListener();

  CoordinatorPipeListener(const CoordinatorPipeListener&) = delete;
  CoordinatorPipeListener& operator=(const CoordinatorPipeListener&) = delete;

  bool create(const std::string& pipeName, std::string& outError);
  IpcOperationResult acceptClient(DWORD timeoutMs = 500);
  IpcOperationResult receiveLine(std::string& outLine, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  IpcOperationResult sendLine(const std::string& line, DWORD timeoutMs = kDefaultIpcTimeoutMs);
  void disconnectClient();
  void close();

  bool isOpen() const;

private:
  HANDLE pipeHandle_ = INVALID_HANDLE_VALUE;
  bool connected_ = false;
  std::string pipeName_;
  std::string readBuffer_;
};

} // namespace e3

#endif // E3_IPC_MANAGER_H
