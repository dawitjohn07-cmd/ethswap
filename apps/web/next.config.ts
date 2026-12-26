import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@ethswap/domain-types', '@ethswap/contracts'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
