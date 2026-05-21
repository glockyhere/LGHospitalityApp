/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@procentric/schemas", "@procentric/protocol"],
  experimental: {
    serverActions: { bodySizeLimit: "3mb" }
  },
  async redirects() {
    return [{ source: "/", destination: "/fleet", permanent: false }];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/api/orchestrator/:path*",
          destination: `${process.env.ORCHESTRATOR_URL ?? "http://localhost:7301"}/:path*`
        },
        {
          source: "/api/tenancy/:path*",
          destination: `${process.env.TENANCY_URL ?? "http://localhost:7302"}/:path*`
        },
        {
          source: "/api/telemetry/:path*",
          destination: `${process.env.TELEMETRY_URL ?? "http://localhost:7303"}/:path*`
        }
      ]
    };
  },
  env: {
    PROCENTRIC_REGION: process.env.PROCENTRIC_REGION ?? "eu-west-3"
  }
};

export default nextConfig;
