cmake_minimum_required(VERSION 3.22.1)
project("harmony_llama")

set(LLAMA_BUILD_TESTS     OFF CACHE BOOL "" FORCE)
set(LLAMA_BUILD_EXAMPLES  OFF CACHE BOOL "" FORCE)
set(LLAMA_BUILD_SERVER    OFF CACHE BOOL "" FORCE)
set(GGML_CUDA             OFF CACHE BOOL "" FORCE)
set(GGML_OPENCL           OFF CACHE BOOL "" FORCE)
set(GGML_METAL            OFF CACHE BOOL "" FORCE)
set(GGML_NATIVE           OFF CACHE BOOL "" FORCE)
set(GGML_OPENMP           OFF CACHE BOOL "" FORCE)

# Vulkan is removed
set(GGML_VULKAN           OFF CACHE BOOL "" FORCE)

add_subdirectory(src/main/cpp/llama.cpp)

add_library(llama_jni SHARED src/main/cpp/llama_jni.cpp)

target_include_directories(llama_jni PRIVATE
    src/main/cpp/llama.cpp/include
    src/main/cpp/llama.cpp/ggml/include
)

target_link_libraries(llama_jni
    llama
    android
    log
    c++_shared
)

add_library(whisper_jni SHARED 
    src/main/cpp/whisper_jni.cpp
    src/main/cpp/whisper/whisper.cpp-master/src/whisper.cpp
)

target_include_directories(whisper_jni PRIVATE
    src/main/cpp/whisper/whisper.cpp-master/include
    src/main/cpp/llama.cpp/ggml/include
    src/main/cpp/llama.cpp/ggml/src
)

target_link_libraries(whisper_jni
    ggml
    android
    log
    c++_shared
)

target_compile_definitions(whisper_jni PRIVATE
    WHISPER_VERSION="1.0.0"
)
