# CollabNote

Real-time collaborative notes platform built from the `CollabNote.pdf` specification.

## Features

- JWT registration, login, logout, and `/api/auth/me`
- Notes dashboard split into owned and shared notes
- Create, edit, delete, and share notes by collaborator email
- Socket.IO rooms per note for live collaborative editing
- Autosave after 1 second of inactivity
- Owner/collaborator access control middleware
- Version history with the latest 20 snapshots and restore support

## Tech Stack

- Backend: Node.js, Express, Socket.IO, MongoDB, Mongoose, JWT, bcrypt
- Frontend: React, React Router, Axios, Socket.IO Client, CSS

## Setup

1. Copy environment variables:

   ```bash
   cp .env.example .env
   ```

2. Update `MONGODB_URI` and `JWT_SECRET` in `.env`.

3. Start the backend:

   ```bash
   npm run dev
   ```

4. Start the frontend in another terminal:

   ```bash
   cd client
   npm run dev
   ```

5. Open `http://localhost:5173`.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/notes`
- `POST /api/notes`
- `GET /api/notes/:id`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`
- `POST /api/notes/:id/share`
- `GET /api/notes/:id/versions`
- `POST /api/notes/:id/versions/:versionId/restore`
