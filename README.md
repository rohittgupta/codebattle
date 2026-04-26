# ⚔️ CodeBattle — Competitive Programming Arena

A full-stack competitive programming platform where users can create, share, and participate in coding contests with real-time leaderboards, proctored environments, and live admin monitoring.

## 🚀 Features

### For Participants
- 📝 Browse and register for coding contests
- 💻 Built-in Monaco code editor (C++, Python, Java, JavaScript)
- ⏱️ Real-time contest timer
- 🏆 Live leaderboard updates via WebSocket
- 🔒 Proctored environment (fullscreen + tab detection)

### For Contest Creators
- ➕ Create public or private contests
- 🔗 Share via link or invite code
- 📊 Real-time admin panel with live monitoring
- 👥 View participant activity and status
- 🚩 Flag suspicious users

### Security
- 🛡️ XSS prevention (sanitized input + CSP headers)
- 🔐 CSRF protection
- 🍪 JWT in httpOnly cookies (SameSite=Strict)
- 🚫 NoSQL injection prevention
- ⚡ Rate limiting (Nginx + Express dual layer)
- 🔒 Security headers (Helmet + Nginx)

## 🏗️ Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | Next.js 14, TypeScript, Tailwind CSS |
| Editor     | Monaco Editor                       |
| State      | Zustand                             |
| Backend    | Node.js, Express.js                 |
| Database   | MongoDB (Mongoose)                  |
| Cache      | Redis                               |
| Real-time  | Socket.io                           |
| Proxy      | Nginx (rate limiting, caching)      |
| Deploy     | Docker, Docker Compose, AWS EC2     |

## 📁 Project Structure
codebattle/
├── client/ # Next.js frontend
├── server/ # Express.js backend
├── nginx/ # Nginx configuration
├── scripts/ # Deployment scripts
├── docs/ # Documentation
└── docker-compose.yml
