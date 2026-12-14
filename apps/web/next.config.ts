import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@parenting-tools/domain',
    '@parenting-tools/application',
    '@parenting-tools/design-tokens',
  ],
};

export default nextConfig;
