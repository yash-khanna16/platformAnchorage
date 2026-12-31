// next.config.mjs
import url from 'url-loader';

const nextConfig = {
  // Two pages of the old menu are part of others now.
  redirects: async () => [
    { source: "/admin/add-guest", destination: "/admin/add-booking", permanent: false },
    { source: "/admin/check-logs", destination: "/admin/search-guests", permanent: false },
  ],
  webpack: (config) => {
    config.module.rules.push({
      test: /\.ttf$/,
      use: {
        loader: 'url-loader',
        options: {
          limit: 100000, // Adjust the limit as needed
          name: '[name].[ext]',
          outputPath: 'static/fonts/',
        },
      },
    });

    return config;
  },
};

export default nextConfig;
