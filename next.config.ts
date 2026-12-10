import type { NextConfig } from "next";

const appHost = (() => {
  try {
    return new URL(process.env.APP_URL ?? "").host;
  } catch {
    return "";
  }
})();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // scripts/release.sh builds into a separate dir so the live build keeps serving meanwhile.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["web-push", "sharp"],
  // Lets the dev server accept HMR and server actions through the public hostname.
  allowedDevOrigins: appHost ? [appHost.split(":")[0]] : [],
  experimental: {
    serverActions: { allowedOrigins: appHost ? [appHost] : [], bodySizeLimit: "40mb" },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
