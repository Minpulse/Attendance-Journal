// авторизация для журналов
const authBtn = document.getElementById('authBtn');
const roleBadge = document.getElementById('roleBadge');
const adminControls = document.getElementById('adminControls');

function getPass() {
    return sessionStorage.getItem('journal_pass');
}

function updateHeaderAuth(onUpdateCallback) {
    if (getPass()) {
        roleBadge.textContent = 'Режим преподавателя';
        roleBadge.className = 'badge badge--admin';
        authBtn.textContent = 'Выйти';
        if (adminControls) adminControls.classList.remove('hidden');
    } else {
        roleBadge.textContent = 'Режим просмотра';
        roleBadge.className = 'badge badge--readonly';
        authBtn.textContent = 'Войти как преподаватель';
        if (adminControls) adminControls.classList.add('hidden');
    }
    if (onUpdateCallback) onUpdateCallback();
}

function setupAuthButton(onUpdateCallback) {
    authBtn.addEventListener('click', async () => {
        if (getPass()) {
            sessionStorage.removeItem('journal_pass');
            updateHeaderAuth(onUpdateCallback);
            return;
        }

        const pass = prompt('Введите пароль преподавателя:');
        if (!pass) return;

        const isOk = await apiCheckAuth(pass);
        if (isOk) {
            sessionStorage.setItem('journal_pass', pass);
            updateHeaderAuth(onUpdateCallback);
        } else {
            alert('Неверный пароль!');
        }
    });
}
