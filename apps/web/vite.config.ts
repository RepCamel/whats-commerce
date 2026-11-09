import {defineConfig} from 'vite';
import solid from 'vite-plugin-solid';

const api = process.env.API_ORIGIN ?? 'http://127.0.0.1:3100';

export default defineConfig({
  plugins: [solid()],
  server: {host: 'localhost', port: 5180, strictPort: true, proxy: {'/api': api}},
});
