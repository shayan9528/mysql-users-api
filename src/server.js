require('dotenv').config();

const createApp = require('./app');
const pool = require('./db');

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.');
}

async function start() {
  await pool.query('SELECT 1');
  const app = createApp(pool);
  const server = app.listen(port, () => {
    console.log(`Users API listening on http://localhost:${port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down.`);
    server.close(async (error) => {
      await pool.end();
      if (error) {
        console.error('Error while closing the HTTP server:', error);
        process.exitCode = 1;
      }
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(async (error) => {
  console.error('Failed to start the Users API. Check the MySQL connection and configuration:', error);
  await pool.end();
  process.exitCode = 1;
});
