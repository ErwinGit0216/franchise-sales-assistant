import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // LangSmith imports an optional package ("ws") that the bundler cannot resolve; load it from node_modules at runtime instead.
  serverExternalPackages: ['langsmith'],
};

export default nextConfig;
