ce, duration_minutes) VALUES
    ('Маникюр без покрытия',         1200.00,  60),
    ('Маникюр с покрытием гель-лак', 2000.00,  90),
    ('Укрепление + гель-лак',         2400.00, 110),
    ('Наращивание ногтей + дизайн',  3200.00, 150);

INSERT INTO appointments (client_id, service_id, appointment_date, appointment_time, status) VALUES
    (1, 2, '2026-12-05', '11:00', 'scheduled'),
    (2, 1, '2026-12-05', '13:00', 'scheduled'),
    (3, 4, '2026-12-05', '15:00', 'scheduled');

-- ----------------------------------------------------------------------------
-- 5. Представление (VIEW) для удобного просмотра расписания
-- ----------------------------------------------------------------------------
CREATE VIEW v_appointments_schedule AS
SELECT
    a.id                                          AS id,
    a.appointment_date                            AS appointment_date,
    to_char(a.appointment_time, 'HH24:MI')        AS appointment_time,
    s.duration_minutes                            AS duration_min,
    c.full_name                                   AS client_name,
    c.phone                                       AS client_phone,
    s.title                                       AS service_title,
    s.price                                       AS price_rub,
    a.status                                      AS status,
    c.notes                                       AS client_notes
FROM appointments a
JOIN clients  c ON c.id = a.client_id
JOIN services s ON s.id = a.service_id
ORDER BY a.appointment_date, a.appointment_time;

COMMIT;

-- ----------------------------------------------------------------------------
-- 6. Проверка результата
-- ----------------------------------------------------------------------------
SELECT * FROM v_appointments_schedule;