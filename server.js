const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());
app.use(cors());
app.use(express.static(__dirname));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Кабинет мастера
app.get('/master.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'master.html'));
});

// Подключение к PostgreSQL
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: 'mysecretpassword', // ← свой пароль
    port: 5434                   // ← свой порт
});

pool.connect((err, client, release) => {
    if (err) {
        return console.error('Ошибка подключения к базе данных:', err.stack);
    }
    console.log('Успешно подключено к базе данных PostgreSQL!');
    release();
});

// ====================== API ======================

// Получить все записи
app.get('/api/appointments', async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT 
        a.id,
        a.service_id,
        a.appointment_date,
        a.appointment_time,
        a.status,
        c.full_name,
        c.phone
      FROM appointments a
      LEFT JOIN clients c ON c.id = a.client_id
      ORDER BY a.appointment_date, a.appointment_time
    `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Создать запись
app.post('/api/appointments', async (req, res) => {
    try {
        const { full_name, phone, service_id, appointment_date, appointment_time } = req.body;

        // Проверка телефона
        const digitsOnly = String(phone || '').replace(/\D/g, '');
        if (digitsOnly.length < 10) {
            return res.status(400).json({ error: 'Введите корректный номер телефона' });
        }

        // Проверка даты и времени
        if (!appointment_date || !appointment_time) {
            return res.status(400).json({ error: 'Укажите дату и время' });
        }

        const selectedDateTime = new Date(`${appointment_date}T${appointment_time}`);
        if (Number.isNaN(selectedDateTime.getTime()) || selectedDateTime < new Date()) {
            return res.status(400).json({ error: 'Нельзя записаться на прошедшее время' });
        }

        // Ищем клиента
        let clientResult = await pool.query(
            'SELECT id FROM clients WHERE phone = $1',
            [phone]
        );

        let clientId;

        if (clientResult.rows.length > 0) {
            clientId = clientResult.rows[0].id;
        } else {
            // Создаём нового клиента
            const newClient = await pool.query(
                `INSERT INTO clients (full_name, phone)
         VALUES ($1, $2)
         RETURNING id`,
                [full_name || 'Клиент', phone]
            );
            clientId = newClient.rows[0].id;
        }

        // Создаём запись
        const result = await pool.query(
            `INSERT INTO appointments (client_id, service_id, appointment_date, appointment_time, status)
       VALUES ($1, $2, $3, $4, 'scheduled')
       RETURNING *`,
            [clientId, service_id || 1, appointment_date, appointment_time]
        );

        res.status(201).json(result.rows[0]);

    } catch (err) {
        console.error('Ошибка при создании записи:', err);
        res.status(500).json({ error: 'Ошибка сервера при создании записи' });
    }
});

// Отмена записи
app.patch('/api/appointments/:id/cancel', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `UPDATE appointments SET status = 'cancelled' WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Запись не найдена' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Удаление записи
app.delete('/api/appointments/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM appointments WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Запись не найдена' });
        }

        res.json({ message: 'Запись удалена' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Запуск
app.listen(port, () => {
    console.log(`Сервер запущен на порту ${port}`);
});