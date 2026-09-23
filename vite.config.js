import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// IMPORTANT: `base` must match your GitHub repo name for Pages to work.
// If your repo is github.com/<you>/wanderlog  ->  base: "/wanderlog/"
export default defineConfig({
  plugins: [react()],
  base: "/wanderlog/",
});
