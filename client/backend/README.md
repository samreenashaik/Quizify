# Quizify backend

## Run locally

1. Install and start MongoDB locally, or use a MongoDB Atlas connection string.
2. If `.env` does not already exist, copy `.env.example` to `.env`; set `MONGODB_URI` and a private `JWT_SECRET` there.
3. Run `npm install`, then `npm start`.
4. The API listens on `http://localhost:5000`. The existing frontend uses this URL.

The server loads `.env` from this backend folder and starts listening only after MongoDB connects. Database connection logic is in `../../config/db.js`; schemas remain in `database.js`.

The default signup role is `student`. A signup request can include `"role": "host"` to create a quiz host. To create the initial admin, set `ADMIN_EMAIL` and register that email with `"role": "admin"`. Other users cannot self-assign the admin role.

## Main endpoints

- `GET /api/health`
- `POST /api/signup` and `POST /api/login`
- `GET /api/me` (Bearer token)
- `GET /api/quizzes` and `GET /api/quizzes/:id`
- `GET /api/host/quizzes` (host/admin)
- `POST /api/quizzes`, `PATCH /api/quizzes/:id`, and `DELETE /api/quizzes/:id` (host/admin)
- `POST /api/results` and `GET /api/results` (Bearer token)
- `GET /api/admin/stats`, `GET /api/admin/users`, and `PATCH /api/admin/users/:id/role` (admin)

Quiz questions sent to students do not include the answer key. Live games use Socket.IO with an authenticated token in `auth.token`; events are `game:create`, `game:join`, `game:start`, `game:answer`, and `game:next`. Live rooms and scores are kept in memory and reset when the server restarts.
