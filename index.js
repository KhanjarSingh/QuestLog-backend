
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET;

app.use(cors());
app.use(express.json());

const authenticate = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    jwt.verify(token, SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Token invalid' });
        req.user = user;
        next();
    });
};


// Helper to get user with rank
const getUserWithRank = async (userId) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const rank = await prisma.user.count({
        where: { xp: { gt: user.xp } }
    }) + 1;
    return { ...user, rank };
};

app.post('/api/auth/signup', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { username, password: hashedPassword },
        });
        const token = jwt.sign({ id: user.id, username: user.username }, SECRET);
        // New user is last rank usually, but let's calc to be safe
        const rank = await prisma.user.count({
            where: { xp: { gt: user.xp } }
        }) + 1;
        res.json({ token, user: { ...user, rank } });
    } catch (e) {
        res.status(400).json({ error: 'Username already taken' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await prisma.user.findUnique({ where: { username } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, SECRET);

    // Calc rank
    const rank = await prisma.user.count({
        where: { xp: { gt: user.xp } }
    }) + 1;

    res.json({ token, user: { ...user, rank } });
});

app.get('/api/auth/me', authenticate, async (req, res) => {
    const userWithRank = await getUserWithRank(req.user.id);
    res.json(userWithRank);
});


app.get('/api/todos', authenticate, async (req, res) => {
    const todos = await prisma.todo.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' }
    });
    res.json(todos);
});

app.post('/api/todos', authenticate, async (req, res) => {
    const { title, note, category, priority } = req.body;
    const todo = await prisma.todo.create({
        data: {
            title,
            note,
            category,
            priority,
            userId: req.user.id
        }
    });
    res.json(todo);
});

app.patch('/api/todos/:id', authenticate, async (req, res) => {
    const { id } = req.params;
    const { completed, title, note, category, priority } = req.body;

    try {
        const existingTodo = await prisma.todo.findUnique({ where: { id } });

        if (existingTodo.completed && completed === false) {
            return res.status(400).json({ error: 'Quest is already complete! No take-backs.' });
        }

        // Calculate XP if completing
        if (completed && !existingTodo.completed) {
            let xpGain = 10; // Medium/Default
            if (existingTodo.priority === 'high') xpGain = 20;
            if (existingTodo.priority === 'low') xpGain = 5;

            // Streak Logic
            const user = await prisma.user.findUnique({ where: { id: req.user.id } });
            const today = new Date();
            const lastActive = user.lastActive ? new Date(user.lastActive) : null;
            let newStreak = user.streak;

            const isSameDay = lastActive &&
                today.getFullYear() === lastActive.getFullYear() &&
                today.getMonth() === lastActive.getMonth() &&
                today.getDate() === lastActive.getDate();

            // Simplified check for yesterday (ignoring month boundaries for brevity, better to use library in prod)
            const oneDay = 24 * 60 * 60 * 1000;
            const diffDays = lastActive ? Math.round(Math.abs((today - lastActive) / oneDay)) : null;

            if (!lastActive) {
                newStreak = 1; // First Action
            } else if (diffDays === 1) {
                newStreak += 1; // Consecutive Day
            } else if (diffDays > 1 && !isSameDay) {
                newStreak = 1; // Streak Broken (if not same day)
            }
            // If isSameDay, keep streak

            await prisma.user.update({
                where: { id: req.user.id },
                data: {
                    xp: { increment: xpGain },
                    streak: newStreak,
                    lastActive: today,
                }
            });

            // Level Up Check
            const updatedUser = await prisma.user.findUnique({ where: { id: req.user.id } });
            const newLevel = Math.floor(updatedUser.xp / 100) + 1;
            if (newLevel > updatedUser.level) {
                await prisma.user.update({
                    where: { id: updatedUser.id },
                    data: { level: newLevel }
                });
            }
        }

        const updatedTodo = await prisma.todo.update({
            where: { id },
            data: { completed, title, note, category, priority }
        });

        // Return new rank in response
        const userWithRank = await getUserWithRank(req.user.id);

        res.json({ todo: updatedTodo, xp: userWithRank.xp, level: userWithRank.level, streak: userWithRank.streak, rank: userWithRank.rank });
    } catch (e) {
        console.error(e);
        res.status(400).json({ error: 'Failed to update' });
    }
});

app.delete('/api/todos/:id', authenticate, async (req, res) => {
    await prisma.todo.delete({ where: { id: req.params.id } });
    res.json({ success: true });
});


app.get('/api/leaderboard', async (req, res) => {
    const topUsers = await prisma.user.findMany({
        take: 10,
        orderBy: { xp: 'desc' },
        select: { id: true, username: true, xp: true, level: true }
    });
    res.json(topUsers);
});

app.listen(PORT, () => {
    console.log(`QuestLog Backend running on port ${PORT}`);
});
