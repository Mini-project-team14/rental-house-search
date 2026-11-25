#ifndef E3_NODE_BRIDGE_H
#define E3_NODE_BRIDGE_H

#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>

#include <string>

namespace e3 {

/**
 * Manages one persistent Node.js E4 runner child process launched via Win32 CreateProcessW
 * with redirected anonymous pipes for newline-delimited JSON stdin/stdout communication.
 * Kept alive across multiple search tasks during the C++ worker's lifetime.
 */
class NodeBridge {
public:
  NodeBridge() = default;
  ~NodeBridge();

  NodeBridge(const NodeBridge&) = delete;
  NodeBridge& operator=(const NodeBridge&) = delete;

  /**
   * Starts `node.exe <runnerScriptPath>` using Win32 CreateProcessW and anonymous pipes.
   */
  bool start(const std::string& runnerScriptPath, std::string& outError);

  /**
   * Sends one JSON command line to the persistent Node.js runner and reads one JSON
   * response line within `timeoutMs`.
   */
  bool sendJsonRequest(
      const std::string& jsonLine,
      std::string& outJsonLine,
      DWORD timeoutMs,
      bool& outTimedOut,
      std::string& outError);

  /**
   * Sends shutdown command if alive, closes pipes, and cleans up process handles.
   */
  void stop();

  bool isRunning() const;
  DWORD nodeProcessId() const;

private:
  bool readLineWithTimeout(std::string& outLine, DWORD timeoutMs, bool& outTimedOut, std::string& outError);

  HANDLE stdinWrite_ = nullptr;
  HANDLE stdoutRead_ = nullptr;
  HANDLE nodeProcess_ = nullptr;
  DWORD nodePid_ = 0;
  std::string readBuffer_;
};

} // namespace e3

#endif // E3_NODE_BRIDGE_H
