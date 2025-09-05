module.exports = {
  apps: [
    {
      name: 'tests-app',
      script: 'app.js',
      exec_mode: 'fork',
      instances: 1,
      env: {
        NODE_ENV: 'development',
        PORT: 11000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 11000
      }
    }
  ]
};
