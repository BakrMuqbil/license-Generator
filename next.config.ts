import type { NextConfig } from 'next';

const PAGE_EXTENSIONS = ['tsx', 'ts', 'jsx', 'js'];
const DEVELOPMENT_PHASE = 'phase-development-server';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,

  images: {
    unoptimized: true,
  },

  allowedDevOrigins: ['127.0.0.1'],
};

export default function config(phase: string): NextConfig {
  return {
    ...nextConfig,
    pageExtensions:
      phase === DEVELOPMENT_PHASE
        ? ['dev.tsx', ...PAGE_EXTENSIONS]
        : PAGE_EXTENSIONS,
  };
}