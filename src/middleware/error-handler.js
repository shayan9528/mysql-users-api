const HttpError = require('../errors/http-error');

function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: { message: 'Request body contains invalid JSON.' } });
    return;
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: { message: 'Request body is too large.' } });
    return;
  }

  if (error instanceof HttpError) {
    const response = { error: { message: error.message } };
    if (error.details) {
      response.error.details = error.details;
    }
    res.status(error.status).json(response);
    return;
  }

  if (error.code === 'ER_DUP_ENTRY' || error.errno === 1062) {
    res.status(409).json({ error: { message: 'A user with this email already exists.' } });
    return;
  }

  console.error('Unhandled API error:', error);
  res.status(500).json({ error: { message: 'An unexpected server error occurred.' } });
}

module.exports = errorHandler;
