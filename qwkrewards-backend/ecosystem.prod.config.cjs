module.exports = {
  apps: [
    {
      name: 'qwkrewards-backend',
      cwd: '/var/www/qwk-rewards/qwkrewards-backend',
      script: 'npm',
      args: 'start',  // Use 'npm start' (not 'npm run dev')

      // Production environment
      env_production: {
        NODE_ENV: 'production',
        PORT: 9000,
        LOG_LEVEL: 'info',
        SMS_GATEWAY: 'true',
        // All other env vars should be in .env file
      },

      // Cluster mode for load balancing
      instances: 1,  // Single instance for production
      exec_mode: 'fork',

      // Auto-restart settings
      autorestart: true,
      max_memory_restart: '1G',
      min_uptime: '10s',
      max_restarts: 15,
      restart_delay: 4000,  // 4 seconds between restarts

      // Watch disabled in production
      watch: false,

      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/www/qwk-rewards/qwkrewards-backend/logs/prod-error.log',
      out_file: '/var/www/qwk-rewards/qwkrewards-backend/logs/prod-out.log',
      log_file: '/var/www/qwk-rewards/qwkrewards-backend/logs/prod-combined.log',
      combine_logs: true,
      merge_logs: true,

      // Process management
      kill_timeout: 5000,
      listen_timeout: 3000,

      // Graceful shutdown
      wait_ready: false,

      // Error handling
      exp_backoff_restart_delay: 100,

      // Cron restart (optional - restart daily at 3 AM)
      cron_restart: '0 3 * * *',

      // Source map support
      source_map_support: true,

      // Node.js args
      node_args: '--max-old-space-size=2048'
    }
  ],

  // Deployment configuration (optional)
  deploy: {
    production: {
      user: 'root',
      host: 'your-server-ip',
      ref: 'origin/main',
      repo: 'git@github.com:your-repo/qwkrewards-backend.git',
      path: '/var/www/qwk-rewards/qwkrewards-backend',
      'post-deploy': 'npm install && npx prisma generate && pm2 reload ecosystem.prod.config.js --env production',
      'pre-setup': 'mkdir -p /var/www/qwk-rewards/qwkrewards-backend/logs'
    }
  }
};
