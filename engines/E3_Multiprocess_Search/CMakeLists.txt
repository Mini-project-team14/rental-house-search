cmake_minimum_required(VERSION 3.16)
project(E3_Multiprocess_Search LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include_directories(${CMAKE_CURRENT_SOURCE_DIR}/include)

add_executable(e3_coordinator
    src/main.cpp
    src/processManager.cpp
    src/searchCoordinator.cpp
    src/workerProcess.cpp
)

add_executable(e3_worker_test
    tests/workerProcessTest.cpp
    src/workerProcess.cpp
)

add_executable(e3_process_manager_test
    tests/processManagerTest.cpp
    src/processManager.cpp
    src/searchCoordinator.cpp
    src/workerProcess.cpp
)
