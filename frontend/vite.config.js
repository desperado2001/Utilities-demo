import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({build:{rollupOptions:{input:{main:fileURLToPath(new URL('./index.html',import.meta.url)),twin:fileURLToPath(new URL('./twin.html',import.meta.url))}}},server:{proxy:{'/api':process.env.DEMO_BACKEND_URL || 'http://127.0.0.1:8000'}}});
