import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  assetsInclude: ['**/*.wasm', '**/*.onnx', '**/*.onnx_data'],
  worker: {
    format: 'iife'
  },
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
})
