/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['cheerio', 'axios'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
