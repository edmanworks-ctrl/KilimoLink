module.exports = {
  apps: [{
    name: 'kilimolink-backend',
    script: 'server.js',
    cwd: './backend',
    env: {
      NODE_ENV: 'production',
      PORT: 5000,
    },
    env_development: {
      NODE_ENV: 'development',
      PORT: 5001,
    },
    instances: 1,
    exec_mode: 'fork',
    watch: false,
    max_restarts: 5,
    min_uptime: '10s',
  }],
};
