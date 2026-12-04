const test = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('./app');

function createMemoryPool() {
  const users = new Map();
  let nextId = 1;

  return {
    async execute(query, values = []) {
      if (query.startsWith('INSERT INTO users')) {
        const [name, email, age] = values;
        if ([...users.values()].some((user) => user.email === email)) {
          const error = new Error('Duplicate email');
          error.code = 'ER_DUP_ENTRY';
          throw error;
        }
        const id = nextId++;
        users.set(id, {
          id,
          name,
          email,
          age,
          created_at: new Date(),
          updated_at: new Date()
        });
        return [{ insertId: id }];
      }

      if (query.includes('ORDER BY id')) {
        return [[...users.values()].sort((a, b) => a.id - b.id)];
      }

      if (query.startsWith('SELECT') && query.includes('WHERE id = ?')) {
        const user = users.get(values[0]);
        return [user ? [{ ...user }] : []];
      }

      if (query.startsWith('UPDATE users SET')) {
        const match = query.match(/^UPDATE users SET (.+) WHERE id = \?$/);
        const userId = values[values.length - 1];
        const user = users.get(userId);
        if (!user || !match) {
          return [{ affectedRows: 0 }];
        }
        const fields = match[1].split(', ').map((assignment) => assignment.split(' = ')[0]);
        fields.forEach((field, index) => {
          user[field] = values[index];
        });
        user.updated_at = new Date();
        return [{ affectedRows: 1 }];
      }

      if (query.startsWith('DELETE FROM users')) {
        const affectedRows = users.delete(values[0]) ? 1 : 0;
        return [{ affectedRows }];
      }

      throw new Error(`Unexpected SQL in test: ${query}`);
    }
  };
}

test('users CRUD API validates input, handles conflicts, and reports missing records', async (t) => {
  const app = createApp(createMemoryPool());
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/users`;
  const request = async (path, method, body) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = response.status === 204 ? null : await response.json();
    return { response, data };
  };

  const created = await request('', 'POST', {
    name: ' Ada Lovelace ',
    email: 'ADA@example.com',
    age: 36
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.data.data.name, 'Ada Lovelace');
  assert.equal(created.data.data.email, 'ada@example.com');
  const id = created.data.data.id;

  const list = await request('', 'GET');
  assert.equal(list.response.status, 200);
  assert.equal(list.data.data.length, 1);
  assert.equal(list.data.data[0].id, id);

  const single = await request(`/${id}`, 'GET');
  assert.equal(single.response.status, 200);
  assert.equal(single.data.data.email, 'ada@example.com');

  const updated = await request(`/${id}`, 'PUT', { name: 'Ada Byron Lovelace' });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.data.name, 'Ada Byron Lovelace');

  const duplicate = await request('', 'POST', {
    name: 'Another Ada',
    email: 'ada@example.com'
  });
  assert.equal(duplicate.response.status, 409);

  const invalid = await request('', 'POST', { name: 'Missing email' });
  assert.equal(invalid.response.status, 400);
  assert.ok(invalid.data.error.details.fields.email);

  const malformedId = await request('/1.5', 'GET');
  assert.equal(malformedId.response.status, 400);

  const deleted = await request(`/${id}`, 'DELETE');
  assert.equal(deleted.response.status, 204);
  assert.equal(deleted.data, null);

  const missing = await request(`/${id}`, 'GET');
  assert.equal(missing.response.status, 404);
});
