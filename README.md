# QuestLog Backend - REST API

Backend REST API for QuestLog, a gamified task management application. Built with Node.js, Express, and Prisma ORM with PostgreSQL database.

## Features

- **User Authentication**: JWT-based authentication with bcrypt password hashing
- **Todo Management**: CRUD operations for tasks/quests
- **Gamification Logic**: XP calculation, leveling system, and streak tracking
- **Leaderboard**: Global user rankings based on XP
- **Real-time Stats**: User rank calculation and progress tracking

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT (jsonwebtoken) + bcrypt
- **Environment**: dotenv

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone https://github.com/KhanjarSingh/QuestLog-backend.git
cd QuestLog-backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/questlog"
JWT_SECRET="your-secret-key-here"
PORT=3000
```

4. Run Prisma migrations:
```bash
npx prisma migrate dev
```

5. Generate Prisma Client:
```bash
npx prisma generate
```

6. Start the server:
```bash
npm start
```

The server will run on `http://localhost:3000` (or your specified PORT)

## API Endpoints

### Authentication

#### Sign Up
```
POST /api/auth/signup
Body: { username: string, password: string }
Response: { token: string, user: object }
```

#### Login
```
POST /api/auth/login
Body: { username: string, password: string }
Response: { token: string, user: object }
```

#### Get Current User
```
GET /api/auth/me
Headers: { Authorization: "Bearer <token>" }
Response: { id, username, xp, level, streak, rank, ... }
```

### Todos/Quests

#### Get All Todos
```
GET /api/todos
Headers: { Authorization: "Bearer <token>" }
Response: [{ id, title, note, completed, category, priority, ... }]
```

#### Create Todo
```
POST /api/todos
Headers: { Authorization: "Bearer <token>" }
Body: { title: string, note?: string, category: string, priority: string }
Response: { id, title, ... }
```

#### Update Todo
```
PATCH /api/todos/:id
Headers: { Authorization: "Bearer <token>" }
Body: { completed?: boolean, title?: string, note?: string, category?: string, priority?: string }
Response: { todo: object, xp: number, level: number, streak: number, rank: number }
```

#### Delete Todo
```
DELETE /api/todos/:id
Headers: { Authorization: "Bearer <token>" }
Response: { success: true }
```

### Leaderboard

#### Get Top Users
```
GET /api/leaderboard
Response: [{ id, username, xp, level }]
```

## Database Schema

### User Model
- `id`: UUID (Primary Key)
- `username`: String (Unique)
- `password`: String (Hashed)
- `xp`: Integer (Default: 0)
- `level`: Integer (Default: 1)
- `streak`: Integer (Default: 0)
- `lastActive`: DateTime (Nullable)
- `todos`: Relation to Todo[]
- `createdAt`: DateTime

### Todo Model
- `id`: UUID (Primary Key)
- `title`: String
- `note`: String (Nullable)
- `completed`: Boolean (Default: false)
- `category`: String (Default: "other")
- `priority`: String (Default: "medium")
- `userId`: String (Foreign Key)
- `user`: Relation to User
- `createdAt`: DateTime

## Gamification Logic

### XP Rewards
- **Low Priority**: 5 XP
- **Medium Priority**: 10 XP
- **High Priority**: 20 XP

### Leveling System
- Level = floor(XP / 100) + 1
- Every 100 XP = 1 Level

### Streak System
- Increments by 1 for consecutive daily completions
- Resets to 1 if a day is missed
- Maintains streak for same-day multiple completions

### Ranking System
- Dynamic rank calculation based on XP
- Rank = Count of users with higher XP + 1

## Frontend Repository

The frontend mobile application for this API is available at:
**https://github.com/KhanjarSingh/QuestLog.git**

**Live Demo**: https://questlog.expo.app/

## Development

### Run Prisma Studio (Database GUI)
```bash
npx prisma studio
```

### Create New Migration
```bash
npx prisma migrate dev --name migration_name
```

### Reset Database
```bash
npx prisma migrate reset
```

## Security Features

- Password hashing with bcrypt (10 salt rounds)
- JWT token-based authentication
- Protected routes with authentication middleware
- CORS enabled for cross-origin requests

## Error Handling

The API returns appropriate HTTP status codes:
- `200`: Success
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden (Invalid Token)
- `500`: Internal Server Error

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Contact

For any queries or suggestions, please open an issue on GitHub.
