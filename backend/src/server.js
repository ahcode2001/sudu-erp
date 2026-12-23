const env = require('./config/env');
const { createDatabase } = require('./db/database');
const { createApp } = require('./app');

async function start() {
  const database = await createDatabase(env.dbPath, { seed: true });
  const app = createApp({ database });

  const server = app.listen(env.port, () => {
    console.log(`SuDu AI ERP API running at http://localhost:${env.port}`);
    console.log(`SQLite DB: ${env.dbPath}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received; closing server...`);
    server.close(() => {
      database.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});