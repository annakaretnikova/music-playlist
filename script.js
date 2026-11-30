const STORAGE_KEY = 'music_playlist_tracks';

// 1. Инициализация данных (пункт 7 ТЗ: данные сохраняются после перезагрузки)
let tracks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

function saveTracks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

// --- Элементы формы ---
const trackForm = document.querySelector('#track-form');
const formTitle = document.querySelector('#form-title');
const editIdInput = document.querySelector('#edit-id');
const trackNameInput = document.querySelector('#track-name');
const trackArtistInput = document.querySelector('#track-artist');
// ВАЖНО: тип number и pattern для строгой валидации (пункт ТЗ про буквы и числа)
const trackDurationInput = document.querySelector('#track-duration'); 
const trackMoodInput = document.querySelector('#track-mood');
const submitBtn = document.querySelector('#submit-btn');
const cancelEditBtn = document.querySelector('#cancel-edit-btn');

// --- Генератор ---
const playlistMoodSelect = document.querySelector('#playlist-mood');
const generateBtn = document.querySelector('#generate-btn');
const regenerateBtn = document.querySelector('#regenerate-btn');
const playlistMessage = document.querySelector('#playlist-message');
const dailyPlaylist = document.querySelector('#daily-playlist');
const totalDurationEl = document.querySelector('#total-duration');

// --- Список и фильтры ---
const tracksList = document.querySelector('#tracks-list');
const searchInput = document.querySelector('#search-input');
const sortSelect = document.querySelector('#sort-select');
const favoritesFilter = document.querySelector('#favorites-filter');

// ==========================================
// ЛОГИКА ДОБАВЛЕНИЯ/РЕДАКТИРОВАНИЯ (Пункты 1, 6 ТЗ)
// ==========================================
trackForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = trackNameInput.value.trim();
    const artist = trackArtistInput.value.trim();
    // Получаем значение как число
    const durationValue = Number(trackDurationInput.value); 
    const mood = trackMoodInput.value;
    const editId = editIdInput.value;

    // Пункт ТЗ: Проверка на пустые поля
    if (!name || !artist || isNaN(durationValue) || durationValue <= 0) {
        // Используем alert для простоты, но в идеале лучше выводить ошибку под полем
        alert('Пожалуйста, заполните все поля. Длительность должна быть целым положительным числом.');
        return;
    }

    if (editId) {
        // РЕДАКТИРОВАНИЕ (Пункт 6 ТЗ)
        const index = tracks.findIndex(t => t.id === editId);
        if (index !== -1) {
            tracks[index] = { 
                ...tracks[index], 
                name, 
                artist, 
                duration: durationValue, 
                mood 
            };
        }
        resetForm();
    } else {
        // ДОБАВЛЕНИЕ (Пункт 1 ТЗ)
        const newTrack = {
            id: Date.now().toString(),
            name,
            artist,
            duration: durationValue, // Сохраняем как число
            mood,
            isFavorite: false
        };
        tracks.push(newTrack);
    }

    saveTracks();
    renderTracks();
    trackForm.reset();
});

function resetForm() {
    trackForm.reset();
    editIdInput.value = '';
    formTitle.textContent = 'Добавить трек';
    submitBtn.textContent = 'Добавить';
    cancelEditBtn.style.display = 'none';
}

cancelEditBtn.addEventListener('click', resetForm);

function startEdit(track) {
    editIdInput.value = track.id;
    trackNameInput.value = track.name;
    trackArtistInput.value = track.artist;
    trackDurationInput.value = track.duration; // Число автоматически превратится в строку в поле
    trackMoodInput.value = track.mood;

    formTitle.textContent = 'Редактировать трек';
    submitBtn.textContent = 'Сохранить';
    cancelEditBtn.style.display = 'inline-block';

    trackForm.scrollIntoView({ behavior: 'smooth' });
}

// УДАЛЕНИЕ С ПОДТВЕРЖДЕНИЕМ (Пункт 6 ТЗ)
function deleteTrack(id) {
    if (confirm('Вы уверены, что хотите удалить этот трек?')) {
        tracks = tracks.filter(t => t.id !== id);
        saveTracks();
        renderTracks();
    }
}


// ==========================================
// ОТРИСОВКА И ФИЛЬТРАЦИЯ (Пункты 2, 4 ТЗ)
// ==========================================
function renderTracks() {
    const searchTerm = searchInput.value.toLowerCase().trim();

    let filtered = tracks.filter(track => {
        const matchesSearch = track.name.toLowerCase().includes(searchTerm) ||
                              track.artist.toLowerCase().includes(searchTerm);
        
        // ФИЛЬТР ПО ИЗБРАННОМУ (Пункт 4 ТЗ)
        const matchesFavorite = !favoritesFilter.checked || track.isFavorite;
        
        return matchesSearch && matchesFavorite;
    });

    // СОРТИРОВКА (Пункт 2 ТЗ)
    const sortBy = sortSelect.value;
    if (sortBy === 'name') {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'duration') {
        filtered.sort((a, b) => a.duration - b.duration);
    } else {
        filtered.sort((a, b) => Number(a.id) - Number(b.id));
    }

    tracksList.textContent = '';

    if (filtered.length === 0) {
        tracksList.textContent = 'Треки не найдены.';
        return;
    }

    filtered.forEach(track => {
        const li = document.createElement('li');
        li.className = 'track-item';

        // КНОПКА "ЛЮБИМЫЙ" (Пункт 4 ТЗ)
        const favBtn = document.createElement('button');
        favBtn.textContent = track.isFavorite ? '★' : '☆';
        favBtn.className = 'favorite-btn';
        favBtn.style.cursor = 'pointer';
        favBtn.addEventListener('click', () => {
            track.isFavorite = !track.isFavorite;
            saveTracks();
            renderTracks();
        });

        const info = document.createElement('span');
        info.className = 'track-info';
        info.textContent = `${track.name} — ${track.artist} (${track.duration} мин.) [${track.mood}]`;

        const editBtn = document.createElement('button');
        editBtn.textContent = 'Редактировать';
        editBtn.addEventListener('click', () => startEdit(track));

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Удалить';
        deleteBtn.addEventListener('click', () => deleteTrack(track.id));

        li.appendChild(favBtn);
        li.appendChild(info);
        li.appendChild(editBtn);
        li.appendChild(deleteBtn);

        tracksList.appendChild(li);
    });
}


// ==========================================
// ГЕНЕРАТОР ПЛЕЙЛИСТА (Пункты 3, 5, 7 ТЗ)
// ==========================================
function generatePlaylist() {
    const mood = playlistMoodSelect.value;
    const tracksByMood = tracks.filter(t => t.mood === mood);

    dailyPlaylist.textContent = '';
    totalDurationEl.textContent = '';

    // ПУНКТ ТЗ: Если треков нужного настроения меньше 5...
    if (tracksByMood.length === 0) {
        playlistMessage.textContent = `Нет треков с настроением "${mood}". Добавьте треки, чтобы составить плейлист.`;
        return;
    }

    // Перемешиваем копию массива (Пункт ТЗ: один и тот же трек не повторяется)
    const shuffled = [...tracksByMood];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    // Берем 5 или сколько есть (Пункт ТЗ)
    const selected = shuffled.slice(0, 5);

    // Вывод сообщения о количестве
    if (tracksByMood.length < 5) {
        playlistMessage.textContent = `Найдено только ${tracksByMood.length} треков с настроением "${mood}". В плейлист добавлены все.`;
    } else {
        playlistMessage.textContent = `Плейлист дня (${selected.length} треков):`;
    }

    let totalMinutes = 0;

    selected.forEach(track => {
        totalMinutes += track.duration;

        const li = document.createElement('li');
        li.textContent = `${track.name} — ${track.artist} (${track.duration} мин.)`;
        dailyPlaylist.appendChild(li);
    });

    // ПОДСЧЕТ ОБЩЕЙ ДЛИТЕЛЬНОСТИ (Пункт 5 ТЗ)
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    let durationText = 'Общая длительность: ';
    if (hours > 0) {
        durationText += `${hours} ч. `;
    }
    durationText += `${minutes} мин.`;

    totalDurationEl.textContent = durationText;
}

generateBtn.addEventListener('click', generatePlaylist);
regenerateBtn.addEventListener('click', generatePlaylist); // Пункт 7 ТЗ

searchInput.addEventListener('input', renderTracks);
sortSelect.addEventListener('change', renderTracks);
favoritesFilter.addEventListener('change', renderTracks);

document.addEventListener('DOMContentLoaded', () => {
    renderTracks();
});
