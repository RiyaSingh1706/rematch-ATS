import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The server only accepts requests from port 5173, so do not move to another one.
  server: { port: 5173, strictPort: true },
});
