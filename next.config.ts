import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enables https://localhost:3000 AND https://192.168.x.x:3000 in dev
  // so camera works on any device on the local network without ngrok.
  // Has no effect on production builds (Vercel / any HTTPS host).
  ...(process.env.NODE_ENV === "development" && {
    experimental: {
      httpsServer: true,
    },
  }),
};

export default nextConfig;