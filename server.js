const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());
app.use(cors());

// Раздаём HTML, CSS и JS файлы из папки проекта
app.use(express.static(__dirname));

// Главная страница -> index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Страница кабинета мастера -> master.html
app.get('/master.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'master.html'));
});

// Подключение к PostgreSQL (оставь свои данные/пароль из текущего файла)
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'mysecretpassword',
    port: 5434 ,
});

pool.connect((err, client, release) => {
    if (err) {
        return console.error('Ошибка подключения к базе данных:', err.stack);
    }
    console.log('Успешно подключено к базе данных PostgreSQL!');
    release();
});

// Получить все записи на маникюр
app.get('/api/appointments', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM appointments ORDER BY appointment_date ASC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Ошибка сервера');
    }
});

// Создание записи с проверкой даты/времени и телефона
app.post('/api/appointments', async (req, res) => {
    try {
        const { full_name, phone, service_id, appointment_date, appointment_time } = req.body;

        // 1. Проверка телефона (минимум 10 цифр)
        const digitsOnly = String(phone || '').replace(/\D/g, '');
        if (digitsOnly.length < 10) {
            return res.status(400).json({ error: 'Введите корректный номер телефона' });
        }

        // 2. Запрет прошедшего времени
        if (!appointment_date || !appointment_time) {
            return res.status(400).json({ error: 'Укажите дату и время' });
        }
        const selectedDateTime = new Date(`${appointment_date}T${appointment_time}`);
        if (Number.isNaN(selectedDateTime.getTime()) || selectedDateTime < new Date()) {
            return res.status(400).json({ error: 'Нельзя записаться на прошедшее время' });
        }

        // Дальше — вставка в БД (подстрой под свои колонки/таблицы, если нужно)
        const result = await pool.query(
            `INSERT INTO appointments (service_id, appointment_date, appointment_time, status)
       VALUES ($1, $2, $3, 'scheduled')
       RETURNING *`,
            [service_id || 1, appointment_date, appointment_time]
        );

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера при создании записи' });
    }
});

app.listen(port, () => {
    console.log(`Сервер запущен на порту ${port}`);
});