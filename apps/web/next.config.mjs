import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@pradhans-cafe/shared-types', 'three'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
    ],
  },
  webpack: (config) => {
    config.resolve.alias['@pradhans-cafe/shared-types'] = path.resolve(
      __dirname,
      '../../packages/shared-types/src/index.ts',
    );
    return config;
  },
};

export default nextConfig;
