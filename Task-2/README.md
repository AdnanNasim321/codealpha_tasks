# Lumina — Mini Social Media Platform

A complete, full-stack Mini Social Media Platform built with **HTML5, CSS3, Vanilla JavaScript**, **Node.js, Express.js**, and **MongoDB (Mongoose)**.

---

## Features

- **User Authentication**: Registration, login, bcrypt password hashing, JWT authentication, logout, and protected API routes/pages.
- **User Profiles**: Public profiles showing username, circular profile picture, bio, post count, follower count, following count, and all posts by that user.
- **Edit Profile**: Update username, bio, and upload or remove a profile picture with live preview.
- **Posts & Media Uploads**: Create text posts with optional image uploads (`multer`), view the feed newest-first, and delete your own posts.
- **Comments**: Add comments below posts, view commenter usernames and timestamps, and delete your own comments.
- **Like System**: Dynamic like/unlike toggling without page reload, with duplicate-like prevention.
- **Follow System**: Follow/unfollow other users (self-follow prevented), search/discover users, and browse Followers/Following lists with live count updates.
- **Modern UI/UX**: Instagram-inspired responsive layout, desktop sidebar navigation, mobile top/bottom navigation, dark & light theme toggle, loading indicators, and toast notifications.

---

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js, Multer, bcryptjs, jsonwebtoken
- **Database**: MongoDB with Mongoose

---

## Project Structure

```text
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── postController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── Comment.js
│   │   ├── Post.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── commentRoutes.js
│   │   ├── postRoutes.js
│   │   └── userRoutes.js
│   ├── uploads/
│   └── server.js
├── frontend/
│   ├── css/
│   │   ├── components.css
│   │   └── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── edit-profile.js
│   │   ├── feed.js
│   │   ├── followers.js
│   │   ├── nav.js
│   │   ├── posts-ui.js
│   │   ├── profile.js
│   │   ├── theme.js
│   │   └── toast.js
│   ├── edit-profile.html
│   ├── followers.html
│   ├── index.html
│   ├── login.html
│   ├── profile.html
│   └── register.html
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` and adjust values if needed:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mini_social_media
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

---

## Installation & Running Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- [MongoDB](https://www.mongodb.com/) running locally on port `27017` (or a MongoDB Atlas URI in `.env`)

### Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Ensure `.env` exists in the project root (see `.env.example`).

3. **Start MongoDB** (if not already running as a background service)
   ```bash
   mongod --dbpath ./mongodb-data
   ```

4. **Start the server**
   ```bash
   npm start
   ```
   Or for development auto-reload:
   ```bash
   npm run dev
   ```

5. **Open in browser**
   Visit `http://localhost:5000/login.html` (or `http://localhost:5000`).

---

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Login and receive JWT
- `GET /api/auth/me` — Get current authenticated user (protected)

### Users
- `GET /api/users?search=` — Discover/search users (protected)
- `GET /api/users/:id` — Get user profile and posts (protected)
- `PUT /api/users/profile` — Update own profile & profile picture (protected)
- `POST /api/users/:id/follow` — Follow/unfollow a user (protected)
- `GET /api/users/:id/followers` — List followers of a user (protected)
- `GET /api/users/:id/following` — List users followed by a user (protected)

### Posts
- `GET /api/posts` — Fetch feed posts newest-first (protected)
- `POST /api/posts` — Create post with text and/or image upload (protected)
- `DELETE /api/posts/:id` — Delete own post (protected)
- `POST /api/posts/:id/like` — Toggle like/unlike on a post (protected)

### Comments
- `GET /api/posts/:id/comments` — List comments for a post (protected)
- `POST /api/posts/:id/comments` — Add a comment to a post (protected)
- `DELETE /api/comments/:id` — Delete own comment (protected)
