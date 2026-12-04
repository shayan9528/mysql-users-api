const HttpError = require('../errors/http-error');

const allowedFields = new Set(['name', 'email', 'age']);

function validateUserPayload(body, { partial = false } = {}) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  const fields = Object.keys(body);
  const unknownFields = fields.filter((field) => !allowedFields.has(field));
  if (unknownFields.length > 0) {
    throw new HttpError(400, 'Request contains unsupported fields.', {
      fields: unknownFields
    });
  }

  if (fields.length === 0) {
    throw new HttpError(400, 'Provide at least one user field.');
  }

  const errors = {};
  const user = {};

  if (!partial && !Object.prototype.hasOwnProperty.call(body, 'name')) {
    errors.name = 'Name is required.';
  }
  if (!partial && !Object.prototype.hasOwnProperty.call(body, 'email')) {
    errors.email = 'Email is required.';
  }

  if (Object.prototype.hasOwnProperty.call(body, 'name')) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      errors.name = 'Name must be a non-empty string.';
    } else if (body.name.trim().length > 100) {
      errors.name = 'Name must be 100 characters or fewer.';
    } else {
      user.name = body.name.trim();
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'email')) {
    if (typeof body.email !== 'string') {
      errors.email = 'Email must be a string.';
    } else {
      const email = body.email.trim().toLowerCase();
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = 'Enter a valid email address (maximum 254 characters).';
      } else {
        user.email = email;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'age')) {
    if (body.age !== null && (!Number.isInteger(body.age) || body.age < 0 || body.age > 150)) {
      errors.age = 'Age must be an integer from 0 to 150, or null.';
    } else {
      user.age = body.age;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, 'Validation failed.', { fields: errors });
  }

  return user;
}

function parseUserId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new HttpError(400, 'User id must be a positive integer.');
  }

  const id = Number(value);
  if (!Number.isSafeInteger(id) || id > 4294967295) {
    throw new HttpError(400, 'User id must be a valid positive integer.');
  }

  return id;
}

module.exports = { parseUserId, validateUserPayload };
