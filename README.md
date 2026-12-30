# Social App

A Social Media Backend API built with **Node.js, TypeScript, Express.js, MongoDB, and Redis**.

## Overview

Social App is a backend project that provides authentication, user management, and social networking features.

## Core Features

### Authentication & Authorization
- User Registration
- Email Verification
- Login & Session Management
- Access Token & Refresh Token
- Token Refreshing & Revocation
- Password Reset
- Google OAuth 2.0

### User Management
- User Profile Retrieval
- Profile Updates
- Follow / Unfollow
- User Search & Suggestions
- Public & Private Profiles

## Technologies

- Node.js
- TypeScript
- Express.js
- MongoDB
- Mongoose
- Redis
- JWT
- Zod
- Multer

## Project Structure

The project follows a modular architecture, separating business logic into independent modules.

- `config/` – Application configuration.
- `DB/` – Database connections and models.
- `modules/` – Application features.
- `middlewares/` – Request processing and authentication.
- `utils/` – Reusable helper functions.
- `services/` – External service integrations.
- `types/` – Shared TypeScript types.
- `constants/` – Application constants.

## Installation

```bash
git clone <repository-url>
cd social-app
npm install
```

Configure your environment variables using `.env.example`.

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Production

```bash
npm start
```

## License

ISC