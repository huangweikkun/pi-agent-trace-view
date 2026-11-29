import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base: './' 保证构建产物可通过 file:// 本地直接打开（NFR4）
export default defineConfig({
    base: './',
    plugins: [react()],
    build: {
        outDir: 'dist',
        target: 'es2020',
    },
});
