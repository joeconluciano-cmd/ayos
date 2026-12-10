import type { NextConfig } from "next";

// Cache Components is off: every page here depends on who is logged in,
// so plain request-time rendering is simpler and fits the app.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
