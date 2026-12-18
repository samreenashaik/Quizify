<div align="center">

<h1>Quizify</h1>
<p><strong>Learn a little. Quiz a lot.</strong></p>
<p>A web-based quiz app for practicing coding subjects, tracking results, and hosting live quiz games.</p>

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Live-Socket.IO-010101?logo=socketdotio&logoColor=white)

</div>

<p align="center">
  <img src="./docs/quizify-home.png" alt="Quizify landing page" width="48%">
  <img src="./docs/quizify-subjects.png" alt="Quizify subject selection" width="48%">
</p>

## What is Quizify?

Quizify is a learning project that combines a React quiz interface with a Node.js API. Students can practice Python, Java, JavaScript, and HTML/CSS questions, then view their saved quiz history. The backend also provides quiz-authoring APIs, role-based admin endpoints, and Socket.IO events for PIN-based live games.

<p align="center">
  <img src="./docs/architecture.svg" alt="Quizify application architecture" width="100%">
</p>

## Features

- **Student accounts** — register and log in with JWT authentication.
- **Subject practice** — multiple-choice quizzes for four programming subjects.
- **Progress history** — save scores and review previous attempts.
- **Quiz APIs** — create, update, publish, and delete quizzes as a host or admin.
- **Live quiz foundation** — create a six-digit game PIN, join a room, advance timed questions, and broadcast scores with Socket.IO.
- **Admin APIs** — view platform counts and manage user roles.

> The current React UI implements student practice, login/signup, and quiz history. Quiz-authoring, admin, and live-game API features are available in the backend but still need corresponding frontend screens. Live-game state is in memory and resets when the backend restarts.

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React, Vite |
| API | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Live updates | Socket.IO |

## Run locally

### Requirements

- Node.js 20.19 or newer
- MongoDB locally, or a MongoDB Atlas database

### 1. Install dependencies

From the project root:

```powershell
npm.cmd install
```

### 2. Configure MongoDB

In PowerShell:

```powershell
Set-Location .\client\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Open `client/backend/.env` and set your MongoDB connection string and a private JWT secret. For MongoDB Atlas, use the connection string from your Atlas cluster. Keep `.env` private; it is ignored by Git. Never replace a real `.env` with the example if it already contains your settings.

### 3. Start the backend

In the `client/backend` directory:

```powershell
npm.cmd install
npm.cmd start
```

The server loads its `.env`, connects to MongoDB, and only then listens at `http://localhost:5000`. Check the connection with:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

### 4. Start the frontend

From the project root in a second terminal:

```powershell
Set-Location .\frontend
npm.cmd install
npm.cmd run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## API overview

All authenticated REST requests use `Authorization: Bearer <token>`.

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/health` | Public |
| `POST` | `/api/signup` | Public |
| `POST` | `/api/login` | Public |
| `GET` | `/api/me` | Signed in |
| `GET` | `/api/quizzes` | Public |
| `GET` | `/api/host/quizzes` | Host/admin |
| `POST` | `/api/quizzes` | Host/admin |
| `PATCH`, `DELETE` | `/api/quizzes/:id` | Owner/admin |
| `POST`, `GET` | `/api/results` | Signed in |
| `GET` | `/api/admin/stats`, `/api/admin/users` | Admin |
| `PATCH` | `/api/admin/users/:id/role` | Admin |

Signup creates a student by default. A host signup can pass `"role": "host"`. Admin signup is restricted to the email configured by `ADMIN_EMAIL`.

## Live quiz events

Connect to Socket.IO with the user's JWT in `auth.token`. Main client events are `game:create`, `game:join`, `game:start`, `game:answer`, and `game:next`. The server broadcasts question updates, participant lists, leaderboards, and game completion.

See [the backend README](./client/backend/README.md) for additional API and setup details.

## Project layout

```text
config/db.js                 Shared MongoDB connection
client/backend/server.js     Express API and Socket.IO server
client/backend/database.js   Mongoose schemas
client/backend/.env.example  Safe environment template
frontend/                    React + Vite application
docs/                        README visuals
```

## Notes

- The MongoDB connection URI and JWT secret belong in `client/backend/.env`, never in source control.
- Existing SQLite data is not automatically migrated to MongoDB.
- Live rooms and scores are currently held in memory.
