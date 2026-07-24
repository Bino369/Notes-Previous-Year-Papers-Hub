# Notes & Previous Year Papers Hub

A web application designed for college students to upload, organize, search, and download study notes, previous year question papers, and assignments structured by semester and subject.

---

## Tech Stack

- **Frontend**: Plain HTML5, Vanilla CSS3, JavaScript (ES6+, No Frameworks)
- **Backend**: Node.js & Express.js
- **Database**: MySQL (`mysql2/promise`)
- **Authentication**: Session-based auth using `express-session` & `bcrypt` for password hashing
- **File Uploads**: `multer` (Files stored locally in `/uploads` folder, metadata stored in MySQL)

---

## Features

1. **User Authentication (Signup/Login/Logout)**:
   - Secure account registration with email validation.
   - Password hashing using `bcrypt` (10 salt rounds).
   - Session-based login (`express-session`) with httpOnly cookie storage.

2. **File Upload System**:
   - Upload study notes, previous year papers, or assignments (PDF, Doc, Images, etc.).
   - Dynamic subject selection based on chosen Semester (Sem 1 to Sem 6).
   - Local disk storage with timestamp-sanitized filename generation to prevent file overwrite collisions.

3. **Browse & Search Portal**:
   - Live keyword search matching filename or subject name.
   - Filtering by Semester (1-6), Subject, and Document Type (*Notes / Previous Year Paper / Assignment*).
   - Display of uploader's name and exact date of upload.

4. **Secure Download**:
   - Direct authenticated file downloads served via backend response stream.

---

## Database Schema

Database Name: `notes_hub`

- **`users`**: `id`, `name`, `email`, `password_hash`
- **`subjects`**: `id`, `name`, `semester`
- **`files`**: `id`, `uploaded_by` (FK -> `users`), `subject_id` (FK -> `subjects`), `type`, `filename`, `filepath`, `upload_date`

---

## Project Structure

```text
Notes & Previous Year Papers Hub/
├── public/                 # Static frontend assets
│   ├── css/
│   │   └── style.css       # Main stylesheet
│   ├── js/
│   │   └── app.js          # Shared JS (Auth check, navbar, helper functions)
│   ├── index.html          # Dashboard & Statistics
│   ├── login.html          # Login & Registration page
│   ├── upload.html         # File upload portal
│   └── browse.html         # Search & filter resource hub
├── routes/                 # Express route handlers
│   ├── auth.js             # Authentication routes (/api/auth)
│   ├── upload.js           # Multer file upload route (/api/upload)
│   └── files.js            # Resource browsing & download routes (/api/files)
├── uploads/                # Local storage for uploaded documents
├── .gitignore              # Ignored files for Git
├── db.js                   # MySQL connection pool setup
├── package.json            # Project dependencies & scripts
├── README.md               # Project documentation
├── schema.sql              # Database creation & subjects seed script
├── server.js               # Express application entry point
├── start-db.sh             # Helper script to start local database
└── stop-db.sh              # Helper script to stop local database
```

---

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MySQL Server (v8.0 or higher)

### Installation & Running

1. **Clone or Navigate to the Project Directory**:
   ```bash
   cd "Notes & Previous Year Papers Hub"
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start the Local Database**:
   ```bash
   ./start-db.sh
   ```

4. **Initialize Database Schema & Subjects Seed** *(First time setup)*:
   ```bash
   /opt/homebrew/bin/mysql --socket="/Users/binoy/.gemini/antigravity-ide/mysql_data/mysql.sock" -u root < schema.sql
   ```

5. **Start the Express Web Server**:
   ```bash
   npm start
   ```

6. **Access in Browser**:
   Open your browser and visit: **[http://localhost:3000](http://localhost:3000)**

---

## API Endpoints Overview

### Authentication (`/api/auth`)
- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Authenticate user & start session
- `POST /api/auth/logout` - End current session
- `GET  /api/auth/me` - Get current session user profile

### File Upload (`/api/upload`)
- `POST /api/upload` - Upload file & save metadata in DB (*Requires Auth*)

### Resource Management (`/api/files`)
- `GET /api/files` - List files (supports query parameters: `semester`, `subject_id`, `type`, `query`)
- `GET /api/files/subjects` - List subjects (supports query parameter: `semester`)
- `GET /api/files/download/:id` - Secure file download stream (*Requires Auth*)

---

## Key Points for Project Viva / Defense

1. **Why MySQL + Node.js?**: Relational DB (MySQL) is ideal for strict relationships between users, subjects, and uploaded files using Foreign Keys (`FK`).
2. **Password Security**: Passwords are never stored in plain text. `bcrypt` uses a salt factor of 10 to generate irreversible password hashes.
3. **Session vs JWT**: Session-based auth (`express-session`) uses server-side memory/storage and sets an `httpOnly` session cookie (`connect.sid`) to mitigate XSS attacks.
4. **File Storage Best Practices**: Heavy files (PDFs, docs) are kept on the local file system (`/uploads`), while only light metadata (filename, path, uploader ID) is saved in MySQL for database speed and optimization.
