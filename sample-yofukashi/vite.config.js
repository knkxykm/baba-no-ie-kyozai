import { defineConfig } from 'vite';

// host を 127.0.0.1 にしておくと、自分のパソコンの中からしか開けない
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  preview: { host: '127.0.0.1', port: 5181, strictPort: true },
  // license: 配る物に入った部品の、著作権の文を集めて dist に書き出す
  build: { target: 'esnext', chunkSizeWarningLimit: 1500, license: { fileName: 'LICENSES.md' } },
});
