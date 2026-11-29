import createNextIntlPlugin from 'next-intl/plugin';
const withNextIntl = createNextIntlPlugin('./src/i18n/request.js');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    cpus: 1, // Limit build workers to 1 to prevent database connection exhaustion
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/price',
        destination: '/en/pricing',
        permanent: true,
      },
      {
        source: '/:locale(en|th|cn)/price',
        destination: '/:locale/pricing',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/tlsmgt',
        destination: 'https://tlsmgt-portal-1042084733256.asia-southeast1.run.app/tlsmgt',
      },
      {
        source: '/tlsmgt/:path*',
        destination: 'https://tlsmgt-portal-1042084733256.asia-southeast1.run.app/tlsmgt/:path*',
      },
    ];
  },
};

export default withNextIntl(nextConfig);
