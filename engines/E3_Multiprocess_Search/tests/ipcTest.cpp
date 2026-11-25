#include "ipcManager.h"

#include <cassert>
#include <iostream>
#include <string>
#include <thread>

int main() {
  // 1. Task message serialization and validation
  {
    e3::TaskMessage task{"task-101", 2, "query=2BHK;city=Bengaluru"};
    std::string raw = e3::serializeTaskMessage(task);
    assert(raw == "TASK|task-101|2|query=2BHK;city=Bengaluru\n");

    e3::TaskMessage parsed;
    std::string err;
    assert(e3::parseTaskMessage(raw, parsed, err) == true);
    assert(parsed.taskId == "task-101");
    assert(parsed.workerId == 2);
    assert(parsed.payload == "query=2BHK;city=Bengaluru");
  }

  // 2. Result message serialization and validation
  {
    e3::ResultMessage res{"task-101", 2, 4567, "OK", "checksum=5050"};
    std::string raw = e3::serializeResultMessage(res);
    assert(raw == "RESULT|task-101|2|4567|OK|checksum=5050\n");

    e3::ResultMessage parsed;
    std::string err;
    assert(e3::parseResultMessage(raw, parsed, err) == true);
    assert(parsed.taskId == "task-101");
    assert(parsed.workerId == 2);
    assert(parsed.processId == 4567);
    assert(parsed.status == "OK");
  }

  // 3. Reject malformed messages
  {
    e3::TaskMessage t;
    e3::ResultMessage r;
    std::string err;
    assert(e3::parseTaskMessage("BAD|task-1|1", t, err) == false);
    assert(e3::parseTaskMessage("TASK|task-1|-1|payload", t, err) == false);
    assert(e3::parseResultMessage("RESULT|task-1|1|100|MAYBE|sum", r, err) == false);
    assert(e3::parseResultMessage("CORRUPT_DATA", r, err) == false);
  }

  // 4. Named Pipe server <-> client duplex message round-trip
  {
    const std::string pipeName = e3::buildWorkerPipeName(GetCurrentProcessId(), 999, 1);
    e3::NamedPipeServer server;
    std::string err;
    assert(server.create(pipeName, err) == true);
    assert(server.isOpen() == true);

    std::string clientReceived;
    std::thread clientThread([&]() {
      e3::NamedPipeClient client;
      auto conn = client.connect(pipeName, e3::kDefaultIpcTimeoutMs);
      assert(conn.ok == true);
      auto recv = client.receiveMessage(clientReceived, e3::kDefaultIpcTimeoutMs);
      assert(recv.ok == true);
      auto send = client.sendMessage("RESULT|t1|1|1234|OK|done\n", e3::kDefaultIpcTimeoutMs);
      assert(send.ok == true);
      client.close();
    });

    auto waitRes = server.waitForClient(e3::kDefaultIpcTimeoutMs);
    assert(waitRes.ok == true);
    auto sendTask = server.sendMessage("TASK|t1|1|hello\n", e3::kDefaultIpcTimeoutMs);
    assert(sendTask.ok == true);

    std::string serverReceived;
    auto recvRes = server.receiveMessage(serverReceived, e3::kDefaultIpcTimeoutMs);
    assert(recvRes.ok == true);

    clientThread.join();
    server.close();
    assert(server.isOpen() == false);
    assert(clientReceived == "TASK|t1|1|hello\n");
    assert(serverReceived == "RESULT|t1|1|1234|OK|done\n");
  }

  // 5. Large multi-chunk (>64 KB) Named Pipe round-trip verifying ERROR_MORE_DATA handling
  {
    const std::string pipeName = e3::buildWorkerPipeName(GetCurrentProcessId(), 1000, 1);
    e3::NamedPipeServer server;
    std::string err;
    assert(server.create(pipeName, err) == true);

    const std::string bigJson(150000, 'a');
    const std::string bigResult =
        e3::serializeResultMessage(e3::ResultMessage{"t-big", 1, 5678, "OK", bigJson});
    assert(!bigResult.empty());

    std::thread clientThread([&]() {
      e3::NamedPipeClient client;
      auto conn = client.connect(pipeName, e3::kDefaultIpcTimeoutMs);
      assert(conn.ok == true);
      auto send = client.sendMessage(bigResult, e3::kDefaultIpcTimeoutMs);
      assert(send.ok == true);
      client.close();
    });

    auto waitRes = server.waitForClient(e3::kDefaultIpcTimeoutMs);
    assert(waitRes.ok == true);

    std::string serverReceived;
    auto recvRes = server.receiveMessage(serverReceived, e3::kDefaultIpcTimeoutMs);
    assert(recvRes.ok == true);
    assert(serverReceived.size() == bigResult.size());
    assert(serverReceived == bigResult);

    clientThread.join();
    server.close();
  }

  std::cout << "ALL E3 NAMED PIPE IPC TESTS PASSED.\n";
  return 0;
}
