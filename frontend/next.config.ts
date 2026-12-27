export default {
  devIndicators: false,
  async rewrites() {
    return process.env.LOCAL_PREVIEW === '1'
      ? [
          {
            source: '/api/:path*',
            destination: 'http://127.0.0.1:4000/api/:path*',
          },
        ]
      : [];
  },
};
