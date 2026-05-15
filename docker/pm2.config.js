module.exports = {
  apps: [
    {
      name: 'aiclex-api',
      script: 'dist/main.js',
      cwd: '/app',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
      error_file: '/var/log/aiclex/api-error.log',
      out_file: '/var/log/aiclex/api-out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      watch: false,
      max_restarts: 10,
      restart_delay: 5000,
    },
  ],
};
