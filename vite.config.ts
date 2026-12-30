import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  assetsInclude: ["**/*.glb"],
  plugins: [react()],
  test: {
    include: ["src/**/*.spec.{ts,tsx}"],
    environment: "jsdom",
  },
});
