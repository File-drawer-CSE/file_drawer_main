import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Forward API calls to the Python backend (uvicorn file_drawer.api:app),
    // so the browser sees the site and the API as one origin.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
});
