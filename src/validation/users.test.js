const test = require('node:test');
const assert = require('node:assert/strict');
const HttpError = require('../errors/http-error');
const { parseUserId, validateUserPayload } = require('./users');

test('validates and normalizes a user payload', () => {
  assert.deepEqual(
    validateUserPayload({ name: '  Ada Lovelace ', email: ' ADA@EXAMPLE.COM ', age: 36 }),
    { name: 'Ada Lovelace', email: 'ada@example.com', age: 36 }
  );
});

test('requires name and email when creating a user', () => {
  assert.throws(
    () => validateUserPayload({ age: 36 }),
    (error) => error instanceof HttpError
      && error.status === 400
      && error.details.fields.name === 'Name is required.'
      && error.details.fields.email === 'Email is required.'
  );
});

test('rejects invalid fields and invalid ages', () => {
  assert.throws(
    () => validateUserPayload({ name: 'Ada', email: 'ada@example.com', age: 151 }),
    (error) => error instanceof HttpError && Boolean(error.details.fields.age)
  );
  assert.throws(
    () => validateUserPayload({ name: 'Ada', email: 'ada@example.com', isAdmin: true }),
    (error) => error instanceof HttpError && error.details.fields[0] === 'isAdmin'
  );
});

test('allows partial updates but rejects empty updates', () => {
  assert.deepEqual(validateUserPayload({ age: null }, { partial: true }), { age: null });
  assert.throws(
    () => validateUserPayload({}, { partial: true }),
    (error) => error instanceof HttpError && error.status === 400
  );
});

test('accepts only positive safe user ids', () => {
  assert.equal(parseUserId('12'), 12);
  assert.throws(() => parseUserId('0'), HttpError);
  assert.throws(() => parseUserId('1.5'), HttpError);
});
