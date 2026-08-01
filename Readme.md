# 🎥 TubeStream Backend

A scalable backend for a YouTube-like video streaming platform built with **Node.js**, **Express.js**, and **MongoDB**. This project provides secure authentication, video management, user interactions, playlists, subscriptions, and other core features required for a modern video-sharing platform.

## 🚀 Features

### Authentication & Authorization
- User registration and login
- JWT-based authentication
- Refresh token mechanism
- Password hashing using bcrypt
- Secure logout

### User Management
- User profile management
- Update avatar and cover image
- Watch history
- Change password
- View channel profile

### Video Management
- Upload videos
- Update video details
- Delete videos
- Publish/Unpublish videos
- Fetch videos with pagination
- Search and filter videos

### Playlist
- Create playlists
- Update playlists
- Delete playlists
- Add or remove videos

### Subscription System
- Subscribe to channels
- Unsubscribe from channels
- Get subscriber count
- Get subscribed channels

### Like System
- Like/Unlike videos
- Like/Unlike comments
- Like/Unlike tweets (if implemented)

### Comments
- Add comments
- Update comments
- Delete comments
- Pagination support

### Dashboard
- Channel statistics
- Total videos
- Total views
- Total subscribers

---

## 🛠️ Tech Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcrypt
- Cloudinary
- Multer
- Cookie Parser
- CORS
- dotenv

---

## 📂 Project Structure

```
src/
├── controllers/
├── models/
├── routes/
├── middlewares/
├── utils/
├── db/
├── constants/
├── app.js
└── index.js
```

---

## ⚙️ Installation

### Clone the repository

```bash
git clone https://github.com/yourusername/tubestream_backend.git
```

### Navigate to the project

```bash
cd tubestream_backend
```

### Install dependencies

```bash
npm install
```

### Create a `.env` file

```env
PORT=8000

MONGODB_URI=

ACCESS_TOKEN_SECRET=
ACCESS_TOKEN_EXPIRY=1d

REFRESH_TOKEN_SECRET=
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Start the development server

```bash
npm run dev
```

---

## 📌 API Modules

- Authentication
- Users
- Videos
- Playlists
- Comments
- Likes
- Subscriptions
- Dashboard
- Health Check

---

## 🔒 Authentication

Protected routes require a valid JWT access token.

Example:

```
Authorization: Bearer <access_token>
```

---

## 📸 Media Storage

Media files are uploaded and managed using **Cloudinary**.

Supported uploads:

- Profile Avatar
- Cover Image
- Videos
- Thumbnails

---

## 📖 Learning Objectives

This project was built to gain practical experience with:

- REST API Design
- Authentication & Authorization
- MongoDB Data Modeling
- File Uploads
- Cloud Storage
- Error Handling
- Secure Backend Development
- MVC Architecture
- Production-ready Express Applications

---

## 📈 Future Improvements

- Video streaming optimization
- Notifications
- Real-time chat
- Live streaming
- Video recommendations
- Admin dashboard
- Analytics
- Email verification
- Two-factor authentication

---



## 👨‍💻 Author

**Nihar Nadiya**

GitHub: https://github.com/yourusername

LinkedIn: https://linkedin.com/in/yourprofile
