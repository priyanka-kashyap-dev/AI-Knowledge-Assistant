const targetPort = process.env.BACKEND_PORT || process.env.PORT || '3000';

module.exports = {
  '/api': {
    target: `http://127.0.0.1:${targetPort}`,
    secure: false,
    changeOrigin: true,
  },
};
