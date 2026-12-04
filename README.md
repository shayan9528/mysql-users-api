# MySQL Users REST API

A CRUD API built with Node.js, Express, and MySQL.

## Requirements

- Node.js 18 or newer
- MySQL 8.0.16 or newer
- Postman (for the included API checks)

## Setup

1. Create the database and table:

   ```sh
   mysql -u root -p < database/schema.sql
   ```

2. Install dependencies and configure the connection:

   ```sh
   npm install
   ```

   Copy `.env.example` to `.env` and set `MYSQL_HOST`, `MYSQL_PORT`,
   `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` for your MySQL server.

3. Start the API:

   ```sh
   npm start
   ```

   The server listens on `http://localhost:3000` by default. It checks the
   MySQL connection before accepting requests. Use `npm run dev` for
   auto-restarting development mode.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/users` | Create a user |
| `GET` | `/api/users` | List all users |
| `GET` | `/api/users/:id` | Get a user |
| `PUT` | `/api/users/:id` | Update one or more user fields |
| `DELETE` | `/api/users/:id` | Delete a user |

Create a user with JSON:

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "age": 36
}
```

`name` and `email` are required on creation. `age` is optional and may be
`null`; otherwise it must be an integer from 0 to 150. Update requests accept
one or more of these fields. Names are trimmed, email addresses are trimmed
and lowercased, and unsupported fields are rejected.

Successful reads and writes return `{ "data": ... }`; list responses contain
an array in `data`. A successful delete returns `204 No Content`. Errors use
`{ "error": { "message": "...", "details": ... } }`. Invalid input returns
`400`, missing users/routes return `404`, duplicate email returns `409`,
oversized request bodies return `413`, and unexpected errors return `500`.

## Postman checks

1. Import `postman/Users API.postman_collection.json` in Postman.
2. Ensure the API and MySQL are running.
3. Run **MySQL Users API** in the Collection Runner, in the listed order.
   The requests create a user, exercise every CRUD endpoint, confirm the
   deleted user returns `404`, and check invalid-input validation. The
   collection stores the created ID automatically.

## Unit tests

```sh
npm test
```

These tests exercise all five routes over HTTP with an in-memory database
adapter; the Postman collection is provided for running the same CRUD flow
against your configured MySQL instance.

## Publish to GitHub

Initialize a Git repository, create an empty GitHub repository, then set its
remote and push the source:

```sh
git init
git add .
git commit -m "Build MySQL users REST API"
git branch -M main
git remote add origin https://github.com/<your-username>/<repository>.git
git push -u origin main
```

Do not commit `.env`; it is excluded by `.gitignore`.
