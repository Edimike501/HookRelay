import type { NextConfig } from 'next';
import { loadDotEnvFile } from '@hookrelay/contracts';

loadDotEnvFile();

const apiInternalUrl = (process.env.API_INTERNAL_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  '',
);

const nextConfig: NextConfig = {
  transpilePackages: ['@hookrelay/contracts'],
  async rewrites() {
    return [
      {
        source: '/v1/:path*',
        destination: `${apiInternalUrl}/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
