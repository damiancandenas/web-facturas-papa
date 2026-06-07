/** @type {import('next').NextConfig} */
const nextConfig = {
  // Aumenta el límite de body para el upload de facturas (hasta 20MB)
  experimental: {
    serverActions: {
      bodySizeLimit: '20mb',
    },
  },
};

export default nextConfig;
