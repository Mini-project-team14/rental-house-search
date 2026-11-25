cmake_minimum_required(VERSION 3.16)
project(E3_Multiprocess_Search LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include_directories(${CMAKE_CURRENT_SOURCE_DIR}/include)

set(E3_CORE_SOURCES
    src/processManager.cpp
    src/searchCoordinator.cpp
    src/workerProcess.cpp
    src/ipcManager.cpp
    src/synchronizationManager.cpp
    src/nodeBridge.cpp
)

add_executable(e3_coordinator src/main.cpp ${E3_CORE_SOURCES})

add_executable(e3_worker_test tests/workerProcessTest.cpp ${E3_CORE_SOURCES})
add_executable(e3_process_manager_test tests/processManagerTest.cpp ${E3_CORE_SOURCES})
add_executable(e3_ipc_test tests/ipcTest.cpp ${E3_CORE_SOURCES})
add_executable(e3_sync_test tests/synchronizationTest.cpp ${E3_CORE_SOURCES})
add_executable(e3_comm_test tests/workerCommunicationTest.cpp ${E3_CORE_SOURCES})
add_executable(e3_failure_test tests/failureHandlingTest.cpp ${E3_CORE_SOURCES})
