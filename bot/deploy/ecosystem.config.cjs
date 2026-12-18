// Конфиг pm2: запуск из папки bot командой `pm2 start deploy/ecosystem.config.cjs`
module.exports = {
  apps: [
    {
      name: 'otves-bot',
      script: 'src/index.js',
      cwd: __dirname + '/..',
      instances: 1, // long polling: строго один экземпляр
      autorestart: true,
      max_memory_restart: '200M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
