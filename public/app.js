let dates = [];
let students = [];

const tags = ["П", "Н", "У", "О"];

// Элементы DOM
const thead = document.getElementById("journalThead");
const tbody = document.getElementById("journalTbody");
const authBtn = document.getElementById("authBtn");
const roleBadge = document.getElementById("roleBadge");
const adminControls = document.getElementById("adminControls");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const lowAttendanceFilter = document.getElementById("lowAttendanceFilter");

// Получение пароля из sessionStorage
function getPass() {
    return sessionStorage.getItem("journal_pass");
}

// Обновление интерфейса при входе или выходе
function checkAuthUI() {
    if (getPass()) {
        roleBadge.textContent = "Режим преподавателя";
        roleBadge.className = "badge badge--admin";
        authBtn.textContent = "Выйти";
        adminControls.classList.remove("hidden");
    } else {
        roleBadge.textContent = "Режим просмотра";
        roleBadge.className = "badge badge--readonly";
        authBtn.textContent = "Войти как преподаватель";
        adminControls.classList.add("hidden");
    }
    drawTable();
}

// Подсчет статистики для одного студента
function countStats(student) {
    let pris = 0;
    let neuv = 0;
    let uv = 0;
    let all = 0;

    for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        const m = student.attendance[d] || "";

        if (m !== "") all++;
        if (m === "П" || m === "О") pris++;
        if (m === "Н") neuv++;
        if (m === "У") uv++;
    }

    let percent = 100;
    if (all > 0) {
        percent = Math.floor((pris / all) * 100);
    }

    return { pris, neuv, uv, percent };
}

// Отрисовка всей таблицы в DOM
function drawTable() {
    const isAdmin = Boolean(getPass());

    // 1. Шапка таблицы
    let headHtml = "<tr><th>Студент / Группа</th>";

    for (let i = 0; i < dates.length; i++) {
        const d = dates[i];
        if (isAdmin) {
            headHtml +=
                "<th>" +
                d +
                ' <button class="del-date-btn" onclick="removeDate(\'' +
                d +
                "')\">×</button></th>";
        } else {
            headHtml += "<th>" + d + "</th>";
        }
    }

    headHtml +=
        "<th>Прис.</th><th>Н (неув.)</th><th>У (ув.)</th><th>% пос.</th>";
    if (isAdmin) {
        headHtml += "<th>Действия</th>";
    }
    headHtml += "</tr>";
    thead.innerHTML = headHtml;

    // 2. Поиск и фильтрация
    const search = searchInput.value.trim().toLowerCase();
    const onlyBad = lowAttendanceFilter.checked;
    let filtered = [];

    for (let i = 0; i < students.length; i++) {
        const st = students[i];
        const stats = countStats(st);
        const nameOk = st.fullName.toLowerCase().includes(search);
        const riskOk = !onlyBad || stats.percent < 80;

        if (nameOk && riskOk) {
            filtered.push(st);
        }
    }

    // 3. Сортировка
    const sortType = sortSelect.value;
    if (sortType === "name_asc") {
        filtered.sort((a, b) => (a.fullName > b.fullName ? 1 : -1));
    } else if (sortType === "absences_desc") {
        filtered.sort((a, b) => countStats(b).neuv - countStats(a).neuv);
    } else if (sortType === "rate_asc") {
        filtered.sort((a, b) => countStats(a).percent - countStats(b).percent);
    }

    // 4. Строки студентов с кнопками тегов
    let bodyHtml = "";

    for (let i = 0; i < filtered.length; i++) {
        const st = filtered[i];
        const stats = countStats(st);

        const mushroomIcon = st.fullName
            .toLowerCase()
            .includes("зарыпов дмитрий")
            ? " 🍄"
            : "";
        bodyHtml +=
            "<td><strong>" +
            st.fullName +
            mushroomIcon +
            '</strong><br><small style="color:#64748b">' +
            st.group +
            "</small></td>";

        for (let j = 0; j < dates.length; j++) {
            const d = dates[j];
            const currentTag = st.attendance[d] || "";

            if (isAdmin) {
                bodyHtml += '<td class="tag-cell"><div class="tag-group">';
                for (let k = 0; k < tags.length; k++) {
                    const t = tags[k];
                    const activeClass =
                        currentTag === t ? "tag-btn--active status-" + t : "";
                    bodyHtml +=
                        '<button type="button" class="tag-btn ' +
                        activeClass +
                        '" onclick="setTag(\'' +
                        st.id +
                        "', '" +
                        d +
                        "', '" +
                        t +
                        "')\">" +
                        t +
                        "</button>";
                }
                if (currentTag !== "") {
                    bodyHtml +=
                        '<button type="button" class="tag-btn tag-btn--clear" title="Очистить" onclick="setTag(\'' +
                        st.id +
                        "', '" +
                        d +
                        "', '')\">×</button>";
                }
                bodyHtml += "</div></td>";
            } else {
                const colorClass =
                    currentTag !== "" ? "status-" + currentTag : "";
                bodyHtml +=
                    '<td class="att-cell ' +
                    colorClass +
                    '">' +
                    currentTag +
                    "</td>";
            }
        }

        const rateClass = stats.percent < 80 ? "rate-low" : "rate-ok";
        bodyHtml += "<td>" + stats.pris + "</td>";
        bodyHtml += "<td>" + stats.neuv + "</td>";
        bodyHtml += "<td>" + stats.uv + "</td>";
        bodyHtml += '<td class="' + rateClass + '">' + stats.percent + "%</td>";

        if (isAdmin) {
            bodyHtml += '<td class="actions-cell">';
            bodyHtml +=
                '<button class="btn btn--edit" onclick="editStudent(\'' +
                st.id +
                "')\">Изм.</button> ";
            bodyHtml +=
                '<button class="btn btn--danger" onclick="removeStudent(\'' +
                st.id +
                "')\">Удал.</button>";
            bodyHtml += "</td>";
        }
        bodyHtml += "</tr>";
    }

    tbody.innerHTML = bodyHtml;
    updateCards();
}
// Обновление карточек статистики сверху
function updateCards() {
    document.getElementById("totalStudentsCount").textContent = students.length;
    document.getElementById("totalDatesCount").textContent = dates.length;

    if (students.length === 0) {
        document.getElementById("avgAttendanceRate").textContent = "0%";
        return;
    }

    let totalPercent = 0;
    for (let i = 0; i < students.length; i++) {
        totalPercent += countStats(students[i]).percent;
    }
    const average = Math.floor(totalPercent / students.length);
    document.getElementById("avgAttendanceRate").textContent = average + "%";
}

// Поиск, сортировка и фильтр
searchInput.addEventListener("input", drawTable);
sortSelect.addEventListener("change", drawTable);
lowAttendanceFilter.addEventListener("change", drawTable);

// Запуск при загрузке страницы
checkAuthUI();
loadJournal();
