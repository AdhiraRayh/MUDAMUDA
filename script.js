const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Variable State
let animeDataList = [];
let currentSearchKeyword = '';
let currentAuraFilter = 'all';
let availableGenres = [];

// DOM Element Selectors
const animeGrid = document.getElementById('anime-grid');
const searchInput = document.getElementById('search-input');
const auraButtons = document.getElementById('aura-buttons');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const retryButton = document.getElementById('retry-button');

// Mobile Navigation Toggle
const hamburgerBtn = document.getElementById('hamburger-btn');
const closeBtn = document.getElementById('close-btn');
const mobileSidebar = document.getElementById('mobile-sidebar');
const mobileOverlay = document.getElementById('mobile-overlay');
const mobileLinks = document.querySelectorAll('.mobile-link');

function syncRoleUI() {
  const token = localStorage.getItem('flipplay_token');
  const role = localStorage.getItem('flipplay_role');
  const name = localStorage.getItem('flipplay_name');
  const isLoggedIn = Boolean(token);
  const isCreator = isLoggedIn && role === 'creator';

  const status = document.getElementById('auth-status');
  if (status) {
    status.textContent = isLoggedIn
      ? `Login sebagai ${name || role} (${role})`
      : 'Belum login';
  }

  document.getElementById('logout-button')
    ?.classList.toggle('hidden', !isLoggedIn);

  document.getElementById('creator-menu')
    ?.classList.toggle('hidden', !isCreator);

  document.getElementById('creator-studio')
    ?.classList.toggle('hidden', !isCreator);
}

syncRoleUI();


async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('flipplay_token');
  const headers = new Headers(options.headers || {});

  headers.set('Accept', 'application/json');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && endpoint !== '/auth/login') {
    localStorage.removeItem('flipplay_token');
    localStorage.removeItem('flipplay_role');
    syncRoleUI();
    alert('Sesi login berakhir. Silakan login kembali.');
    window.location.href = 'index.html#auth';
  }

  return response;
}

function openSidebar() {
  if (mobileSidebar && mobileOverlay) {
    mobileSidebar.classList.remove('translate-x-full');
    mobileOverlay.classList.remove('hidden');
  }
}

function closeSidebar() {
  if (mobileSidebar && mobileOverlay) {
    mobileSidebar.classList.add('translate-x-full');
    mobileOverlay.classList.add('hidden');
  }
}

if (hamburgerBtn) hamburgerBtn.addEventListener('click', openSidebar);
if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
if (mobileOverlay) mobileOverlay.addEventListener('click', closeSidebar);
mobileLinks.forEach((link) => link.addEventListener('click', closeSidebar));

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function getSafeHttpsUrl(value, fallback) {
  try {
    const url = new URL(value);

    const isAllowed =
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(url.hostname));

    return isAllowed ? url.href : fallback;
  } catch {
    return fallback;
  }
}


async function fetchAnimeData() {
  if (!animeGrid) return;

  try {
    if (loadingState) loadingState.classList.remove('hidden');
    if (errorState) errorState.classList.add('hidden');
    animeGrid.innerHTML = '';

    const response = await apiFetch('/media');

    if (!response.ok) {
      throw new Error(`Gagal memuat data FlipPlay. Status HTTP: ${response.status}`);
    }

    const result = await response.json();

    if (!Array.isArray(result.data)) {
      throw new Error('Format respons API FlipPlay tidak valid.');
    }

    animeDataList = result.data.map((media) => ({
      id: media.id,
      title: media.title,
      score: media.score,
      type: media.type,
      episodes: media.total_units,
      year: media.year,
      genres: (Array.isArray(media.genres) ? media.genres : [])
        .map((name) => ({ name })),
      imageUrl: media.thumbnail_url || null,
    }));

    availableGenres = [...new Set(
      animeDataList.flatMap((media) => media.genres.map((genre) => genre.name))
    )].sort((first, second) => first.localeCompare(second));

    renderAuraButtons();
    renderAnimeCards(animeDataList);
  } catch (error) {
    if (errorState) errorState.classList.remove('hidden');
    if (errorMessage) {
      errorMessage.textContent = error instanceof TypeError
        ? 'Tidak dapat terhubung ke API FlipPlay. Pastikan Laravel masih berjalan.'
        : error.message || 'Terjadi kesalahan saat mengambil data.';
    }
  } finally {
    if (loadingState) loadingState.classList.add('hidden');
  }
}

function matchesAuraFilter(anime, aura) {
  if (aura === 'all') return true;

  return anime.genres.some((genre) => genre.name === aura);
}

function renderAuraButtons() {
  if (!auraButtons) return;

  const genres = ['all', ...availableGenres];
  auraButtons.innerHTML = genres
    .map((genre) => {
      const isSelected = genre === currentAuraFilter;
      const label = genre === 'all' ? 'Semua' : genre;

      return `
        <button
          type="button"
          data-aura="${escapeHtml(genre)}"
          class="aura-btn px-4 py-2 text-xs font-semibold rounded-xl transition ${
            isSelected
              ? 'bg-teal-600 text-white hover:bg-teal-700'
              : 'bg-slate-100 text-slate-600 hover:bg-teal-100 hover:text-teal-700'
          }"
        >${escapeHtml(label)}</button>
      `;
    })
    .join('');
}


function renderAnimeCards(data) {
  const filteredAnime = data.filter((anime) => {
    const title = (anime.title || '').toLowerCase();
    const matchesSearch = title.includes(currentSearchKeyword.toLowerCase());
    const matchesAura = matchesAuraFilter(anime, currentAuraFilter);

    return matchesSearch && matchesAura;
  });

  if (filteredAnime.length === 0) {
    animeGrid.innerHTML = `
      <div class="col-span-full py-12 text-center text-slate-500 font-medium bg-white rounded-2xl border border-slate-200">
        Tidak ada anime yang sesuai dengan pencarian "${escapeHtml(currentSearchKeyword)}" atau filter aura yang dipilih.
      </div>
    `;
    return;
  }

  animeGrid.innerHTML = filteredAnime
    .map((anime) => {
      const title = anime.title || 'Judul tidak tersedia';
      const score = anime.score !== null && anime.score !== undefined
        ? `⭐ ${anime.score.toFixed(1)}`
        : '⭐ N/A';
      const type = anime.type || 'Anime';
      const episodes = anime.episodes ? `${anime.episodes} Eps` : 'Ongoing';
      const year = anime.year || 'TBA';
      
      const imageUrl = getSafeHttpsUrl(
        anime.imageUrl ||
        'https://placehold.co/600x900/0f172a/ffffff?text=No+Image',
        'https://placehold.co/600x900/0f172a/ffffff?text=No+Image'
      );
      const detailUrl = escapeHtml(getSafeHttpsUrl(
        `https://kitsu.io/anime/${encodeURIComponent(anime.id)}`,
        '#'
      ));

      return `
        <article class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between">
          <div>
            <div class="overflow-hidden relative">
              <img 
                src="${imageUrl}" 
                alt="${escapeHtml(title)}" 
                class="h-72 w-full object-cover transition duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <span class="absolute top-3 right-3 bg-slate-900/80 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
                ${escapeHtml(episodes)}
              </span>
            </div>
            <div class="p-4">
              <div class="mb-3 flex items-center justify-between gap-2">
                <span class="rounded-full bg-teal-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                ${escapeHtml(type)}
                </span>
                <span class="text-xs font-bold text-amber-500">${escapeHtml(score)}</span>
              </div>
              <h2 class="line-clamp-2 text-base font-bold text-slate-900 leading-snug" title="${escapeHtml(title)}">
                ${escapeHtml(title)}
              </h2>
            </div>
          </div>
         <div class="px-4 pb-4 pt-0 border-t border-slate-100 mt-2 flex justify-between items-center text-xs text-slate-500">
      <span>${escapeHtml(year)}</span>

       ${localStorage.getItem('flipplay_role') === 'creator'
  ? `
    <span class="flex gap-3">
      <button type="button" data-edit-media="${Number(anime.id)}"
        class="font-semibold text-teal-700 hover:underline">Edit</button>
      <button type="button" data-delete-media="${Number(anime.id)}"
        class="font-semibold text-red-600 hover:underline">Hapus</button>
    </span>
  `
  : ''}
    </div>
        </article>
      `;
    })
    .join('');
}


if (searchInput) {
  searchInput.addEventListener('input', (event) => {
    currentSearchKeyword = event.target.value.trim();
    renderAnimeCards(animeDataList);
  });
}


if (auraButtons) {
  auraButtons.addEventListener('click', (event) => {
    const button = event.target.closest('.aura-btn');
    if (!button) return;

    currentAuraFilter = button.getAttribute('data-aura') || 'all';
    renderAuraButtons();
    renderAnimeCards(animeDataList);
  });
}


if (retryButton) {
  retryButton.addEventListener('click', fetchAnimeData);
}

document.addEventListener('DOMContentLoaded', fetchAnimeData);


function showAuthMessage(elementId, message) {
  const element = document.getElementById(elementId);
  if (element) element.textContent = message;
}

function getApiError(data) {
  if (data.errors) {
    return Object.values(data.errors).flat().join(' ');
  }

  return data.message || 'Request gagal.';
}

function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((error) => error.remove());
}

function showFieldErrors(form, errors) {
  clearFieldErrors(form);

  for (const [field, messages] of Object.entries(errors)) {
    const fieldName = field.split('.')[0];
    const input = [...form.elements].find((item) => item.name === fieldName);
    if (!input) continue;

    const error = document.createElement('p');
    error.className = 'field-error mt-1 text-sm text-red-600';
    error.textContent = Array.isArray(messages) ? messages.join(' ') : messages;
    input.insertAdjacentElement('afterend', error);
  }
}

document.getElementById('register-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const body = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button');

  button.disabled = true;
  showAuthMessage('register-message', 'Sedang mendaftar...');

  try {
    const response = await apiFetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) throw new Error(getApiError(data));

    showAuthMessage('register-message', 'Pendaftaran berhasil. Sekarang silakan login.');
    form.reset();
  } catch (error) {
    showAuthMessage('register-message', error.message || 'Gagal mendaftar.');
  } finally {
    button.disabled = false;
  }
});

document.getElementById('login-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const body = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button');

  button.disabled = true;
  showAuthMessage('login-message', 'Sedang login...');

  try {
    const response = await apiFetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) throw new Error(getApiError(data));

    localStorage.setItem('flipplay_token', data.access_token);
    localStorage.setItem('flipplay_role', data.user.role);
    localStorage.setItem('flipplay_name', data.user.name);
    syncRoleUI();

    showAuthMessage('login-message', `Login berhasil sebagai ${data.user.role}.`);


    form.reset();
  } catch (error) {
    showAuthMessage('login-message', error.message || 'Gagal login.');
  } finally {
    button.disabled = false;
  }
});

document.getElementById('media-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector('button');
  const input = new FormData(form);
  const body = new FormData();

  body.append('title', input.get('title'));
  body.append('type', input.get('type'));

  const genres = String(input.get('genres') || '')
    .split(',')
    .map((genre) => genre.trim())
    .filter(Boolean);

  genres.forEach((genre) => body.append('genres[]', genre));

  ['score', 'year', 'total_units'].forEach((field) => {
    const value = input.get(field);
    if (value) body.append(field, value);
  });

  const thumbnail = input.get('thumbnail');
  if (thumbnail && thumbnail.size > 0) {
    body.append('thumbnail', thumbnail);
  }

  button.disabled = true;
  showAuthMessage('media-message', 'Sedang mengirim konten...');

  try {
    const response = await apiFetch('/creator-studio/media', {
      method: 'POST',
      body,
    });

    const data = await response.json();

    if (!response.ok) throw new Error(getApiError(data));

    showAuthMessage('media-message', 'Konten berhasil ditambahkan.');
    form.reset();
    await fetchAnimeData();
  } catch (error) {
    showAuthMessage('media-message', error.message || 'Gagal menambahkan konten.');
  } finally {
    button.disabled = false;
  }
});


animeGrid?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-delete-media]');
  if (!button) return;

  const id = button.dataset.deleteMedia;
  if (!confirm('Yakin ingin menghapus konten ini?')) return;

  button.disabled = true;

  try {
    const response = await apiFetch(`/creator-studio/media/${id}`, {
      method: 'DELETE',
    });

    const data = await response.json();
    if (!response.ok) throw new Error(getApiError(data));

    await fetchAnimeData();
  } catch (error) {
    alert(error.message || 'Gagal menghapus konten.');
    button.disabled = false;
  }
});

document.addEventListener('click', async (event) => {
  const button = event.target.closest('#logout-button');
  if (!button) return;

  button.disabled = true;

  try {
    const token = localStorage.getItem('flipplay_token');

    if (token) {
      await apiFetch('/auth/logout', { method: 'POST' });
    }
  } finally {
    localStorage.removeItem('flipplay_token');
    localStorage.removeItem('flipplay_role');
    localStorage.removeItem('flipplay_name');

    syncRoleUI();

    if (animeGrid) {
      await fetchAnimeData();
    }
  }
});

animeGrid?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-edit-media]');
  if (!button) return;

  const media = animeDataList.find(
    (item) => Number(item.id) === Number(button.dataset.editMedia)
  );
  if (!media) return;

  const title = prompt('Judul:', media.title);
  if (title === null) return;

  const type = prompt('Jenis (anime, manga, light_novel):', media.type);
  if (type === null) return;

  const genresText = prompt('Genre, pisahkan dengan koma:', media.genres
    .map((genre) => genre.name)
    .join(', '));
  if (genresText === null) return;

  const scoreText = prompt('Skor 0–10:', media.score ?? '');
  if (scoreText === null) return;

  const yearText = prompt('Tahun:', media.year ?? '');
  if (yearText === null) return;

  const unitsText = prompt('Jumlah episode/chapter:', media.episodes ?? '');
  if (unitsText === null) return;

  const toNumberOrNull = (value) =>
    value.trim() === '' ? null : Number(value);

  const body = {
    title: title.trim(),
    type: type.trim(),
    genres: genresText.split(',').map((item) => item.trim()).filter(Boolean),
    score: toNumberOrNull(scoreText),
    year: toNumberOrNull(yearText),
    total_units: toNumberOrNull(unitsText),
  };

  button.disabled = true;

  try {
    const response = await apiFetch(
      `/creator-studio/media/${media.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(getApiError(data));
    }

    await fetchAnimeData();
    alert('Konten berhasil diperbarui.');
  } catch (error) {
    alert(error.message || 'Gagal memperbarui konten.');
    button.disabled = false;
  }
});