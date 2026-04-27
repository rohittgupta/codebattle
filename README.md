# ⚡ CodeBattle — Competitive Programming Arena

A full-stack, real-time competitive programming platform where users can create contests, solve problems, and compete live with proctoring, leaderboards, and instant judging.

> **Live:** [http://18.60.105.224](http://18.60.105.224)

---

## 🎯 Features

- **Contest Management** — Create/schedule contests with auto start/end, public/private visibility, and participant registration
- **Live Coding Editor** — Monaco (VS Code) editor with C++, Java, Python, JavaScript support
- **Real-Time Leaderboard** — Socket.io powered live updates every 30 seconds
- **Proctoring System** — Fullscreen enforcement, tab-switch detection, warning system, auto-disqualification
- **Admin Dashboard** — Contest stats, user management, real-time activity feed
- **Instant Judging** — Submit code and get results pushed via WebSocket
- **Security** — JWT httpOnly cookies, Helmet, rate limiting, input sanitization, CSRF protection

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| **State Management** | Zustand |
| **Code Editor** | Monaco Editor |
| **Backend** | Node.js, Express 4 |
| **Database** | MongoDB (Mongoose 9) |
| **Real-Time** | Socket.io 4 |
| **Cache** | Redis 7 |
| **Reverse Proxy** | Nginx (HTTP/2, gzip, rate limiting) |
| **Containers** | Docker + Docker Compose |
| **Hosting** | AWS EC2 |

---

## 📁 Project Structure

```
codebattle/
├── client/                      # Next.js 16 Frontend
│   └── src/
│       ├── app/                 # Pages (App Router)
│       │   ├── login/           # Auth pages
│       │   ├── register/
│       │   ├── dashboard/       # User dashboard
│       │   └── contests/        # Contest CRUD, problems, admin, leaderboard
│       ├── components/          # UI (Button, Card, Modal), Editor, Proctoring
│       ├── hooks/               # useAuth, useSocket, useContest
│       ├── stores/              # Zustand stores (auth, contest, socket)
│       ├── lib/                 # API client, socket client, utils
│       └── types/               # TypeScript interfaces
│
├── server/                      # Express Backend
│   ├── server.js                # Entry point + graceful shutdown
│   └── src/
│       ├── config/              # Environment, DB, Socket.io setup
│       ├── models/              # User, Contest, Problem, Submission, Registration, ActivityLog
│       ├── controllers/         # Route handlers
│       ├── services/            # Business logic (submission processing)
│       ├── middleware/          # Auth, CSRF, rate limiting, sanitization, error handling
│       ├── routes/              # API route definitions
│       ├── socket/              # Contest rooms, leaderboard, proctoring
│       └── utils/               # ApiError, ApiResponse, asyncHandler
│
├── nginx/nginx.conf             # Reverse proxy config
├── docker-compose.yml           # Full stack orchestration (5 services)
└── .env.example                 # Environment template
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ | MongoDB | Redis

### Local Development

```bash
git clone https://github.com/rohittgupta/codebattle.git
cd codebattle
cp .env.example .env

# Start databases
docker-compose up mongo redis -d

# Backend (terminal 1)
cd server && npm install && npm run dev

# Frontend (terminal 2)
cd client && npm install && npm run dev
```

**Frontend:** http://localhost:3000 | **API:** http://localhost:5000/api

### Production (Docker)

```bash
cp .env.example .env.production
# Edit with real secrets

docker-compose build --no-cache
docker-compose up -d
docker-compose ps
```

**App:** http://localhost (port 80 via Nginx)

---

## 🔌 API Reference

### Authentication
```
POST   /api/auth/register       Register new user
POST   /api/auth/login          Login (sets httpOnly cookie)
POST   /api/auth/logout         Logout (clears cookie)
GET    /api/auth/me             Get current user profile
GET    /api/auth/csrf-token     Get CSRF token
```

### Contests
```
GET    /api/contests            List all contests
POST   /api/contests            Create contest
GET    /api/contests/:id        Get contest details
PUT    /api/contests/:id        Update contest (owner only)
DELETE /api/contests/:id        Delete contest (owner only)
POST   /api/contests/:id/register   Register for contest
GET    /api/contests/my         Get my created/joined contests
```

### Problems
```
GET    /api/problems/:contestId           List problems
POST   /api/problems/:contestId           Add problem (owner only)
GET    /api/problems/:contestId/:id       Get problem details
PUT    /api/problems/:contestId/:id       Update problem
DELETE /api/problems/:contestId/:id       Delete problem
```

### Submissions
```
POST   /api/submissions                   Submit code (rate limited: 10/min)
GET    /api/submissions/my/:contestId     Get my submissions
GET    /api/submissions/:id               Get submission details
```

### Leaderboard
```
GET    /api/leaderboard/:contestId        Get full leaderboard
GET    /api/leaderboard/:contestId/my-rank   Get my rank
```

### Admin
```
GET    /api/admin/:contestId/stats        Contest statistics
GET    /api/admin/:contestId/activity     Activity feed
GET    /api/admin/:contestId/users        Participant list
```

### Health
```
GET    /api/health              Server health check
```

---

## 🔒 Security Features

| Feature | Implementation |
|---------|---------------|
| **Authentication** | JWT in httpOnly + SameSite=Lax cookies |
| **CSRF Protection** | SameSite cookies + double-submit pattern |
| **XSS Prevention** | Helmet CSP headers + input sanitization |
| **NoSQL Injection** | express-mongo-sanitize |
| **Rate Limiting** | Auth: 5/min, API: 30/s, Submissions: 10/min |
| **HTTP Security** | Helmet (HSTS, X-Frame-Options, X-Content-Type) |
| **Parameter Pollution** | HPP middleware |

---

## 🌐 WebSocket Events

### Client → Server
```
join_contest        Join a contest room
leave_contest       Leave a contest room
heartbeat           Keep-alive ping (every 30s)
tab_switch          Report tab switch violation
fullscreen_exit     Report fullscreen exit
window_blur         Report window blur
```

### Server → Client
```
joined_contest      Confirmation + online count
contest_started     Contest went live
contest_ended       Contest finished
submission_result   Judging result (accepted/wrong_answer)
leaderboard_data    Full leaderboard update
warning_issued      Proctoring warning
user_flagged        User disqualified
```

---

## 🐳 Docker Services

| Service | Container | Port | Purpose |
|---------|-----------|------|---------|
| **Nginx** | codebattle-nginx | 80 | Reverse proxy, rate limiting, caching |
| **Client** | codebattle-client | 3000 | Next.js frontend |
| **Server** | codebattle-server | 5000 | Express API + Socket.io |
| **MongoDB** | codebattle-mongo | 27017 | Primary database |
| **Redis** | codebattle-redis | 6379 | Caching + session store |

---

## ⚙️ Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000
JWT_SECRET=your_jwt_secret
JWT_EXPIRE=7d
COOKIE_SECRET=your_cookie_secret
CSRF_SECRET=your_csrf_secret

# Client
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_WS_URL=ws://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
MONGO_URI=mongodb://localhost:27017/codebattle
REDIS_URL=redis://localhost:6379

# Docker MongoDB
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=password123
```

---

## 📦 Deployment (AWS EC2)

```bash
# SSH into server
ssh -i codebattle.pem ubuntu@18.60.105.224

# Pull latest code
cd codebattle && git pull

# Rebuild and deploy
docker-compose build --no-cache
docker-compose up -d

# Check status
docker-compose ps
docker-compose logs server --tail 20
```

## 👤 Author

**Rohit Kumar Gupta** — [@rohittgupta](https://github.com/rohittgupta)
