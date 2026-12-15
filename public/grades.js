let dates = [];
let students = [];

const gradeMarks = ['5', '4', '3', '2'];
const thead = document.getElementById('gradesThead');
const tbody = document.getElementById('gradesTbody');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const lowGradeFilter = document.getElementById('lowGradeFilter');

function countGradeStats(student) {
    let sum = 0;
    let count = 0;
    const gradesObj = student.grades || {};

    for (let i = 0; i < dates.length; i++) {
        const g = gradesObj[dates[i]];
        if (g && g !== '') {
            sum += Number(g);
            count++;
        }
    }

    const avg = count > 0 ? Number((sum / count).toFixed(2)) : 0;
    return { count: count, avg: avg, avgText: count > 0 ? avg.toFixed(2) : '—' };
}

function drawGradesTable() {
    const isAdmin = Boolean(getPass());

    let headHtml = '<tr><th>Студент / Группа</th>';
    for (let i = 0; i < dates.length; i++) headHtml += '<th>' + dates[i] + '</th>';
    headHtml += '<th>Оценок</th><th>Средний балл</th></tr>';
    thead.innerHTML = headHtml;

    const search = searchInput.value.trim().toLowerCase();
    const onlyLow = lowGradeFilter.checked;
    const filtered = students.filter(st => {
        const stats = countGradeStats(st);
        const textOk = st.fullName.toLowerCase().includes(search) || st.group.toLowerCase().includes(search);
        const gradeOk = !onlyLow || (stats.count > 0 && stats.avg < 3.5);
        return textOk && gradeOk;
    });

    const sortType = sortSelect.value;
    if (sortType === 'name_asc') {
        filtered.sort((a, b) => (a.fullName > b.fullName ? 1 : -1));
    } else if (sortType === 'avg_desc') {
        filtered.sort((a, b) => countGradeStats(b).avg - countGradeStats(a).avg);
    } else if (sortType === 'avg_asc') {
        filtered.sort((a, b) => countGradeStats(a).avg - countGradeStats(b).avg);
    }

    let bodyHtml = '';
    for (let i = 0; i < filtered.length; i++) {
        const st = filtered[i];
        const stats = countGradeStats(st);
        const gradesObj = st.grades || {};

        bodyHtml += '<tr>';
        bodyHtml += '<td><strong>' + st.fullName + '</strong><br><small style="color:#64748b">' + st.group + '</small></td>';

        for (let j = 0; j < dates.length; j++) {
            const d = dates[j];
            const currentGrade = gradesObj[d] || '';

            if (isAdmin) {
                bodyHtml += '<td class="tag-cell"><div class="tag-group">';
                for (let k = 0; k < gradeMarks.length; k++) {
                    const g = gradeMarks[k];
                    const activeClass = currentGrade === g ? 'tag-btn--active grade-' + g : '';
                    bodyHtml += '<button type="button" class="tag-btn ' + activeClass + '" onclick="setGrade(\'' + st.id + '\', \'' + d + '\', \'' + g + '\')">' + g + '</button>';
                }
                if (currentGrade !== '') {
                    bodyHtml += '<button type="button" class="tag-btn tag-btn--clear" onclick="setGrade(\'' + st.id + '\', \'' + d + '\', \'\')">×</button>';
                }
                bodyHtml += '</div></td>';
            } else {
                const colorClass = currentGrade !== '' ? 'grade-' + currentGrade : '';
                bodyHtml += '<td class="att-cell ' + colorClass + '">' + currentGrade + '</td>';
            }
        }

        const avgClass = (stats.count > 0 && stats.avg < 3.5) ? 'rate-low' : 'rate-ok';
        bodyHtml += '<td>' + stats.count + '</td>';
        bodyHtml += '<td class="' + avgClass + '">' + stats.avgText + '</td>';
        bodyHtml += '</tr>';
    }

    tbody.innerHTML = bodyHtml;
    updateGradesCards();
}

function updateGradesCards() {
    document.getElementById('totalStudentsCount').textContent = students.length;
    document.getElementById('totalDatesCount').textContent = dates.length;

    let totalSum = 0;
    let ratedStudents = 0;
    for (let i = 0; i < students.length; i++) {
        const stats = countGradeStats(students[i]);
        if (stats.count > 0) {
            totalSum += stats.avg;
            ratedStudents++;
        }
    }
    document.getElementById('avgGroupGrade').textContent = ratedStudents === 0 ? '0.0' : (totalSum / ratedStudents).toFixed(2);
}

async function loadGradesData() {
    try {
        const data = await apiGetJournal();
        dates = data.dates;
        students = data.students;
        drawGradesTable();
    } catch (err) {
        alert(err.message);
    }
}

async function setGrade(studentId, date, newGrade) {
    const target = students.find(s => s.id === studentId);
    if (!target) return;
    if (!target.grades) target.grades = {};
    if (newGrade === '') delete target.grades[date];
    else target.grades[date] = newGrade;
    drawGradesTable();

    try {
        await apiUpdateGrade(studentId, date, newGrade);
    } catch (err) {
        alert(err.message);
        loadGradesData();
    }
}

searchInput.addEventListener('input', drawGradesTable);
sortSelect.addEventListener('change', drawGradesTable);
lowGradeFilter.addEventListener('change', drawGradesTable);

setupAuthButton(drawGradesTable);
updateHeaderAuth(drawGradesTable);
loadGradesData();
