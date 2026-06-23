import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server uses esbuild. NOTE: `vite build` (rollup) needs a native addon that
// this machine's Application Control policy blocks, so the package `build` script
// runs a type-check instead; use `build:bundle` on a host that allows native addons.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
