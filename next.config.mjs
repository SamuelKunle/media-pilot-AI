import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid experimental optimizePackageImports (lucide-react): it has caused flaky
  // webpack runtime errors ("__webpack_modules__[moduleId] is not a function") after HMR/upgrades.
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
