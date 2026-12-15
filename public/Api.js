// // GET /api/journal — загрузка журнала с сервера
// async function loadJournal() {
//     try {
//         const res = await fetch("/api/journal");
//         const data = await res.json();
//         dates = data.dates;
//         students = data.students;
//         drawTable();
//     } catch (err) {
//         alert("Ошибка загрузки данных с сервера");
//     }
// }

// // PATCH /api/attendance — выставление тега по нажатию на кнопку
// async function setTag(studentId, date, newTag) {
//     let targetStudent = null;
//     for (let i = 0; i < students.length; i++) {
//         if (students[i].id === studentId) {
//             targetStudent = students[i];
//         }
//     }
//     if (!targetStudent) return;

//     if (newTag === "") {
//         delete targetStudent.attendance[date];
//     } else {
//         targetStudent.attendance[date] = newTag;
//     }
//     drawTable();

//     const res = await fetch("/api/attendance", {
//         method: "PATCH",
//         headers: {
//             "Content-Type": "application/json",
//             "x-auth-password": getPass(),
//         },
//         body: JSON.stringify({
//             studentId: studentId,
//             date: date,
//             status: newTag,
//         }),
//     });

//     if (!res.ok) {
//         alert("Ошибка сохранения на сервере");
//         loadJournal();
//     }
// }

// // PUT /api/students/:id — редактирование ФИО и группы студента
// async function editStudent(id) {
//     let target = null;
//     for (let i = 0; i < students.length; i++) {
//         if (students[i].id === id) {
//             target = students[i];
//         }
//     }
//     if (!target) return;

//     const newName = prompt("Введите новое ФИО студента:", target.fullName);
//     if (!newName || newName.trim() === "") return;

//     const newGroup = prompt("Введите группу:", target.group);
//     if (!newGroup || newGroup.trim() === "") return;

//     const res = await fetch("/api/students/" + id, {
//         method: "PUT",
//         headers: {
//             "Content-Type": "application/json",
//             "x-auth-password": getPass(),
//         },
//         body: JSON.stringify({
//             fullName: newName.trim(),
//             group: newGroup.trim(),
//         }),
//     });

//     if (res.ok) {
//         target.fullName = newName.trim();
//         target.group = newGroup.trim();
//         drawTable();
//     } else {
//         alert("Ошибка при обновлении данных студента");
//     }
// }

// // DELETE /api/students/:id — удаление студента
// async function removeStudent(id) {
//     if (!confirm("Удалить студента из журнала?")) return;

//     const res = await fetch("/api/students/" + id, {
//         method: "DELETE",
//         headers: { "x-auth-password": getPass() },
//     });

//     if (res.ok) {
//         students = students.filter((s) => s.id !== id);
//         drawTable();
//     }
// }

// // DELETE /api/dates/:date — удаление даты
// async function removeDate(date) {
//     if (!confirm("Удалить дату " + date + "?")) return;

//     const res = await fetch("/api/dates/" + date, {
//         method: "DELETE",
//         headers: { "x-auth-password": getPass() },
//     });

//     if (res.ok) {
//         dates = dates.filter((d) => d !== date);
//         for (let i = 0; i < students.length; i++) {
//             delete students[i].attendance[date];
//         }
//         drawTable();
//     }
// }

// // POST /api/auth — вход и выход преподавателя
// authBtn.addEventListener("click", async () => {
//     if (getPass()) {
//         sessionStorage.removeItem("journal_pass");
//         checkAuthUI();
//         return;
//     }

//     const pass = prompt("Введите пароль преподавателя:");
//     if (!pass) return;

//     const res = await fetch("/api/auth", {
//         method: "POST",
//         headers: { "x-auth-password": pass },
//     });

//     if (res.ok) {
//         sessionStorage.setItem("journal_pass", pass);
//         checkAuthUI();
//     } else {
//         alert("Неверный пароль!");
//     }
// });

// // POST /api/students — добавление нового студента
// document
//     .getElementById("addStudentForm")
//     .addEventListener("submit", async (e) => {
//         e.preventDefault();
//         const nameInput = document.getElementById("studentNameInput");
//         const groupInput = document.getElementById("studentGroupInput");

//         const res = await fetch("/api/students", {
//             method: "POST",
//             headers: {
//                 "Content-Type": "application/json",
//                 "x-auth-password": getPass(),
//             },
//             body: JSON.stringify({
//                 fullName: nameInput.value,
//                 group: groupInput.value,
//             }),
//         });

//         if (res.ok) {
//             const added = await res.json();
//             students.push(added);
//             nameInput.value = "";
//             drawTable();
//         } else {
//             alert("Ошибка при добавлении студента");
//         }
//     });

// // POST /api/dates — добавление новой даты
// document.getElementById("addDateForm").addEventListener("submit", async (e) => {
//     e.preventDefault();
//     const dateInput = document.getElementById("dateInput");

//     if (!dateInput.value) {
//         alert("Выберите дату в календаре!");
//         return;
//     }

//     const parts = dateInput.value.split("-");
//     const fullDate = parts[2] + "." + parts[1] + "." + parts[0];

//     const res = await fetch("/api/dates", {
//         method: "POST",
//         headers: {
//             "Content-Type": "application/json",
//             "x-auth-password": getPass(),
//         },
//         body: JSON.stringify({ date: fullDate }),
//     });

//     if (res.ok) {
//         const added = await res.json();
//         dates.push(added.date);
//         dateInput.value = "";
//         drawTable();
//     } else {
//         alert("Ошибка: такая дата уже есть");
//     }
// });
