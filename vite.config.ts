import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { stockSignalApiPlugin } from './server/apiPlugin';

export default defineConfig({
  plugins: [react(), stockSignalApiPlugin()],
});
