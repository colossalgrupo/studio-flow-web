import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bundle mínimo e autocontido — importante na t3.micro (914 MB de RAM)
  // que também roda o backend Java.
  // Na Vercel o standalone quebra o build (next-server.js.nft.json ausente).
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
