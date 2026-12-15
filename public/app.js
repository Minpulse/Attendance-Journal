let dates = [];
let students = [];

const tags = ['П', 'Н', 'У', 'О'];
const thead = document.getElementById('journalThead');
const tbody = document.getElementById('journalTbody');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const lowAttendanceFilter = document.getElementById('lowAttendanceFilter');

// Подсчет статистики для одного студента
function countStats(student) {
    let pris = 0;
    let neuv = 0;
    let uv = 0;
    let all = 0;

    for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        const m = student.attendance[d] || '';
        if (m !== '') all++;
        if (m === 'П' || m === 'О') pris++;
        if (m === 'Н') neuv++;
        if (m === 'У') uv++;
    }

    const percent = all > 0 ? Math.floor((pris / all) * 100) : 100;
    return { pris, neuv, uv, percent };
}

// Отрисовка всей таблицы в DOM
function drawTable() {
    const isAdmin = Boolean(getPass());

    let headHtml = '<tr><th>Студент / Группа</th>';
    for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        headHtml += isAdmin
            ? '<th>' + d + ' <button class="del-date-btn" onclick="removeDate(\'' + d + '\')">×</button></th>'
            : '<th>' + d + '</th>';
    }
    headHtml += '<th>Прис.</th><th>Н (неув.)</th><th>У (ув.)</th><th>% пос.</th>';
    if (isAdmin) headHtml += '<th>Действия</th>';
    headHtml += '</tr>';
    thead.innerHTML = headHtml;

    const search = searchInput.value.trim().toLowerCase();
    const onlyBad = lowAttendanceFilter.checked;
    const filtered = students.filter(st => {
        const stats = countStats(st);
        const nameOk = st.fullName.toLowerCase().includes(search);
        const riskOk = !onlyBad || stats.percent < 80;
        return nameOk && riskOk;
    });

    const sortType = sortSelect.value;
    if (sortType === 'name_asc') {
        filtered.sort((a, b) => (a.fullName > b.fullName ? 1 : -1));
    } else if (sortType === 'absences_desc') {
        filtered.sort((a, b) => countStats(b).neuv - countStats(a).neuv);
    } else if (sortType === 'rate_asc') {
        filtered.sort((a, b) => countStats(a).percent - countStats(b).percent);
    }

    let bodyHtml = '';
    for (let i = 0; i < filtered.length; i++) {
        const st = filtered[i];
        const stats = countStats(st);

        bodyHtml += '<tr>';
        bodyHtml += '<td><strong>' + st.fullName + '</strong><br><small style="color:#64748b">' + st.group + '</small></td>';

        for (let j = 0; j < dates.length; j++) {
            const d = dates[j];
            const currentTag = st.attendance[d] || '';

            if (isAdmin) {
                bodyHtml += '<td class="tag-cell"><div class="tag-group">';
                for (let k = 0; k < tags.length; k++) {
                    const t = tags[k];
                    const activeClass = currentTag === t ? 'tag-btn--active status-' + t : '';
                    bodyHtml += '<button type="button" class="tag-btn ' + activeClass + '" onclick="setTag(\'' + st.id + '\', \'' + d + '\', \'' + t + '\')">' + t + '</button>';
                }
                if (currentTag !== '') {
                    bodyHtml += '<button type="button" class="tag-btn tag-btn--clear" onclick="setTag(\'' + st.id + '\', \'' + d + '\', \'\')">×</button>';
                }
                bodyHtml += '</div></td>';
            } else {
                const colorClass = currentTag !== '' ? 'status-' + currentTag : '';
                bodyHtml += '<td class="att-cell ' + colorClass + '">' + currentTag + '</td>';
            }
        }

        const rateClass = stats.percent < 80 ? 'rate-low' : 'rate-ok';
        bodyHtml += '<td>' + stats.pris + '</td><td>' + stats.neuv + '</td><td>' + stats.uv + '</td>';
        bodyHtml += '<td class="' + rateClass + '">' + stats.percent + '%</td>';

        if (isAdmin) {
            bodyHtml += '<td class="actions-cell">';
            bodyHtml += '<button class="btn btn--edit" onclick="editStudent(\'' + st.id + '\')">Изм.</button> ';
            bodyHtml += '<button class="btn btn--danger" onclick="removeStudent(\'' + st.id + '\')">Удал.</button>';
            bodyHtml += '</td>';
        }
        bodyHtml += '</tr>';
    }

    tbody.innerHTML = bodyHtml;
    updateCards();
}

// Обновление карточек статистики сверху
function updateCards() {
    document.getElementById('totalStudentsCount').textContent = students.length;
    document.getElementById('totalDatesCount').textContent = dates.length;
    if (students.length === 0) {
        document.getElementById('avgAttendanceRate').textContent = '0%';
        return;
    }
    let totalPercent = 0;
    for (let i = 0; i < students.length; i++) totalPercent += countStats(students[i]).percent;
    document.getElementById('avgAttendanceRate').textContent = Math.floor(totalPercent / students.length) + '%';
}

async function loadJournal() {
    try {
        const data = await apiGetJournal();
        dates = data.dates;
        students = data.students;
        drawTable();
    } catch (err) {
        alert(err.message);
    }
}

async function setTag(studentId, date, newTag) {
    const target = students.find(s => s.id === studentId);
    if (!target) return;
    if (newTag === '') delete target.attendance[date];
    else target.attendance[date] = newTag;
    drawTable();

    try {
        await apiUpdateAttendance(studentId, date, newTag);
    } catch (err) {
        alert(err.message);
        loadJournal();
    }
}

async function editStudent(id) {
    const target = students.find(s => s.id === id);
    if (!target) return;
    const newName = prompt('Введите новое ФИО студента:', target.fullName);
    if (!newName || newName.trim() === '') return;
    const newGroup = prompt('Введите группу:', target.group);
    if (!newGroup || newGroup.trim() === '') return;

    try {
        const updated = await apiUpdateStudent(id, newName.trim(), newGroup.trim());
        target.fullName = updated.fullName;
        target.group = updated.group;
        drawTable();
    } catch (err) {
        alert(err.message);
    }
}

async function removeStudent(id) {
    if (!confirm('Удалить студента из журнала?')) return;
    try {
        await apiDeleteStudent(id);
        students = students.filter(s => s.id !== id);
        drawTable();
    } catch (err) {
        alert(err.message);
    }
}

async function removeDate(date) {
    if (!confirm('Удалить дату ' + date + '?')) return;
    try {
        await apiDeleteDate(date);
        dates = dates.filter(d => d !== date);
        students.forEach(s => delete s.attendance[date]);
        drawTable();
    } catch (err) {
        alert(err.message);
    }
}

document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('studentNameInput');
    const groupInput = document.getElementById('studentGroupInput');
    try {
        const added = await apiAddStudent(nameInput.value, groupInput.value);
        students.push(added);
        nameInput.value = '';
        drawTable();
    } catch (err) {
        alert(err.message);
    }
});

document.getElementById('addDateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dateInput = document.getElementById('dateInput');
    if (!dateInput.value) return alert('Выберите дату в календаре!');
    const parts = dateInput.value.split('-');
    const fullDate = parts[2] + '.' + parts[1] + '.' + parts[0];
    try {
        const added = await apiAddDate(fullDate);
        dates.push(added.date);
        dateInput.value = '';
        drawTable();
    } catch (err) {
        alert(err.message);
    }
});

searchInput.addEventListener('input', drawTable);
sortSelect.addEventListener('change', drawTable);
lowAttendanceFilter.addEventListener('change', drawTable);

setupAuthButton(drawTable);
updateHeaderAuth(drawTable);
loadJournal();
