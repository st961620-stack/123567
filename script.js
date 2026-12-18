// =============================================
// ЛАБОРАТОРНАЯ РАБОТА №5
// Чтение данных из Firestore и вывод списка игр
// =============================================

// Ждем загрузки страницы
document.addEventListener('DOMContentLoaded', function () {

    console.log('✅ Страница загружена');

    // Ждем, пока Firebase инициализируется
    // (в index.html мы установили window.firebaseReady = true)
    waitForFirebase();

});

// Функция ожидания Firebase
function waitForFirebase() {
    if (window.firebaseReady && window.db) {
        console.log('✅ Firebase готов, начинаем загрузку игр');
        loadGames();
    } else {
        // Проверяем каждые 100 мс
        setTimeout(waitForFirebase, 100);
    }
}

// =============================================
// ЗАГРУЗКА ИГР ИЗ FIRESTORE
// =============================================

async function loadGames() {
    try {
        // 1. Импортируем нужные функции
        const { collection, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

        // 2. Получаем ссылку на коллекцию "games"
        const gamesCollection = collection(window.db, 'Games');
        console.log('📚 Запрашиваем игры из коллекции "games"...');

        // 3. Получаем все документы из коллекции
        const querySnapshot = await getDocs(gamesCollection);
        console.log('📦 Получено документов:', querySnapshot.size);

        // 4. Преобразуем документы в массив объектов
        const games = [];
        querySnapshot.forEach(function (doc) {
            // doc.id — ID документа
            // doc.data() — данные документа
            games.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log(' Игры:', games);

        // 5. Отрисовываем игры на странице
        renderGames(games);

    } catch (error) {
        console.error('❌ Ошибка при загрузке игр:', error);
        showError();
    }
}

// ==========================================
// ОТРИСОВКА КАРТОЧЕК ИГР (с кнопками управления)
// ==========================================
function renderGames(games) {
    // 1. Находим контейнер для карточек
    const container = document.getElementById('games-container');

    // 2. Очищаем контейнер от старого содержимого
    container.innerHTML = '';

    // 3. Если игр нет — показываем сообщение
    if (games.length === 0) {
        container.innerHTML = '<p>Пока нет игр в базе данных</p>';
        return;
    }

    // 4. Для каждой игры создаём карточку
    games.forEach(function (game) {
        // Создаём HTML-элемент карточки
        const card = document.createElement('div');
        card.className = 'game-card';
        card.setAttribute('data-id', game.id); // сохраняем ID для удаления/редактирования

        // Заполняем карточку данными из Firestore
        card.innerHTML = `
            <img src="${game.imageUrl || 'https://placeholder.com'}"
                 alt="${game.title}"
                 class="game-image">
            <h3 class="game-title">${game.title}</h3>
            <p class="game-short">Жанр: ${game.genre}</p>
            <p class="game-rating"> Рейтинг: ${game.rating}/10</p>
            <p class="game-date"> Дата выхода: ${game.releaseDate || 'Не указана'}</p>
            <button class="buy-btn" data-id="${game.id}" data-title="${game.title}"> В корзину</button>
            <div class="card-actions">
            <button class="edit-btn" data-id="${game.id}" style="display: none;">Изменить</button>
            <button class="delete-btn" data-id="${game.id}" style="display: none;">Удалить</button>
            </div>
        `;

        // Добавляем карточку в контейнер
        container.appendChild(card);
    });

    // 5. Навешиваем обработчики на кнопки
    attachCardHandlers();

    console.log('✅ Отрисовано карточек:', games.length);
}

// =============================================
// СООБЩЕНИЕ ОБ ОШИБКЕ
// =============================================

function showError() {
    const container = document.getElementById('games-container');
    container.innerHTML = `
        <p style="color: red;">
            ❌ Ошибка загрузки игр. Проверь консоль (F12).
        </p>
    `;
}

// ==========================================
// ЛАБОРАТОРНАЯ №7: Удаление и редактирование
// ==========================================

// ==========================================
// ФУНКЦИЯ УДАЛЕНИЯ
// ==========================================
async function deleteGame(id) {
    console.log('🗑️ Удаляем игру с ID:', id);

    // Спрашиваем подтверждение
    const confirmed = confirm('Вы уверены, что хотите удалить эту игру?');
    if (!confirmed) {
        console.log('❌ Удаление отменено');
        return;
    }

    try {
        const { doc, deleteDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        // Удаляем документ по ID
        await deleteDoc(doc(window.db, 'Games', id));

        console.log('✅ Игра удалена!');
        alert('✅ Игра успешно удалена!');

        // САМОСТОЯТЕЛЬНАЯ РАБОТА: плавно удаляем карточку из DOM без перезагрузки
        const cardToRemove = document.querySelector(`.game-card[data-id="${id}"]`);
        if (cardToRemove) {
            cardToRemove.style.transition = 'opacity 0.3s, transform 0.3s';
            cardToRemove.style.opacity = '0';
            cardToRemove.style.transform = 'scale(0.8)';

            setTimeout(function () {
                cardToRemove.remove();
                console.log('🗑️ Карточка удалена из DOM');
            }, 300);
        }

    } catch (error) {
        console.error('❌ Ошибка удаления:', error);
        alert('❌ Ошибка при удалении: ' + error.message);
    }
}

// ==========================================
// ФУНКЦИЯ ОТКРЫТИЯ МОДАЛЬНОГО ОКНА
// ==========================================
async function openEditModal(id) {
    console.log('✏️ Открываем редактирование для ID:', id);

    try {
        const { doc, getDoc } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        // Получаем текущие данные документа
        const docSnap = await getDoc(doc(window.db, 'Games', id));

        if (!docSnap.exists()) {
            alert('❌ Игра не найдена');
            return;
        }

        const game = docSnap.data();
        console.log('📦 Текущие данные:', game);

        // Заполняем форму текущими данными
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-title').value = game.title || '';
        document.getElementById('edit-genre').value = game.genre || '';
        document.getElementById('edit-rating').value = game.rating || 0;
        document.getElementById('edit-imageUrl').value = game.imageUrl || '';

        // Показываем модальное окно
        document.getElementById('edit-modal').classList.add('active');

    } catch (error) {
        console.error('❌ Ошибка:', error);
        alert('❌ Ошибка загрузки данных: ' + error.message);
    }
}

// ==========================================
// НАВЕШИВАЕМ ОБРАБОТЧИКИ НА КНОПКИ КАРТОЧЕК
// ==========================================
function attachCardHandlers() {
    // Кнопки «Удалить»
    const deleteButtons = document.querySelectorAll('.delete-btn');
    deleteButtons.forEach(function (button) {
        button.addEventListener('click', function (event) {
            event.stopPropagation();
            const gameId = button.getAttribute('data-id');
            deleteGame(gameId);
        });
    });

    // Кнопки «Изменить»
    const editButtons = document.querySelectorAll('.edit-btn');
    editButtons.forEach(function (button) {
        button.addEventListener('click', function (event) {
            event.stopPropagation();
            const gameId = button.getAttribute('data-id');
            openEditModal(gameId);
        });
    });

    const currentUser = window.auth ? window.auth.currentUser : null;
    const isAdmin = Boolean(currentUser && currentUser.email === ADMIN_EMAIL);
    updateAdminUI(isAdmin);

}

// ==========================================
// ОБРАБОТКА ФОРМЫ РЕДАКТИРОВАНИЯ
// ==========================================
document.addEventListener('DOMContentLoaded', function () {
    const editForm = document.getElementById('edit-form');
    const modal = document.getElementById('edit-modal');
    const cancelBtn = document.getElementById('cancel-edit');

    // Отправка формы редактирования
    if (editForm) {
        editForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            // Собираем данные из формы
            const id = document.getElementById('edit-id').value;
            const title = document.getElementById('edit-title').value.trim();
            const genre = document.getElementById('edit-genre').value.trim();
            const rating = parseFloat(document.getElementById('edit-rating').value);
            const imageUrl = document.getElementById('edit-imageUrl').value.trim();

            // Проверка
            if (!title || !genre || isNaN(rating)) {
                alert('❌ Заполните все обязательные поля!');
                return;
            }

            try {
                const { doc, updateDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );

                // Обновляем документ
                await updateDoc(doc(window.db, 'Games', id), {
                    title: title,
                    genre: genre,
                    rating: rating,
                    imageUrl: imageUrl
                });

                console.log('✅ Игра обновлена!');
                alert('✅ Игра успешно обновлена!');

                // Закрываем модальное окно
                modal.classList.remove('active');
                editForm.reset();

                // Обновляем список
                loadGames();

            } catch (error) {
                console.error('❌ Ошибка обновления:', error);
                alert('❌ Ошибка при обновлении: ' + error.message);
            }
        });
    }

    // Кнопка «Отмена»
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
            modal.classList.remove('active');
            editForm.reset();
        });
    }

    // Клик по фону — закрыть модальное окно
    if (modal) {
        modal.addEventListener('click', function (event) {
            if (event.target === modal) {
                modal.classList.remove('active');
                editForm.reset();
            }
        });
    }

    // Esc — закрыть модальное окно
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && modal.classList.contains('active')) {
            modal.classList.remove('active');
            editForm.reset();
        }
    });
});
// ==========================================
// ЛАБОРАТОРНАЯ №8: Аутентификация (модальное окно)
// ==========================================

document.addEventListener('DOMContentLoaded', function () {

    // ЭЛЕМЕНТЫ
    const loginBtn = document.getElementById('login-btn');
    const authModal = document.getElementById('auth-modal');
    const modalClose = document.getElementById('modal-close');
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = document.querySelectorAll('.auth-form');

    // ОТКРЫТИЕ МОДАЛЬНОГО ОКНА
    if (loginBtn) {
        loginBtn.addEventListener('click', function () {
            authModal.classList.add('active');
            console.log('🔐 Открыто модальное окно аутентификации');
        });
    }

    // ЗАКРЫТИЕ МОДАЛЬНОГО ОКНА
    if (modalClose) {
        modalClose.addEventListener('click', function () {
            authModal.classList.remove('active');
        });
    }

    if (authModal) {
        authModal.addEventListener('click', function (event) {
            if (event.target === authModal) {
                authModal.classList.remove('active');
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && authModal && authModal.classList.contains('active')) {
            authModal.classList.remove('active');
        }
    });

    // ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const tabName = tab.getAttribute('data-tab');
            forms.forEach(form => form.classList.remove('active'));
            document.getElementById(`${tabName}-form`).classList.add('active');
        });
    });

    // РЕГИСТРАЦИЯ
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;

            try {
                const { createUserWithEmailAndPassword, updateProfile } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                const userCredential = await createUserWithEmailAndPassword(
                    window.auth, email, password
                );

                await updateProfile(userCredential.user, {
                    displayName: name
                });

                console.log('✅ Регистрация успешна:', userCredential.user.email);
                alert('🎉 Вы успешно зарегистрированы!');

                registerForm.reset();
                authModal.classList.remove('active');

            } catch (error) {
                console.error('❌ Ошибка регистрации:', error);
                alert(getAuthErrorMessage(error.code));
            }
        });
    }

    // ВХОД
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;

            try {
                const { signInWithEmailAndPassword } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                const userCredential = await signInWithEmailAndPassword(
                    window.auth, email, password
                );

                console.log('✅ Вход выполнен:', userCredential.user.email);
                alert('👋 Вы успешно вошли!');

                loginForm.reset();
                authModal.classList.remove('active');

            } catch (error) {
                console.error('❌ Ошибка входа:', error);
                alert(getAuthErrorMessage(error.code));
            }
        });
    }

    // ВЫХОД
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function () {
            try {
                const { signOut } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );

                await signOut(window.auth);

                console.log('👋 Выход выполнен');
                alert('Вы вышли из аккаунта');

            } catch (error) {
                console.error('❌ Ошибка выхода:', error);
            }
        });
    }

    // ОТСЛЕЖИВАНИЕ СОСТОЯНИЯ
    initFirebaseAuthModal();
});

// ОЖИДАНИЕ FIREBASE AUTH
function initFirebaseAuthModal() {
    if (typeof window.auth === 'undefined') {
        setTimeout(initFirebaseAuthModal, 100);
        return;
    }
    trackAuthStateForModal();
}

const ADMIN_EMAIL = 'chalov9@gmail.com';

function updateAdminUI(isAdmin) {
    window.isCurrentUserAdmin = isAdmin;

    // 1. Кнопки "Изменить" и "Удалить" на карточках
    document.querySelectorAll('.edit-btn, .delete-btn').forEach(function (btn) {
        btn.style.display = isAdmin ? 'inline-block' : 'none';
    });

    // 2. Пункт меню "Админ-панель" в шапке
    const adminNavLink = document.querySelector('a[href="admin.html"]');
    if (adminNavLink && adminNavLink.parentElement) {
        adminNavLink.parentElement.style.display = isAdmin ? 'block' : 'none';
    }
}

// ОТСЛЕЖИВАНИЕ ВХОДА/ВЫХОДА
async function trackAuthStateForModal() {
    const { onAuthStateChanged } = await import(
        'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
    );

    onAuthStateChanged(window.auth, function (user) {
        const loginBtn = document.getElementById('login-btn');
        const userMenu = document.getElementById('user-menu');
        const userDisplayName = document.getElementById('user-display-name');

        if (user) {
            // Пользователь вошёл
            console.log('👤 Пользователь авторизован:', user.email);

            if (loginBtn) loginBtn.style.display = 'none';
            if (userMenu) userMenu.style.display = 'flex';
            if (userDisplayName) {
                userDisplayName.textContent = user.displayName || user.email;
            }

            // Показываем кнопки и вкладку только если email совпадает с админским
            const isAdmin = (user.email === ADMIN_EMAIL);
            updateAdminUI(isAdmin);

        } else {
            // Пользователь вышел
            console.log('👤 Пользователь не авторизован');

            if (loginBtn) loginBtn.style.display = 'block';
            if (userMenu) userMenu.style.display = 'none';

            // Для гостей кнопки и вкладку скрываем
            updateAdminUI(false);
        }
    });
}



// ОБРАБОТКА ОШИБОК
function getAuthErrorMessage(code) {
    switch (code) {
        case 'auth/email-already-in-use':
            return '❌ Этот email уже используется';
        case 'auth/invalid-email':
            return '❌ Неверный формат email';
        case 'auth/weak-password':
            return '❌ Пароль слишком простой (мин. 6 символов)';
        case 'auth/user-not-found':
            return '❌ Пользователь не найден';
        case 'auth/wrong-password':
            return '❌ Неверный пароль';
        case 'auth/invalid-credential':
            return '❌ Неверный email или пароль';
        default:
            return '❌ Ошибка: ' + code;
    }
}
// ==========================================
// ЛАБОРАТОРНАЯ №9: Лидерборд
// ==========================================

// ЗАГРУЗКА ТОП-10 РЕКОРДОВ
async function loadLeaderboard(gameFilter = '') {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';

    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        // Строим запрос
        let q;
        if (gameFilter) {
            // С фильтром по игре
            q = query(
                collection(window.db, 'scores'),
                where('gameTitle', '==', gameFilter),
                orderBy('score', 'desc'),
                limit(10)
            );
        } else {
            // Без фильтра
            q = query(
                collection(window.db, 'scores'),
                orderBy('score', 'desc'),
                limit(10)
            );
        }

        const querySnapshot = await getDocs(q);

        const scores = [];
        querySnapshot.forEach(function (doc) {
            scores.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log('🏆 Загружено рекордов:', scores.length);

        renderLeaderboard(scores);

    } catch (error) {
        console.error('❌ Ошибка загрузки лидерборда:', error);

        // Если нужен индекс — показываем ссылку
        if (error.message && error.message.includes('index')) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; color: #e74c3c;">
                        ⚠️ Требуется создать индекс в Firebase!<br>
                        Проверь консоль (F12) и перейди по ссылке.
                    </td>
                </tr>
            `;
        } else {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; color: #e74c3c;">
                        ❌ Ошибка загрузки: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
}

// ОТРИСОВКА ТАБЛИЦЫ
function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');

    if (scores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Пока нет рекордов</td></tr>';
        return;
    }

    tbody.innerHTML = '';

    const medals = ['🥇', '🥈', '🥉'];

    scores.forEach(function (item, index) {
        const row = document.createElement('tr');

        const place = index < 3 ? medals[index] : (index + 1);

        row.innerHTML = `
            <td>${place}</td>
            <td>${item.playerName}</td>
            <td><strong>${item.score.toLocaleString()}</strong></td>
            <td>${item.gameTitle}</td>
        `;

        tbody.appendChild(row);
    });
}

// ДОБАВЛЕНИЕ НОВОГО РЕКОРДА
document.addEventListener('DOMContentLoaded', function () {
    const scoreForm = document.getElementById('score-form');

    if (scoreForm) {
        scoreForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const playerName = document.getElementById('player-name').value.trim();
            const score = parseInt(document.getElementById('player-score').value);
            const gameTitle = document.getElementById('game-title').value;

            if (!playerName || isNaN(score) || !gameTitle) {
                alert('❌ Заполните все поля!');
                return;
            }

            try {
                const { collection, addDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );

                await addDoc(collection(window.db, 'scores'), {
                    playerName: playerName,
                    score: score,
                    gameTitle: gameTitle
                });

                console.log('✅ Рекорд добавлен!');
                alert('🎉 Рекорд успешно добавлен!');

                scoreForm.reset();

                // Перезагружаем с текущим фильтром
                const filter = document.getElementById('leaderboard-game-filter').value;
                loadLeaderboard(filter);

            } catch (error) {
                console.error('❌ Ошибка:', error);
                alert('❌ Ошибка: ' + error.message);
            }
        });
    }

    // Фильтр по игре
    const gameFilter = document.getElementById('leaderboard-game-filter');
    if (gameFilter) {
        gameFilter.addEventListener('change', function () {
            loadLeaderboard(gameFilter.value);
        });
    }

    // Загружаем лидерборд при старте
    function initLeaderboard() {
        if (typeof window.db === 'undefined') {
            setTimeout(initLeaderboard, 100);
            return;
        }
        loadLeaderboard();
    }
    initLeaderboard();
});
// =============================================
// ЛАБОРАТОРНАЯ №11: Поиск и фильтрация
// =============================================

let allGames = [];

async function loadAllGames() {
    showSkeletons(6);
    try {
        const { collection, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );
        
        const querySnapshot = await getDocs(collection(window.db, 'Games'));
        
        allGames = [];
        querySnapshot.forEach(function(doc) {
            allGames.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        console.log('✅ Загружено игр:', allGames.length);
        applyFilters();
        
    } catch (error) {
        console.error('❌ Ошибка загрузки:', error);
    }
}

function applyFilters() {
    const searchText = document.getElementById('search-input')?.value.toLowerCase().trim() || '';
    const genreFilter = document.getElementById('genre-filter')?.value || '';
    const ratingFilter = parseFloat(document.getElementById('rating-filter')?.value) || 0;
    const sortFilter = document.getElementById('sort-filter')?.value || 'default';
    
    let filtered = [...allGames];
    
    // Поиск по названию
    if (searchText) {
        filtered = filtered.filter(g => g.title.toLowerCase().includes(searchText));
    }
    
    // Фильтр по жанру
    if (genreFilter) {
        filtered = filtered.filter(g => g.genre === genreFilter);
    }
    
    // Фильтр по рейтингу
    if (ratingFilter > 0) {
        filtered = filtered.filter(g => parseFloat(g.rating) >= ratingFilter);
    }
    
    // Сортировка
    switch (sortFilter) {
        case 'rating-desc':
            filtered.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating));
            break;
        case 'rating-asc':
            filtered.sort((a, b) => parseFloat(a.rating) - parseFloat(b.rating));
            break;
        case 'title-asc':
            filtered.sort((a, b) => a.title.localeCompare(b.title));
            break;
        case 'title-desc':
            filtered.sort((a, b) => b.title.localeCompare(a.title));
            break;
    }
    
    document.getElementById('results-count').textContent = `Найдено: ${filtered.length}`;
    renderGames(filtered);
    
    console.log('🔍 Фильтры применены. Найдено:', filtered.length);
}

document.addEventListener('DOMContentLoaded', function() {
    // Обработчики фильтров
    document.getElementById('search-input')?.addEventListener('input', applyFilters);
    document.getElementById('genre-filter')?.addEventListener('change', applyFilters);
    document.getElementById('rating-filter')?.addEventListener('input', applyFilters);
    document.getElementById('sort-filter')?.addEventListener('change', applyFilters);
    
    // Сброс
    document.getElementById('reset-filters')?.addEventListener('click', function() {
        document.getElementById('search-input').value = '';
        document.getElementById('genre-filter').value = '';
        document.getElementById('rating-filter').value = '';
        document.getElementById('sort-filter').value = 'default';
        applyFilters();
    });
    
    // Загружаем при старте
    setTimeout(function() {
        if (window.firebaseReady) {
            loadAllGames();
        }
    }, 500);
});
// ==========================================
// ЛАБОРАТОРНАЯ №12: Бургер-меню и Skeleton
// ==========================================

// Автозакрытие бургер-меню при клике на ссылку или кнопку
document.addEventListener('DOMContentLoaded', () => {
    const burgerToggle = document.getElementById('burger-toggle');
    const navItems = document.querySelectorAll('.nav-link, .main-nav button');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            if (burgerToggle) {
                burgerToggle.checked = false;
            }
        });
    });
});

// Функция показа заглушек при загрузке (Самостоятельная работа)
function showSkeletons(count = 3) {
    const container = document.getElementById('games-container');
    if (!container) return;
    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-card';
        skeleton.innerHTML = `
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text"></div>
        `;
        container.appendChild(skeleton);
    }
}
// ==========================================
// КОРЗИНА ПОКУПАТЕЛЯ (с сохранением в localStorage)
// ==========================================
let cart = JSON.parse(localStorage.getItem('npn_cart')) || [];

function updateCartUI() {
    const countBadge = document.getElementById('cart-count');
    const totalCountEl = document.getElementById('cart-total-count');
    const itemsContainer = document.getElementById('cart-items');

    if (countBadge) countBadge.textContent = cart.length;
    if (totalCountEl) totalCountEl.textContent = cart.length;

    if (!itemsContainer) return;

    if (cart.length === 0) {
        itemsContainer.innerHTML = '<p style="text-align: center; color: #7f8c8d;">Корзина пока пуста</p>';
        return;
    }

    itemsContainer.innerHTML = '';
    cart.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <span>🎮 <strong>${item.title}</strong></span>
            <button class="cart-item-remove" data-index="${index}">✕</button>
        `;
        itemsContainer.appendChild(div);
    });

    // Удаление одного товара из корзины
    document.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-index'));
            cart.splice(idx, 1);
            saveCart();
        });
    });
}

function saveCart() {
    localStorage.setItem('npn_cart', JSON.stringify(cart));
    updateCartUI();
}

// Добавление в корзину по клику на карточке (через делегирование)
document.addEventListener('click', (event) => {
    if (event.target.classList.contains('buy-btn')) {
        const id = event.target.getAttribute('data-id');
        const title = event.target.getAttribute('data-title');

        cart.push({ id, title });
        saveCart();
        alert(`✅ Игра «${title}» добавлена в корзину!`);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    updateCartUI();

    const cartModal = document.getElementById('cart-modal');
    const openCartBtn = document.getElementById('open-cart-btn');
    const closeCartBtn = document.getElementById('close-cart');
    const clearCartBtn = document.getElementById('clear-cart-btn');
    const checkoutBtn = document.getElementById('checkout-btn');

    if (openCartBtn) {
        openCartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            cartModal.classList.add('active');
        });
    }

    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', () => cartModal.classList.remove('active'));
    }

    if (cartModal) {
        cartModal.addEventListener('click', (e) => {
            if (e.target === cartModal) cartModal.classList.remove('active');
        });
    }

    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', () => {
            cart = [];
            saveCart();
        });
    }

    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (cart.length === 0) {
                alert('❌ Сначала добавьте игры в корзину!');
                return;
            }
            alert(`🎉 Заказ оформлен! Вы приобрели игр: ${cart.length} шт.`);
            cart = [];
            saveCart();
            cartModal.classList.remove('active');
        });
    }
});
