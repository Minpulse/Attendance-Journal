// Модуль для работы с HTTP API сервера
function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'x-auth-password': sessionStorage.getItem('journal_pass') || ''
    };
}

// 1. GET /api/journal
async function apiGetJournal() {
    const res = await fetch('/api/journal');
    if (!res.ok) throw new Error('Ошибка загрузки журнала');
    return await res.json();
}

// 2. POST /api/auth
async function apiCheckAuth(password) {
    const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'x-auth-password': password }
    });
    return res.ok;
}

// 3. POST /api/students
async function apiAddStudent(fullName, group) {
    const res = await fetch('/api/students', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ fullName, group })
    });
    if (!res.ok) throw new Error('Ошибка при добавлении студента');
    return await res.json();
}

// 4. PUT /api/students/:id
async function apiUpdateStudent(id, fullName, group) {
    const res = await fetch('/api/students/' + id, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ fullName, group })
    });
    if (!res.ok) throw new Error('Ошибка при обновлении студента');
    return await res.json();
}

// 5. DELETE /api/students/:id
async function apiDeleteStudent(id) {
    const res = await fetch('/api/students/' + id, {
        method: 'DELETE',
        headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Ошибка при удалении студента');
}

// 6. POST /api/dates
async function apiAddDate(date) {
    const res = await fetch('/api/dates', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ date })
    });
    if (!res.ok) throw new Error('Такая дата уже есть или неверный формат');
    return await res.json();
}

// 7. DELETE /api/dates/:date
async function apiDeleteDate(date) {
    const res = await fetch('/api/dates/' + date, {
        method: 'DELETE',
        headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Ошибка при удалении даты');
}

// 8. PATCH /api/attendance
async function apiUpdateAttendance(studentId, date, status) {
    const res = await fetch('/api/attendance', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ studentId, date, status })
    });
    if (!res.ok) throw new Error('Ошибка сохранения отметки');
}

// 9. PATCH /api/grades
async function apiUpdateGrade(studentId, date, grade) {
    const res = await fetch('/api/grades', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ studentId, date, grade })
    });
    if (!res.ok) throw new Error('Ошибка сохранения оценки');
}
