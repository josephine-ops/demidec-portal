import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  turbopack: {
    // The user's home directory contains an unrelated package-lock.json that
    // Next would otherwise pick as the workspace root. Pin it here.
    root: path.resolve(__dirname),
  },
  // File uploads in the admin curriculum flow pass the file body through a
  // Server Action. Both knobs need to clear the upload action's MAX_BYTES
  // (50 MB) — bodySizeLimit caps the Server Action itself, and
  // proxyClientMaxBodySize raises the limit the session-refresh middleware
  // sees so we don't get a warning on every large POST.
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
    proxyClientMaxBodySize: "50mb",
  },
};

export default nextConfig;
