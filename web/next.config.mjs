/** @type {import('next').NextConfig} */

const nextConfig = {
  reactCompiler: true,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  allowedDevOrigins: [process.env.HOST_IP, "127.0.0.1"].filter(Boolean),
  env: {
    FONT_SIZE_FOR_PREVIEW: process.env.FONT_SIZE_FOR_PREVIEW,
  },
};

export default nextConfig;