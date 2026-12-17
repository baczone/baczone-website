'use strict';

const env = require('./config/env');
const { connect, disconnect } = require('./db/connect');
const { createApp } = require('./app');

async function main() {
  await connect(env.MONGODB_URI);
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    const lines = [
      '',
      '  BacZone API شغال ✔',
      '  -------------------------------------------------',
      '  السيرفر:   http://localhost:' + env.PORT,
      '  الصحة:     http://localhost:' + env.PORT + '/api/health',
      '  الكتالوج:  http://localhost:' + env.PORT + '/api/bootstrap',
      '  الداتابيز: ' + env.MONGODB_URI,
      '  البيئة:    ' + env.NODE_ENV,
      '  -------------------------------------------------',
      '  سيبه شغال في التيرمنال ده، وافتح الواجهة في المتصفح.',
      '  للإيقاف: Ctrl + C',
      '',
    ];
    console.log(lines.join('\n'));
  });

  const shutdown = async (signal) => {
    console.log('\n[باقي] جاي أقفل السيرفر (' + signal + ')...');
    server.close(async () => {
      await disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[unhandledRejection]', reason);
  });
}

main().catch((error) => {
  console.error('\n' + (error.message || error));
  process.exit(1);
});
