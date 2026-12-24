import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,

  experimental: { agentUpgrade: false },
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default config;
