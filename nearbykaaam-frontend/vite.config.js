import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";


export default defineConfig({
  plugins: [
    react({
      include: /src[\\/].*\.[tj]sx?$/,
    }),
  ],
  cacheDir: "C:/Users/Kunal/AppData/Local/Temp/nearbykaaam-vite-cache",
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        app: "index.html",
      },
    },
  },
});
