const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: 'passwords.env' });
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { mainPage } = require('./serverFunctions.js');
const { authPage } = require('./serverFunctions.js');
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

const app = express();
app.use(cookieParser());
app.use(express.json());
app.use(morgan('combined'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.text({ type: 'text/plain' }));
const bcrypt = require('bcryptjs');
const { ok } = require('assert');
//Middleware для проверки токена
function checkCookieAuth(req, res, next) {
    const token = req.cookies.authToken;

    if (!token) {
        console.log('Куки с токеном нет');
        req.user = null;
        return next();
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            console.log('Неверный токен в куках:', err.message);
            req.user = null;
            // Очищаем невалидную куку
            res.clearCookie('authToken');
            return next();
        }
        console.log('Токен валиден для пользователя', user.username);
        req.user = user;
        return next();
    });
}
app.get('/', checkCookieAuth, (req, res) => {
    if (req.user) {
        // Если пользователь авторизован - на dashboard
        return res.redirect('/dashboard');
    } else {
        // Иначе - главная страница
        return mainPage(req, res);
    }
});
app.get('/dashboard', checkCookieAuth, (req, res) => {
    if (!req.user) {
        return res.redirect('/');
    } else {
        return authPage(req, res);
    }
});
////ОТправяем состяние таймера
app.post('/api/auth/data', checkCookieAuth, async (req, res) => {
    try {
        const { date, minute } = req.body;
        const userResult = await pool.query(
            `SELECT id FROM users WHERE email=$1`,
            [req.user.email],
        );
        const userId = userResult.rows[0].id;
        const timeEntry = await pool.query(
            `INSERT INTO time_entries (user_id, date, minutes) 
       VALUES ($1, $2, $3) 
       RETURNING id, user_id, date, minutes, created_at`,
            [userId, date, minute],
        );
        console.log('Данные сохранены:', req.body);
        return res.status(200).json({
            success: true,
            message: 'Данные успешно сохранены',
            data: timeEntry.rows[0],
        });
    } catch (error) {
        console.error('Ошибка при отпроавке данных:', error);
        return res.status(500).json({
            success: false,
            message: 'Ошибка при сохранении данных',
            error: error.message,
        });
    }
});
// РЕГИСТРАЦИЯ
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({
                message: 'Все поля обязательны: username, email, password',
            });
        }
        const userExists = await pool.query(
            'SELECT id FROM users WHERE email=$1 OR user_login=$2',
            [email, username],
        );
        if (userExists.rows.length > 0) {
            return res.status(400).json({
                message:
                    'Пользователь с таким email или username уже существует',
            });
        }
        const salt = 10;
        const password_hash = await bcrypt.hash(password, salt);
        //////////////////////////////////////////////////////
        const result = await pool.query(
            `INSERT INTO users (user_login, email, password_hash) 
       VALUES ($1, $2, $3) 
       RETURNING id, user_login, email, created_at`,
            [username, email, password_hash],
        );
        await pool.query(
            `INSERT INTO timer_sesions (user_id, minutes, seconds, is_running, session_type) 
       VALUES ($1, $2, $3, $4, $5)`,
            [result.rows[0].id, 25, 0, false, 'work'],
        );
        //СОЗДАЕМ ТОКЕН
        const token = jwt.sign(
            {
                userId: result.rows[0].id,
                username: result.rows[0].user_login,
                email: result.rows[0].email,
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN },
        );
        res.cookie('authToken', token, {
            httpOnly: true, // Не доступен из JS (защита от XSS)
            secure: process.env.NODE_ENV === 'production', // HTTPS в продакшене
            sameSite: 'strict', // Защита от CSRF
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 дней
            path: '/', // Доступен на всех путях
        });
        console.log('Создан токен для пользователя ID:', result.rows[0].id);
        res.status(201).json({
            message: 'Пользователь успешно зарегистрирован',
            token: token,
            user: {
                id: result.rows[0].id,
                username: result.rows[0].user_login,
                email: result.rows[0].email,
                created_at: result.rows[0].created_at,
            },
        });
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        res.status(500).json({
            message: 'Ошибка сервера при регистрации',
            error: error.message,
        });
    }
});
// Логика входа в учетную запись
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        // Найти пользователя
        const userRusult = await pool.query(
            `SELECT * FROM users WHERE user_login=$1`,
            [username],
        );
        if (userRusult.rows.length === 0) {
            return res
                .status(401)
                .json({ message: 'Неверный логин или пароль' });
        }
        const user = userRusult.rows[0];
        // ПРОВЕРЯЧЕМ ПАРОЛЬ
        const validPassword = await bcrypt.compare(
            password,
            user.password_hash,
        );
        if (!validPassword) {
            return res
                .status(401)
                .json({ messege: 'Неверный пароль или логин' });
        }
        // ВХОД УСПЕШНЫЙ
        //СОЗДАЕМ ТОКЕН
        const token = jwt.sign(
            {
                userId: userRusult.rows[0].id,
                username: userRusult.rows[0].user_login,
                email: userRusult.rows[0].email,
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN },
        );
        res.cookie('authToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: '/',
        });
        console.log('Создан токен для пользователя ID:', userRusult.rows[0].id);
        res.json({
            massage: 'ВХОД ВЫПОЛНЕН',
            token: token,
            user: {
                id: user.id,
                username: user.user_login,
                email: user.email,
            },
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.post('/api/clear-cookies', (req, res) => {
    // Очищаем HttpOnly cookies
    res.clearCookie('authToken', {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
    });

    res.clearCookie('token', {
        path: '/',
        httpOnly: true,
        secure: true,
    });

    res.json({ success: true });
});
////// Отправляем данные на клиент
app.post('/api/auth/getdata', checkCookieAuth, async (req, res) => {
    try {
        const userResult = await pool.query(
            `select sum(minutes) from time_entries
where date=$1 and user_id=$2`,
            [req.body, req.user.userId],
        );
        const sumMinute = userResult.rows[0].sum;
        return res.status(200).json({
            success: true,
            message: 'Данные успешно предоставлены',
            data: sumMinute,
        });
    } catch (error) {
        console.error('Ошибка при отпроавке данных:', error);
        return res.status(500).json({
            success: false,
            message: 'Ошибка при сохранении данных',
            error: error.message,
        });
    }
});

app.listen(5000, () => console.log('server is started'));
