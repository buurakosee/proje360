import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: { serverActions: { bodySizeLimit: '50mb' } },
  webpack: (config) => {
    config.resolve.alias['@'] = path.join(dir, 'src');
    return config;
  },
};
export default nextConfig;
