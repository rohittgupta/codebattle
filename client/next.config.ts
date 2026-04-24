// import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   /* config options here */
//   reactCompiler: true,
// };

// export default nextConfig;


/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  // Suppress hydration warnings in dev
  experimental: {
    missingSuspenseWithCSRBailout: false,
  },
};

module.exports = nextConfig;