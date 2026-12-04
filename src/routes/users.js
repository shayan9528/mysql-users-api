const express = require('express');
const HttpError = require('../errors/http-error');
const { parseUserId, validateUserPayload } = require('../validation/users');

const userColumns = ['id', 'name', 'email', 'age', 'created_at', 'updated_at'];
const userFields = userColumns.join(', ');

function createUsersRouter(pool) {
  const router = express.Router();

  router.post('/', async (req, res, next) => {
    try {
      const user = validateUserPayload(req.body);
      const [result] = await pool.execute(
        'INSERT INTO users (name, email, age) VALUES (?, ?, ?)',
        [user.name, user.email, user.age === undefined ? null : user.age]
      );
      const [rows] = await pool.execute(
        `SELECT ${userFields} FROM users WHERE id = ?`,
        [result.insertId]
      );

      res.location(`/api/users/${result.insertId}`).status(201).json({ data: rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.get('/', async (_req, res, next) => {
    try {
      const [rows] = await pool.execute(`SELECT ${userFields} FROM users ORDER BY id`);
      res.json({ data: rows });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const id = parseUserId(req.params.id);
      const [rows] = await pool.execute(
        `SELECT ${userFields} FROM users WHERE id = ?`,
        [id]
      );
      if (rows.length === 0) {
        throw new HttpError(404, 'User not found.');
      }
      res.json({ data: rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const id = parseUserId(req.params.id);
      const user = validateUserPayload(req.body, { partial: true });
      const [existingRows] = await pool.execute(
        `SELECT ${userFields} FROM users WHERE id = ?`,
        [id]
      );
      if (existingRows.length === 0) {
        throw new HttpError(404, 'User not found.');
      }

      const updates = Object.entries(user);
      const assignments = updates.map(([field]) => `${field} = ?`);
      const values = updates.map(([, value]) => value);
      await pool.execute(
        `UPDATE users SET ${assignments.join(', ')} WHERE id = ?`,
        [...values, id]
      );

      const [rows] = await pool.execute(
        `SELECT ${userFields} FROM users WHERE id = ?`,
        [id]
      );
      res.json({ data: rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const id = parseUserId(req.params.id);
      const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        throw new HttpError(404, 'User not found.');
      }
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = createUsersRouter;
