import type { NextConfig } from 'next';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  // Semua panggilan /api/* diteruskan ke NestJS. Browser hanya berbicara dengan satu origin,
  // sehingga cookie httpOnly berjalan tanpa CORS dan token tidak pernah terlihat oleh JavaScript.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
  poweredByHeader: false,
};

export default nextConfig;
