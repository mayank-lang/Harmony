#!/bin/bash
cd /mnt/c/Users/'My PC'/Desktop/NewIdea/android/app/src/main/cpp/llama.cpp/ggml/src/ggml-vulkan
mkdir -p build-shaders/vulkan-shaders.spv
for file_full in vulkan-shaders/*.comp; do
  file=$(basename "$file_full")
  echo "Generating for $file"
  vulkan-shaders/vulkan-shaders-gen --glslc "/mnt/c/Users/My PC/AppData/Local/Android/Sdk/ndk/27.0.12077973/shader-tools/windows-x86_64/glslc.exe" --source "$file_full" --output-dir build-shaders/vulkan-shaders.spv --target-cpp build-shaders/${file}.cpp --target-hpp build-shaders/ggml-vulkan-shaders.hpp --target-env vulkan1.3
done
vulkan-shaders/vulkan-shaders-gen --glslc "/mnt/c/Users/My PC/AppData/Local/Android/Sdk/ndk/27.0.12077973/shader-tools/windows-x86_64/glslc.exe" --output-dir build-shaders/vulkan-shaders.spv --target-hpp build-shaders/ggml-vulkan-shaders.hpp --target-env vulkan1.3
