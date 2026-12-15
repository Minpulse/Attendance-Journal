const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const PASSWORD = '7777';
const filePath = path.join(__dirname, 'journal.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Чтение файла журнала
function getJournal() {
    if (!fs.existsSync(filePath)) {
        const startData = { dates: ['10.11', '12.11'], students: [] };
        fs.writeFileSync(filePath, JSON.stringify(startData, null, 4));
        return startData;
    }
    try {
        const text = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(text);
    } catch (err) {
        return { dates: ['10.11', '12.11'], students: [] };
    }
}

// Запись файла журнала
function saveJournal(data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
}

// Проверка заголовка авторизации
function isAuthorized(req) {
    return req.headers['x-auth-password'] === PASSWORD;
}

// 1. GET /api/journal — получить весь журнал
app.get('/api/journal', (req, res) => {
    const data = getJournal();
    res.status(200).json(data);
});

// 2. POST /api/auth — проверка пароля преподавателя
app.post('/api/auth', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Введен неправильный пароль' });
    }
    res.status(200).json({ status: 'authorized' });
});

// 3. POST /api/students — создать нового студента (201 Created / 400 / 401)
app.post('/api/students', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const name = req.body.fullName ? req.body.fullName.trim() : '';
    const group = req.body.group ? req.body.group.trim() : 'Без группы';

    if (name === '') {
        return res.status(400).json({ error: 'Поле ФИО не может быть пустым' });
    }

    const data = getJournal();
    const newStudent = {
        id: String(Date.now()),
        fullName: name,
        group: group,
        attendance: {}
    };

    data.students.push(newStudent);
    saveJournal(data);
    res.status(201).json(newStudent);
});

// 4. PUT /api/students/:id — полное обновление карточки студента (200 OK / 400 (не заполнено фио и (или) группа) / 401 (нет авторизации) / 404 (студент не найден))
app.put('/api/students/:id', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const name = req.body.fullName ? req.body.fullName.trim() : '';
    const group = req.body.group ? req.body.group.trim() : '';

    if (name === '' || group === '') {
        return res.status(400).json({ error: 'ФИО и группа обязательны' });
    }

    const data = getJournal();
    let updatedStudent = null;

    for (let i = 0; i < data.students.length; i++) {
        if (data.students[i].id === req.params.id) {
            data.students[i].fullName = name;
            data.students[i].group = group;
            updatedStudent = data.students[i];
        }
    }

    if (!updatedStudent) {
        return res.status(404).json({ error: 'Студент с таким ID не найден' });
    }

    saveJournal(data);
    res.status(200).json(updatedStudent);
});

// 5. DELETE /api/students/:id — удалить студента (200 OK / 401 / 404)
app.delete('/api/students/:id', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const data = getJournal();
    const newStudents = [];
    let found = false;

    for (let i = 0; i < data.students.length; i++) {
        if (data.students[i].id === req.params.id) {
            found = true;
        } else {
            newStudents.push(data.students[i]);
        }
    }

    if (!found) {
        return res.status(404).json({ error: 'Студент не найден' });
    }

    data.students = newStudents;
    saveJournal(data);
    res.status(200).json({ status: 'deleted', id: req.params.id });
});

// 6. POST /api/dates — добавить дату занятия (201 Created / 400 / 401)
app.post('/api/dates', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const newDate = req.body.date ? req.body.date.trim() : '';
    if (newDate === '') {
        return res.status(400).json({ error: 'Укажите дату занятия' });
    }

    const data = getJournal();
    if (data.dates.includes(newDate)) {
        return res.status(400).json({ error: 'Такая дата уже есть в журнале' });
    }

    data.dates.push(newDate);
    saveJournal(data);
    res.status(201).json({ date: newDate });
});

// 7. DELETE /api/dates/:date — удалить дату занятия (200 OK / 401 / 404)
app.delete('/api/dates/:date', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const delDate = req.params.date;
    const data = getJournal();

    if (!data.dates.includes(delDate)) {
        return res.status(404).json({ error: 'Дата не найдена' });
    }

    const newDates = [];
    for (let i = 0; i < data.dates.length; i++) {
        if (data.dates[i] !== delDate) {
            newDates.push(data.dates[i]);
        }
    }
    data.dates = newDates;

    for (let i = 0; i < data.students.length; i++) {
        delete data.students[i].attendance[delDate];
    }

    saveJournal(data);
    res.status(200).json({ status: 'deleted', date: delDate });
});

// 8. PATCH /api/attendance — обновление тега посещаемости (200 OK / 400 / 401 / 404)
app.patch('/api/attendance', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const allowed = ['П', 'Н', 'У', 'О', ''];
    const { studentId, date, status } = req.body;

    if (!allowed.includes(status)) {
        return res.status(400).json({ error: 'Недопустимый тег посещаемости' });
    }

    const data = getJournal();
    let target = null;

    for (let i = 0; i < data.students.length; i++) {
        if (data.students[i].id === studentId) {
            target = data.students[i];
        }
    }

    if (!target) {
        return res.status(404).json({ error: 'Студент не найден' });
    }

    if (status === '') {
        delete target.attendance[date];
    } else {
        target.attendance[date] = status;
    }

    saveJournal(data);
    res.status(200).json({ status: 'updated', studentId, date, tag: status });
});

app.listen(PORT, () => {
    console.log('Запущен: http://localhost:' + PORT);
});

// 9. PATCH /api/grades — выставление оценки за занятие
app.patch('/api/grades', (req, res) => {
    if (!isAuthorized(req)) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const allowed = ['5', '4', '3', '2', ''];
    const { studentId, date, grade } = req.body;

    if (!allowed.includes(String(grade))) {
        return res.status(400).json({ error: 'Недопустимая оценка' });
    }

    const data = getJournal();
    let target = null;

    for (let i = 0; i < data.students.length; i++) {
        if (String(data.students[i].id) === String(studentId)) {
            target = data.students[i];
        }
    }

    if (!target) {
        return res.status(404).json({ error: 'Студент не найден' });
    }

    if (!target.grades) {
        target.grades = {};
    }

    if (grade === '') {
        delete target.grades[date];
    } else {
        target.grades[date] = String(grade);
    }

    saveJournal(data);
    res.status(200).json({ status: 'updated', studentId, date, grade: grade });
});

