import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The one .env file lives at the repo root, shared with the API.
const envDir = "..";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, "");
  // Locally, Vite forwards /api to uvicorn so the browser calls /api/... the same way it does
  // on Vercel, where the API is served under /api on the same domain.
  const apiProxyTarget = env.API_PROXY_TARGET || "http://127.0.0.1:8000";

  return {
    envDir,
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/api": apiProxyTarget,
      },
    },
  };
});
