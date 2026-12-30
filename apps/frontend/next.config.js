const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The Docker image only needs the files the server uses
  ...(process.env.STANDALONE && { output: 'standalone', outputFileTracingRoot: path.join(__dirname, '../..') }),
};

module.exports = nextConfig;
