# E3 Process Workflow

```text
          Main Process
               |
               v
        Search Coordinator
               |
       -------------------
       |        |        |
       v        v        v
    Worker 1 Worker 2 Worker 3
       |        |        |
       v        v        v
    Test Task Test Task Test Task
       |        |        |
       -------------------
               |
               v
       Completion Tracking
```

> **Important:** This diagram represents the Step 8 operating-system process structure (`CreateProcessA`, `WaitForSingleObject`, `GetExitCodeProcess`, `CloseHandle`), **not** an approved IPC mechanism. Inter-process data transport and synchronization belong to Step 9 after IPC approval.
