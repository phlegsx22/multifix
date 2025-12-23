import type { NextConfig } from "next";
import type { Configuration } from 'webpack';


const nextConfig: NextConfig = {  
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**"
      }
    ]
  }
};

export default nextConfig;
