import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// React, lucide-react and the Crew SDK come from the dashboard host at runtime (import map).
export default defineConfig({
  plugins: [react()],
  build: {
    lib: { entry: "src/App.tsx", formats: ["es"], fileName: () => "index.mjs" },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime", "lucide-react", /^@kirocrew\/app-sdk/],
    },
  },
});
