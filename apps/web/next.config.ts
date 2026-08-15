import type { NextConfig } from 'next';
import { networkInterfaces } from 'node:os';

const localDevelopmentHosts = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === 'IPv4' && !address.internal)
  .map((address) => address.address);

const internalApiUrl = process.env.INTERNAL_API_URL ?? 'http://localhost:3001';

const scriptSource = process.env.NODE_ENV === 'development'
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1', ...localDevelopmentHosts],
  skipTrailingSlashRedirect: true,
  transpilePackages: ['@bopaihui/ui', '@bopaihui/contracts'],
  async rewrites() {
    return [
      { source: '/api/socket.io', destination: `${internalApiUrl}/socket.io/` },
      { source: '/api/socket.io/:path*', destination: `${internalApiUrl}/socket.io/:path*` },
      { source: '/api/:path*', destination: `${internalApiUrl}/:path*` },
    ];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'Content-Security-Policy', value: `default-src 'self'; ${scriptSource}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https: http://localhost:59000 http://127.0.0.1:59000; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'` },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
};

export default nextConfig;
