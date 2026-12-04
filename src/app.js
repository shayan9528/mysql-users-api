const express = require('express');
const HttpError = require('./errors/http-error');
const errorHandler = require('./middleware/error-handler');
const createUsersRouter = require('./routes/users');

function createApp(pool) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/users', createUsersRouter(pool));
  app.use((_req, _res, next) => next(new HttpError(404, 'Route not found.')));
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
