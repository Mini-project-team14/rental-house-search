# E3 IPC & Synchronization Communication Workflow

```text
             Parent Process
                   |
                   v
             Search Coordinator
                   |
       Create Named Pipes & Named Mutex
       Spawn Independent Worker Processes
                   |
        -------------------------
        |           |           |
        v           v           v
     Worker 1    Worker 2    Worker 3
        |           |           |
        v           v           v
  Recv TASK     Recv TASK   Recv TASK
  Process       Process     Process
  Send RESULT   Send RESULT Send RESULT
        |           |           |
        -------------------------
                   |
       Validate & Collect Results (5000 ms timeout, no retry)
                   |
       Synchronize Access (Win32 Named Mutex)
                   |
       WaitForAllWorkers + Cleanup Handles
                   |
                   v
          Coordinator Output
```
