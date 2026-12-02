const candidateElement = document.querySelector('#candidate');
const shortlistElement = document.querySelector('#shortlist');
const shortlistEmptyElement = document.querySelector('#shortlist-empty');
const evaluatedCountElement = document.querySelector('#evaluated-count');
const shortlistCountElement = document.querySelector('#shortlist-count');
const asideCountElement = document.querySelector('#aside-count');
const likeRateElement = document.querySelector('#like-rate');
const genreElement = document.querySelector('#genre');
const statusElement = document.querySelector('#status');
const searchElement = document.querySelector('#search');
const sortModeElement = document.querySelector('#sort-mode');
const resetTastesButton = document.querySelector('#reset-tastes');
const tasteAnalyticsElement = document.querySelector('#taste-analytics');
const tasteEmptyElement = document.querySelector('#taste-empty');
const tabDiscover = document.querySelector('#tab-discover');
const tabProfile = document.querySelector('#tab-profile');
const discoverView = document.querySelector('#discover-view');
const profileView = document.querySelector('#profile-view');
const searchToggleBtn = document.querySelector('#search-toggle-btn');
const filtersDrawer = document.querySelector('#filters-drawer');
const filterActiveDot = document.querySelector('#filter-active-dot');
const profileAvatar = document.querySelector('#profile-avatar');
const accountEmail = document.querySelector('#account-email');
const authOverlay = document.querySelector('#auth-overlay');
const authTitle = document.querySelector('#auth-title');
const authForm = document.querySelector('#auth-form');
const authEmail = document.querySelector('#auth-email');
const authPassword = document.querySelector('#auth-password');
const displayNameInput = document.querySelector('#display-name');
const displayNameLabel = displayNameInput.closest('label');
const authError = document.querySelector('#auth-error');
const authSubmit = document.querySelector('#auth-submit');
const loginTab = document.querySelector('#login-tab');
const registerTab = document.querySelector('#register-tab');
const accountName = document.querySelector('#account-name');
const logoutButton = document.querySelector('#logout-button');
const detailModal = document.querySelector('#detail-modal');
const detailModalImg = document.querySelector('#detail-modal-img');
const detailModalTitle = document.querySelector('#detail-modal-title');
const detailModalAuthor = document.querySelector('#detail-modal-author');
const detailModalMatch = document.querySelector('#detail-modal-match');
const detailModalReason = document.querySelector('#detail-modal-reason');
const detailModalBadges = document.querySelector('#detail-modal-badges');
const detailModalSynopsis = document.querySelector('#detail-modal-synopsis');
const detailModalActions = document.querySelector('#detail-modal-actions');
const recommendModal = document.querySelector('#recommend-modal');
const recommendNovelName = document.querySelector('#recommend-novel-name');
const recommendModalBackdrop = document.querySelector('#recommend-modal-backdrop');
const recommendModalCloseBtn = document.querySelector('#recommend-modal-close-btn');
const recommendYesBtn = document.querySelector('#recommend-yes-btn');
const recommendNoBtn = document.querySelector('#recommend-no-btn');
const detailModalBackdrop = document.querySelector('#detail-modal-backdrop');
const detailModalCloseBtn = document.querySelector('#detail-modal-close-btn');
const detailSkipBtn = document.querySelector('#detail-skip-btn');
const detailLikeBtn = document.querySelector('#detail-like-btn');

let isAnimatingDecision = false;

function openNovelDetailModal(novel, options = {}) {
  if (!detailModal || !novel) return;
  const { showActions = true } = options;
  const { score, reasons } = calculateNovelScore(novel);
  const match = getMatchDisplay(score);

  if (novel.coverUrl) {
    detailModalImg.src = novel.coverUrl;
    detailModalImg.alt = novel.title;
  } else {
    detailModalImg.src = '';
    detailModalImg.alt = '';
  }

  detailModalMatch.textContent = match.label;
  detailModalTitle.textContent = novel.title;
  detailModalAuthor.textContent = novel.author;
  detailModalSynopsis.textContent = novel.synopsis;

  if (reasons.length > 0) {
    const topReasons = reasons.slice(0, 3).map((r) => `<strong>${escapeHtml(r.name)}</strong>`).join(', ');
    detailModalReason.innerHTML = `⭐ Recommended based on: ${topReasons}`;
    detailModalReason.hidden = false;
  } else {
    detailModalReason.hidden = true;
    detailModalReason.innerHTML = '';
  }

  const statusBadge = `<span class="badge status">${escapeHtml(novel.status)}</span>`;
  const genreBadges = novel.genres.map((g) => `<span class="badge genre">${escapeHtml(g)}</span>`).join('');
  const tagBadges = novel.tags.slice(0, 10).map((t) => `<span class="badge">${escapeHtml(t)}</span>`).join('');
  detailModalBadges.innerHTML = statusBadge + genreBadges + tagBadges;

  if (detailModalActions) {
    detailModalActions.hidden = !showActions;
  }

  detailModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeNovelDetailModal() {
  if (!detailModal) return;
  detailModal.classList.add('hidden');
  detailModalImg.src = '';
  document.body.style.overflow = '';
}

if (detailModalBackdrop) detailModalBackdrop.addEventListener('click', closeNovelDetailModal);
if (detailModalCloseBtn) detailModalCloseBtn.addEventListener('click', closeNovelDetailModal);

if (detailSkipBtn) {
  detailSkipBtn.addEventListener('click', () => {
    closeNovelDetailModal();
    const topCard = candidateElement.querySelector('.swipe-card.is-top');
    triggerSwipeAnimation(topCard, 'SKIP');
  });
}

if (detailLikeBtn) {
  detailLikeBtn.addEventListener('click', () => {
    closeNovelDetailModal();
    const topCard = candidateElement.querySelector('.swipe-card.is-top');
    triggerSwipeAnimation(topCard, 'SHORTLIST');
  });
}

let pendingReadNovel = null;

function openRecommendModal(novel) {
  if (!recommendModal || !novel) return;
  pendingReadNovel = novel;
  if (recommendNovelName) {
    recommendNovelName.textContent = novel.title;
  }
  recommendModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeRecommendModal() {
  if (!recommendModal) return;
  pendingReadNovel = null;
  recommendModal.classList.add('hidden');
  if (!detailModal || detailModal.classList.contains('hidden')) {
    document.body.style.overflow = '';
  }
}

if (recommendModalBackdrop) recommendModalBackdrop.addEventListener('click', closeRecommendModal);
if (recommendModalCloseBtn) recommendModalCloseBtn.addEventListener('click', closeRecommendModal);
if (recommendYesBtn) {
  recommendYesBtn.addEventListener('click', () => submitAlreadyReadVote(true));
}
if (recommendNoBtn) {
  recommendNoBtn.addEventListener('click', () => submitAlreadyReadVote(false));
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && recommendModal && !recommendModal.classList.contains('hidden')) {
    closeRecommendModal();
    return;
  }
  if (e.key === 'Escape' && detailModal && !detailModal.classList.contains('hidden')) {
    closeNovelDetailModal();
    return;
  }

  const isTyping = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  const authOpen = authOverlay && !authOverlay.classList.contains('hidden');
  const modalOpen = detailModal && !detailModal.classList.contains('hidden');
  const recModalOpen = recommendModal && !recommendModal.classList.contains('hidden');
  if (isTyping || authOpen || modalOpen || recModalOpen || isAnimatingDecision || index >= queue.length) return;

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    const topCard = candidateElement.querySelector('.swipe-card.is-top');
    triggerSwipeAnimation(topCard, 'SKIP');
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    const topCard = candidateElement.querySelector('.swipe-card.is-top');
    triggerSwipeAnimation(topCard, 'SHORTLIST');
  }
});

let catalogue = [];
let queue = [];
let shortlist = [];
let skippedIds = [];
let readIds = [];
let novelLikes = {};
const likesStorageKey = 'novel-curator:novel-likes';

function getStoredLikes() {
  try {
    return JSON.parse(localStorage.getItem(likesStorageKey) ?? '{}');
  } catch {
    return {};
  }
}

function saveStoredLikes(likes) {
  localStorage.setItem(likesStorageKey, JSON.stringify(likes));
}
let userPreferences = {
  genres: {},
  tags: {},
  authors: {},
  status: {}
};
let sortMode = 'recommended';
let index = 0;
let evaluatedCount = 0;
let activeFilters = { genres: [], status: 'all', search: '' };
let activeUser = null;
let authMode = 'login';
const usersStorageKey = 'novel-curator:users';

function getStoredUsers() {
  try {
    return JSON.parse(localStorage.getItem(usersStorageKey) ?? '[]');
  } catch {
    return [];
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(usersStorageKey, JSON.stringify(users));
}

function storageKeyForUser(userId) {
  return `novel-curator:${userId}`;
}

function demoPasswordHash() {
  return 'demo';
}

function createUserId(email) {
  const slug = typeof email === 'string'
    ? email.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : 'user';
  return `${slug || 'user'}-${Date.now().toString(36)}`;
}

function normalizeNovel(novel, fallbackIndex) {
  return {
    id: typeof novel.id === 'string' ? novel.id : `novel-fallback-${fallbackIndex}`,
    title: typeof novel.title === 'string' ? novel.title : 'Untitled Novel',
    author: typeof novel.author === 'string' ? novel.author : 'Unknown Author',
    synopsis: typeof novel.synopsis === 'string' ? novel.synopsis : 'No synopsis available.',
    genres: Array.isArray(novel.genres) ? novel.genres.filter((genre) => typeof genre === 'string') : [],
    tags: Array.isArray(novel.tags) ? novel.tags.filter((tag) => typeof tag === 'string') : [],
    status: typeof novel.status === 'string' ? novel.status : 'unknown',
    coverUrl: typeof novel.coverUrl === 'string' && novel.coverUrl.trim().length > 0 ? novel.coverUrl.trim() : null
  };
}

function escapeHtml(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
}

function calculateNovelScore(novel) {
  if (!userPreferences) {
    userPreferences = { genres: {}, tags: {}, authors: {}, status: {} };
  }

  let score = 0;
  const reasons = [];

  // Genre score (weight multiplier: 2.0)
  for (const genre of novel.genres) {
    const key = genre.toLowerCase();
    const weight = userPreferences.genres[key] || 0;
    if (weight !== 0) {
      score += weight * 2.0;
      if (weight > 0) {
        reasons.push({ name: genre, weight: weight * 2.0, type: 'genre' });
      }
    }
  }

  // Tag score (weight multiplier: 1.0)
  for (const tag of novel.tags) {
    const key = tag.toLowerCase();
    const weight = userPreferences.tags[key] || 0;
    if (weight !== 0) {
      score += weight * 1.0;
      if (weight > 0) {
        reasons.push({ name: tag, weight: weight * 1.0, type: 'tag' });
      }
    }
  }

  // Author score (weight multiplier: 1.5)
  const authorKey = novel.author.toLowerCase();
  const authorWeight = userPreferences.authors[authorKey] || 0;
  if (authorWeight !== 0) {
    score += authorWeight * 1.5;
    if (authorWeight > 0) {
      reasons.push({ name: novel.author, weight: authorWeight * 1.5, type: 'author' });
    }
  }

  // Status score (weight multiplier: 0.5)
  const statusKey = novel.status.toLowerCase();
  const statusWeight = userPreferences.status[statusKey] || 0;
  if (statusWeight !== 0) {
    score += statusWeight * 0.5;
  }

  reasons.sort((a, b) => b.weight - a.weight);

  return { score, reasons };
}

function getMatchDisplay(score) {
  const totalPositive = Object.values(userPreferences.genres || {}).filter((w) => w > 0).length +
    Object.values(userPreferences.tags || {}).filter((w) => w > 0).length;

  if (totalPositive === 0) {
    return { percent: null, label: 'Featured Pick' };
  }

  let percent;
  if (score >= 0) {
    percent = Math.min(99, Math.round(65 + (Math.tanh(score / 35) * 34)));
  } else {
    percent = Math.max(20, Math.round(60 - (Math.tanh(Math.abs(score) / 30) * 40)));
  }

  return { percent, label: `${percent}% Match` };
}

function updateUserPreferences(novel, action) {
  if (!userPreferences.genres) userPreferences.genres = {};
  if (!userPreferences.tags) userPreferences.tags = {};
  if (!userPreferences.authors) userPreferences.authors = {};
  if (!userPreferences.status) userPreferences.status = {};

  const isShortlist = action === 'SHORTLIST';
  const genreDelta = isShortlist ? 3.0 : -0.8;
  const tagDelta = isShortlist ? 1.2 : -0.3;
  const authorDelta = isShortlist ? 2.5 : -0.6;
  const statusDelta = isShortlist ? 1.0 : -0.3;

  for (const genre of novel.genres) {
    const key = genre.toLowerCase();
    userPreferences.genres[key] = Math.round(((userPreferences.genres[key] || 0) + genreDelta) * 10) / 10;
  }

  for (const tag of novel.tags) {
    const key = tag.toLowerCase();
    userPreferences.tags[key] = Math.round(((userPreferences.tags[key] || 0) + tagDelta) * 10) / 10;
  }

  const authorKey = novel.author.toLowerCase();
  userPreferences.authors[authorKey] = Math.round(((userPreferences.authors[authorKey] || 0) + authorDelta) * 10) / 10;

  const statusKey = novel.status.toLowerCase();
  userPreferences.status[statusKey] = Math.round(((userPreferences.status[statusKey] || 0) + statusDelta) * 10) / 10;
}

function sortCandidateQueue(list) {
  if (sortMode === 'recommended') {
    return list.slice().sort((a, b) => {
      const scoreB = calculateNovelScore(b).score;
      const scoreA = calculateNovelScore(a).score;
      return scoreB - scoreA;
    });
  }
  return list;
}

function matchesFilters(novel, filters) {
  if (!filters) return true;

  if (Array.isArray(filters.genres) && filters.genres.length > 0) {
    const hasGenre = filters.genres.some((genre) =>
      novel.genres.some((item) => item.toLowerCase() === genre.toLowerCase())
    );
    if (!hasGenre) return false;
  }

  if (filters.status && filters.status !== 'all') {
    if (novel.status.toLowerCase() !== filters.status.toLowerCase()) return false;
  }

  if (filters.search && filters.search.trim()) {
    const query = filters.search.trim().toLowerCase();
    const titleMatch = novel.title.toLowerCase().includes(query);
    const authorMatch = novel.author.toLowerCase().includes(query);
    if (!titleMatch && !authorMatch) return false;
  }

  return true;
}

function syncFilterInputs(filters) {
  if (!filters) return;
  if (Array.isArray(filters.genres) && filters.genres.length > 0) {
    genreElement.value = filters.genres[0];
  } else {
    genreElement.value = 'ALL';
  }
  statusElement.value = filters.status ?? 'all';
  searchElement.value = filters.search ?? '';
  if (sortModeElement) sortModeElement.value = sortMode;
}

function initializeSession(filters) {
  activeFilters = filters;
  const shortlistedIds = new Set(shortlist.map((novel) => novel.id));
  const skippedSet = new Set(skippedIds);
  const readSet = new Set(readIds);

  const matched = catalogue.filter((novel) => {
    if (shortlistedIds.has(novel.id)) return false;
    if (skippedSet.has(novel.id)) return false;
    if (readSet.has(novel.id)) return false;
    return matchesFilters(novel, filters);
  });

  queue = sortCandidateQueue(matched);
  index = 0;
  render();
}

function submitAlreadyReadVote(recommend) {
  const novel = pendingReadNovel || queue[index];
  closeRecommendModal();
  if (!novel) return;

  const alreadyRecorded = readIds.includes(novel.id);
  if (!alreadyRecorded) {
    readIds.push(novel.id);
    if (recommend) {
      novelLikes[novel.id] = (novelLikes[novel.id] || 0) + 1;
      saveStoredLikes(novelLikes);
    }
  }

  fetch('/api/recommend-novel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: activeUser?.id ?? null,
      novelId: novel.id,
      recommend: Boolean(recommend)
    })
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((payload) => {
      if (payload && payload.success && typeof payload.likesCount === 'number') {
        novelLikes[novel.id] = payload.likesCount;
        saveStoredLikes(novelLikes);
      }
    })
    .catch(() => {});

  updateUserPreferences(novel, recommend ? 'SHORTLIST' : 'SKIP');

  if (index < queue.length && queue[index].id === novel.id) {
    evaluatedCount += 1;
    index += 1;
  }

  if (sortMode === 'recommended' && index < queue.length) {
    const remaining = queue.slice(index);
    const sortedRemaining = sortCandidateQueue(remaining);
    queue = queue.slice(0, index).concat(sortedRemaining);
  }

  saveUserData();
  render();
}

function submitDecision(action) {
  if (index >= queue.length) return;

  const currentNovel = queue[index];
  if (action === 'SHORTLIST') {
    if (!shortlist.some((item) => item.id === currentNovel.id)) {
      shortlist.push(currentNovel);
    }
  } else if (action === 'SKIP') {
    if (!skippedIds.includes(currentNovel.id)) {
      skippedIds.push(currentNovel.id);
    }
  }

  updateUserPreferences(currentNovel, action);

  evaluatedCount += 1;
  index += 1;

  // Re-rank remaining candidates dynamically based on updated preferences
  if (sortMode === 'recommended' && index < queue.length) {
    const remaining = queue.slice(index);
    const sortedRemaining = sortCandidateQueue(remaining);
    queue = queue.slice(0, index).concat(sortedRemaining);
  }

  saveUserData();
  render();
}

function restartSession() {
  const matchingIds = new Set(
    catalogue.filter((novel) => matchesFilters(novel, activeFilters)).map((n) => n.id)
  );
  skippedIds = skippedIds.filter((id) => !matchingIds.has(id));
  evaluatedCount = shortlist.length + skippedIds.length + readIds.length;
  initializeSession(activeFilters);
  saveUserData();
}

function buildSwipeCardHtml(novel, isTop) {
  const displayTags = novel.tags.length > 0 ? novel.tags.slice(0, 4) : novel.genres.slice(0, 4);
  const tagPills = displayTags.map((tag) =>
    `<span class="card-tag-pill">${escapeHtml(tag)}</span>`
  ).join('');
  const likesCount = novelLikes[novel.id] || 0;

  const coverHtml = novel.coverUrl
    ? `<img class="swipe-card-bg" src="${escapeHtml(novel.coverUrl)}" alt="${escapeHtml(novel.title)}" draggable="false" onerror="this.outerHTML='<div class=\\'swipe-card-placeholder\\'><span class=\\'cover-mark\\'>NC</span></div>';" />`
    : `<div class="swipe-card-placeholder"><span class="cover-mark">NC</span></div>`;

  return `
    <article class="swipe-card ${isTop ? 'is-top' : 'is-next'}" ${isTop ? 'tabindex="0" aria-label="' + escapeHtml(novel.title) + ' — tap for synopsis"' : 'aria-hidden="true"'}>
      ${coverHtml}
      <div class="swipe-card-scrim"></div>
      <span class="card-likes-badge" title="Recommended by readers">👍 ${likesCount}</span>
      ${isTop ? `
        <div class="swipe-stamp like">LIKE</div>
        <div class="swipe-stamp nope">NOPE</div>
        <span class="card-tap-hint">📖 Tap for synopsis</span>
      ` : ''}
      <div class="swipe-card-info">
        <h2 class="swipe-card-title">${escapeHtml(novel.title)}</h2>
        <p class="swipe-card-author">${escapeHtml(novel.author)}</p>
        <div class="swipe-card-tags">${tagPills}</div>
      </div>
    </article>`;
}

function triggerSwipeAnimation(cardElement, action) {
  if (isAnimatingDecision) return;
  if (!cardElement) {
    submitDecision(action);
    return;
  }

  isAnimatingDecision = true;
  const isLike = action === 'SHORTLIST';
  const likeStamp = cardElement.querySelector('.swipe-stamp.like');
  const nopeStamp = cardElement.querySelector('.swipe-stamp.nope');

  if (isLike && likeStamp) likeStamp.style.opacity = '1';
  if (!isLike && nopeStamp) nopeStamp.style.opacity = '1';

  cardElement.classList.add('is-animating', isLike ? 'fly-right' : 'fly-left');

  setTimeout(() => {
    isAnimatingDecision = false;
    submitDecision(action);
  }, 280);
}

function attachSwipeHandlers(cardElement, novel) {
  if (!cardElement) return;
  const likeStamp = cardElement.querySelector('.swipe-stamp.like');
  const nopeStamp = cardElement.querySelector('.swipe-stamp.nope');

  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let currentX = 0;
  let movedDistance = 0;

  cardElement.addEventListener('pointerdown', (e) => {
    if (isAnimatingDecision || e.button > 0) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    currentX = 0;
    movedDistance = 0;
    cardElement.classList.remove('is-animating');
    cardElement.setPointerCapture(e.pointerId);
  });

  cardElement.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    currentX = dx;
    movedDistance = Math.hypot(dx, dy);

    if (movedDistance < 6) return;

    const rotate = dx * 0.06;
    cardElement.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${rotate}deg)`;

    const progress = Math.min(1, Math.abs(dx) / 110);
    if (dx > 0) {
      if (likeStamp) likeStamp.style.opacity = String(progress);
      if (nopeStamp) nopeStamp.style.opacity = '0';
    } else {
      if (nopeStamp) nopeStamp.style.opacity = String(progress);
      if (likeStamp) likeStamp.style.opacity = '0';
    }
  });

  const endDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (cardElement.hasPointerCapture(e.pointerId)) {
      cardElement.releasePointerCapture(e.pointerId);
    }

    if (movedDistance < 8) {
      cardElement.style.transform = '';
      if (likeStamp) likeStamp.style.opacity = '0';
      if (nopeStamp) nopeStamp.style.opacity = '0';
      openNovelDetailModal(novel);
      return;
    }

    if (Math.abs(currentX) >= 100) {
      triggerSwipeAnimation(cardElement, currentX > 0 ? 'SHORTLIST' : 'SKIP');
      return;
    }

    cardElement.classList.add('is-animating');
    cardElement.style.transform = '';
    if (likeStamp) likeStamp.style.opacity = '0';
    if (nopeStamp) nopeStamp.style.opacity = '0';
  };

  cardElement.addEventListener('pointerup', endDrag);
  cardElement.addEventListener('pointercancel', endDrag);

  cardElement.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openNovelDetailModal(novel);
    }
  });
}

function renderCandidate() {
  if (index >= queue.length) {
    const hasEvaluated = catalogue.some(
      (novel) => matchesFilters(novel, activeFilters) &&
        (shortlist.some((s) => s.id === novel.id) || skippedIds.includes(novel.id))
    );

    if (queue.length === 0 && !hasEvaluated) {
      candidateElement.innerHTML = `
        <div class="empty-state">
          <p class="eyebrow">NO MATCHES</p>
          <h2>No novels match your current filters.</h2>
        </div>`;
      return;
    }

    candidateElement.innerHTML = `
      <div class="empty-state">
        <p class="eyebrow">ALL CAUGHT UP</p>
        <h2>No more novels in this stack.</h2>
        <button type="button" id="restart">Restart session</button>
      </div>`;
    document.querySelector('#restart').addEventListener('click', () => {
      restartSession();
    });
    return;
  }

  const novel = queue[index];
  const nextNovel = queue[index + 1] ?? null;

  candidateElement.innerHTML = `
    <div class="swipe-deck">
      ${nextNovel ? buildSwipeCardHtml(nextNovel, false) : ''}
      ${buildSwipeCardHtml(novel, true)}
    </div>
    <div class="deck-actions">
      <button class="circle-btn skip-btn" type="button" id="skip" aria-label="Skip novel" title="Skip (Left Arrow)">
        <span aria-hidden="true">✕</span>
      </button>
      <button class="already-read-btn" type="button" id="already-read-btn" aria-label="Already read this novel" title="Already Read">
        <span aria-hidden="true">✓</span> Already Read
      </button>
      <button class="circle-btn like-btn" type="button" id="shortlist-action" aria-label="Shortlist novel" title="Shortlist (Right Arrow)">
        <span aria-hidden="true">♥</span>
      </button>
    </div>
    <p class="deck-shortcuts-hint">Drag card left/right or click card to read synopsis</p>
  `;

  const topCard = candidateElement.querySelector('.swipe-card.is-top');
  attachSwipeHandlers(topCard, novel);

  document.querySelector('#skip').addEventListener('click', () => triggerSwipeAnimation(topCard, 'SKIP'));
  document.querySelector('#already-read-btn').addEventListener('click', () => openRecommendModal(novel));
  document.querySelector('#shortlist-action').addEventListener('click', () => triggerSwipeAnimation(topCard, 'SHORTLIST'));
}

function renderShortlist() {
  shortlistElement.innerHTML = shortlist.map((novel, idx) => {
    const thumb = novel.coverUrl
      ? `<img class="shortlist-thumb" src="${escapeHtml(novel.coverUrl)}" alt="" loading="lazy" onerror="this.outerHTML='<div class=\\'shortlist-thumb-fallback\\'>NC</div>';" />`
      : `<div class="shortlist-thumb-fallback">NC</div>`;
    return `
      <li class="shortlist-item" data-shortlist-idx="${idx}" tabindex="0" role="button" aria-label="Read synopsis for ${escapeHtml(novel.title)}">
        ${thumb}
        <div class="shortlist-meta">
          <strong>${escapeHtml(novel.title)}</strong>
          <span>${escapeHtml(novel.author)}</span>
        </div>
      </li>`;
  }).join('');

  shortlistElement.querySelectorAll('.shortlist-item').forEach((item) => {
    const idx = Number(item.dataset.shortlistIdx);
    const novel = shortlist[idx];
    if (!novel) return;
    item.addEventListener('click', () => openNovelDetailModal(novel, { showActions: false }));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openNovelDetailModal(novel, { showActions: false });
      }
    });
  });

  shortlistEmptyElement.hidden = shortlist.length > 0;
  shortlistCountElement.textContent = shortlist.length;
  asideCountElement.textContent = shortlist.length;
}

function buildTasteGroupHtml(title, entries) {
  if (!entries.length) return '';
  const maxWeight = entries[0].weight || 1;
  const rows = entries.map((item) => {
    const pct = Math.max(12, Math.min(100, Math.round((item.weight / maxWeight) * 100)));
    return `
      <div class="taste-bar-row">
        <span class="taste-bar-label" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</span>
        <div class="taste-bar-track">
          <div class="taste-bar-fill" style="width: ${pct}%"></div>
        </div>
        <span class="taste-bar-score">+${item.weight.toFixed(1)}</span>
      </div>`;
  }).join('');

  return `
    <div class="taste-group">
      <h3 class="taste-group-title">${escapeHtml(title)}</h3>
      <div class="taste-bars">${rows}</div>
    </div>`;
}

function renderTasteProfile() {
  if (!tasteAnalyticsElement) return;

  const topGenres = Object.entries(userPreferences.genres || {})
    .filter(([_, w]) => w > 0)
    .map(([name, w]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), weight: w }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const topTags = Object.entries(userPreferences.tags || {})
    .filter(([_, w]) => w > 0)
    .map(([name, w]) => ({ name, weight: w }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const topAuthors = Object.entries(userPreferences.authors || {})
    .filter(([_, w]) => w > 0)
    .map(([name, w]) => ({ name, weight: w }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);

  const hasAny = topGenres.length > 0 || topTags.length > 0 || topAuthors.length > 0;

  if (!hasAny) {
    if (tasteEmptyElement) tasteEmptyElement.hidden = false;
    tasteAnalyticsElement.innerHTML = '';
  } else {
    if (tasteEmptyElement) tasteEmptyElement.hidden = true;
    tasteAnalyticsElement.innerHTML =
      buildTasteGroupHtml('Top Genres', topGenres) +
      buildTasteGroupHtml('Top Tags', topTags) +
      buildTasteGroupHtml('Favorite Authors', topAuthors);
  }
}

function updateFilterActiveDot() {
  if (!filterActiveDot) return;
  const hasFilter =
    (activeFilters.genres && activeFilters.genres.length > 0) ||
    (activeFilters.status && activeFilters.status !== 'all') ||
    (activeFilters.search && activeFilters.search.trim().length > 0);
  filterActiveDot.hidden = !hasFilter;
}

function render() {
  evaluatedCountElement.textContent = evaluatedCount;
  if (likeRateElement) {
    const rate = evaluatedCount > 0 ? Math.round((shortlist.length / evaluatedCount) * 100) : 0;
    likeRateElement.textContent = `${rate}%`;
  }
  updateFilterActiveDot();
  renderCandidate();
  renderShortlist();
  renderTasteProfile();
}

function saveUserData() {
  if (!activeUser) return;
  const userData = {
    shortlist: shortlist.map(({ id, title, author }) => ({ id, title, author })),
    evaluatedCount,
    skippedIds,
    readIds,
    filters: activeFilters,
    preferences: userPreferences,
    sortMode,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(storageKeyForUser(activeUser.id), JSON.stringify(userData));

  const cachedUser = (window.__usersList || []).find((u) => u.id === activeUser.id);
  if (cachedUser) {
    cachedUser.data = userData;
  }

  // Sync to backend SQLite database if server.py is running
  fetch('/api/save-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: activeUser.id,
      displayName: activeUser.displayName,
      email: activeUser.email,
      data: userData
    })
  }).catch(() => {});
}

function loadUserData(seedUser) {
  if (!activeUser) return null;

  const backendUser = (window.__usersList || []).find((u) => u.id === activeUser.id);
  if (backendUser?.data) return backendUser.data;

  const stored = localStorage.getItem(storageKeyForUser(activeUser.id));
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fall through
    }
  }

  return seedUser?.data ?? null;
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegister = mode === 'register';
  authTitle.textContent = isRegister ? 'Register' : 'Log in';
  authSubmit.textContent = isRegister ? 'Create account' : 'Log in';
  displayNameLabel.hidden = !isRegister;
  displayNameInput.hidden = !isRegister;
  displayNameInput.required = isRegister;
  authPassword.autocomplete = isRegister ? 'new-password' : 'current-password';
  loginTab.classList.toggle('active', !isRegister);
  registerTab.classList.toggle('active', isRegister);
  authError.textContent = '';
}

function showAuth() {
  authOverlay.classList.remove('hidden');
  authForm.reset();
  setAuthMode(authMode);
  authEmail.focus();
}

function switchTab(tabName) {
  const isProfile = tabName === 'profile';
  if (tabDiscover) {
    tabDiscover.classList.toggle('active', !isProfile);
    tabDiscover.setAttribute('aria-selected', String(!isProfile));
  }
  if (tabProfile) {
    tabProfile.classList.toggle('active', isProfile);
    tabProfile.setAttribute('aria-selected', String(isProfile));
  }
  if (discoverView) discoverView.hidden = isProfile;
  if (profileView) profileView.hidden = !isProfile;

  if (isProfile && filtersDrawer && !filtersDrawer.hidden) {
    filtersDrawer.hidden = true;
    if (searchToggleBtn) {
      searchToggleBtn.classList.remove('active');
      searchToggleBtn.setAttribute('aria-expanded', 'false');
    }
  }
}

if (tabDiscover) tabDiscover.addEventListener('click', () => switchTab('discover'));
if (tabProfile) tabProfile.addEventListener('click', () => switchTab('profile'));

if (searchToggleBtn && filtersDrawer) {
  searchToggleBtn.addEventListener('click', () => {
    const willOpen = filtersDrawer.hidden;
    filtersDrawer.hidden = !willOpen;
    searchToggleBtn.classList.toggle('active', willOpen);
    searchToggleBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      switchTab('discover');
      if (searchElement) searchElement.focus();
    }
  });
}

function hideAuth() {
  authOverlay.classList.add('hidden');
  if (accountName) accountName.textContent = activeUser.displayName;
  if (accountEmail) accountEmail.textContent = activeUser.email;
  if (profileAvatar && activeUser.displayName) {
    profileAvatar.textContent = activeUser.displayName.trim().charAt(0).toUpperCase() || 'U';
  }
}

async function loginUser(email, password) {
  if (window.__usingBackend) {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.success || !payload.user) {
      throw new Error(payload.error || 'Incorrect email or password.');
    }

    const loggedIn = payload.user;
    if (!window.__usersList) window.__usersList = [];
    const existingIdx = window.__usersList.findIndex((u) => u.id === loggedIn.id);
    if (existingIdx >= 0) {
      window.__usersList[existingIdx] = loggedIn;
    } else {
      window.__usersList.push(loggedIn);
    }

    activeUser = loggedIn;
    localStorage.setItem('novel-curator:active-user', loggedIn.id);
    return loggedIn.id === 'demo' ? loggedIn : null;
  }

  const seedDemo = window.__demoUser;
  const users = getStoredUsers();
  const backendUser = (window.__usersList || []).find((item) => item.email.toLowerCase() === email.toLowerCase());
  const user = email === 'demo@example.com'
    ? {
        id: 'demo',
        displayName: 'Demo User',
        email: 'demo@example.com',
        password: demoPasswordHash()
      }
    : (backendUser || users.find((item) => item.email.toLowerCase() === email.toLowerCase()));

  if (!user) throw new Error('Account not found. Please register first.');
  if (email === 'demo@example.com' && password !== 'demo') {
    throw new Error('The demo password is demo.');
  }
  if (email !== 'demo@example.com' && user.password && user.password !== password) {
    throw new Error('Incorrect email or password.');
  }

  activeUser = user;
  localStorage.setItem('novel-curator:active-user', user.id);
  return seedDemo;
}

async function registerUser(displayName, email, password) {
  const initialData = {
    shortlist: [],
    evaluatedCount: 0,
    skippedIds: [],
    filters: { genres: [], status: 'all', search: '' },
    preferences: { genres: {}, tags: {}, authors: {}, status: {} },
    sortMode: 'recommended',
    updatedAt: null
  };

  if (window.__usingBackend) {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: createUserId(email),
        displayName,
        email,
        password,
        data: initialData
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.success || !payload.user) {
      throw new Error(payload.error || 'Unable to register account.');
    }

    const createdUser = payload.user;
    if (!window.__usersList) window.__usersList = [];
    window.__usersList.push(createdUser);
    activeUser = createdUser;
    localStorage.setItem('novel-curator:active-user', createdUser.id);
    localStorage.setItem(storageKeyForUser(createdUser.id), JSON.stringify(initialData));
    return;
  }

  const allUsers = (window.__usersList && window.__usersList.length > 0)
    ? window.__usersList
    : getStoredUsers();

  if (allUsers.some((user) => user.email.toLowerCase() === email.toLowerCase()) ||
    email.toLowerCase() === 'demo@example.com') {
    throw new Error('This email is already registered.');
  }

  const user = {
    id: createUserId(email),
    displayName,
    email,
    password,
    data: initialData
  };

  if (!window.__usersList) window.__usersList = [];
  window.__usersList.push(user);

  const users = getStoredUsers().filter((u) => u.email.toLowerCase() !== email.toLowerCase());
  users.push(user);
  saveStoredUsers(users);

  activeUser = user;
  localStorage.setItem('novel-curator:active-user', user.id);
  localStorage.setItem(storageKeyForUser(user.id), JSON.stringify(initialData));
}

loginTab.addEventListener('click', () => setAuthMode('login'));
registerTab.addEventListener('click', () => setAuthMode('register'));

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authError.textContent = '';

  const email = authEmail.value.trim();
  const password = authPassword.value;
  const displayName = displayNameInput.value.trim();

  try {
    if (authMode === 'register') {
      if (!displayName) throw new Error('Please enter a display name.');
      await registerUser(displayName, email, password);
      window.__demoUser = null;
    } else {
      const seedDemo = await loginUser(email, password);
      window.__demoUser = seedDemo;
    }

    hideAuth();
    startUserSession();
  } catch (error) {
    authError.textContent = error.message;
  }
});

logoutButton.addEventListener('click', () => {
  activeUser = null;
  localStorage.removeItem('novel-curator:active-user');
  switchTab('discover');
  authMode = 'login';
  queue = [];
  shortlist = [];
  skippedIds = [];
  readIds = [];
  userPreferences = { genres: {}, tags: {}, authors: {}, status: {} };
  sortMode = 'recommended';
  evaluatedCount = 0;
  activeFilters = { genres: [], status: 'all', search: '' };
  syncFilterInputs(activeFilters);
  updateFilterActiveDot();
  candidateElement.innerHTML = '';
  shortlistElement.innerHTML = '';
  shortlistEmptyElement.hidden = false;
  evaluatedCountElement.textContent = '0';
  shortlistCountElement.textContent = '0';
  asideCountElement.textContent = '0';
  if (likeRateElement) likeRateElement.textContent = '0%';
  renderTasteProfile();
  showAuth();
});

function applyFilters() {
  const filters = {
    genres: genreElement.value === 'ALL' ? [] : [genreElement.value],
    status: statusElement.value,
    search: searchElement.value
  };
  initializeSession(filters);
  saveUserData();
}

document.querySelector('#filters').addEventListener('submit', (event) => {
  event.preventDefault();
  applyFilters();
});

genreElement.addEventListener('change', applyFilters);
statusElement.addEventListener('change', applyFilters);
searchElement.addEventListener('input', applyFilters);

if (sortModeElement) {
  sortModeElement.addEventListener('change', () => {
    sortMode = sortModeElement.value;
    initializeSession(activeFilters);
    saveUserData();
  });
}

if (resetTastesButton) {
  resetTastesButton.addEventListener('click', () => {
    userPreferences = { genres: {}, tags: {}, authors: {}, status: {} };
    initializeSession(activeFilters);
    saveUserData();
  });
}

function startUserSession() {
  const seedUser = window.__demoUser;
  const savedData = loadUserData(seedUser);
  const savedFilters = savedData?.filters ?? { genres: [], status: 'all', search: '' };

  shortlist = Array.isArray(savedData?.shortlist)
    ? savedData.shortlist
        .map((item) => catalogue.find((novel) => novel.id === item.id) || normalizeNovel(item))
        .filter(Boolean)
    : [];

  skippedIds = Array.isArray(savedData?.skippedIds)
    ? savedData.skippedIds.filter((id) => typeof id === 'string')
    : [];

  readIds = Array.isArray(savedData?.readIds)
    ? savedData.readIds.filter((id) => typeof id === 'string')
    : [];

  userPreferences = (savedData?.preferences && typeof savedData.preferences === 'object')
    ? savedData.preferences
    : { genres: {}, tags: {}, authors: {}, status: {} };

  sortMode = savedData?.sortMode ?? 'recommended';

  evaluatedCount = Number.isInteger(savedData?.evaluatedCount)
    ? savedData.evaluatedCount
    : (shortlist.length + skippedIds.length + readIds.length);

  activeFilters = savedFilters;
  syncFilterInputs(savedFilters);
  initializeSession(savedFilters);
}

async function loadInitialUsers() {
  try {
    const apiResponse = await fetch('/api/users');
    if (apiResponse.ok) {
      window.__usingBackend = true;
      return await apiResponse.json();
    }
  } catch {
    // Fallback to static JSON when backend server is not running
  }

  window.__usingBackend = false;
  const usersResponse = await fetch('./data/users.json');
  if (!usersResponse.ok) throw new Error(`Unable to load user data: ${usersResponse.status}`);
  return await usersResponse.json();
}

async function loadNovelLikes() {
  try {
    const res = await fetch('/api/novel-likes');
    if (res.ok) {
      const payload = await res.json();
      if (payload && typeof payload.likes === 'object' && payload.likes !== null) {
        return payload.likes;
      }
    }
  } catch {
    // Fallback to localStorage when backend is not running
  }
  return getStoredLikes();
}

Promise.all([
  fetch('./data/novels.json'),
  loadInitialUsers(),
  loadNovelLikes()
])
  .then(async ([catalogueResponse, usersData, initialLikes]) => {
    if (!catalogueResponse.ok) throw new Error(`Unable to load catalog: ${catalogueResponse.status}`);

    const rawCatalogue = await catalogueResponse.json();
    if (!Array.isArray(rawCatalogue)) throw new Error('The catalog is invalid.');
    if (!Array.isArray(usersData.users)) throw new Error('User data is invalid.');

    novelLikes = initialLikes || {};

    catalogue = rawCatalogue
      .filter((item) => typeof item === 'object' && item !== null)
      .map(normalizeNovel);

    const genres = [...new Set(catalogue.flatMap((novel) => novel.genres))].sort();
    genreElement.insertAdjacentHTML('beforeend', genres.map((genre) =>
      `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`
    ).join(''));

    window.__usersList = usersData.users;
    window.__demoUser = usersData.users.find((user) => user.id === 'demo') ?? null;

    // Purge phantom accounts from localStorage so it stays in sync with data/users.json
    saveStoredUsers(usersData.users.filter((u) => u.id !== 'demo'));

    const activeUserId = localStorage.getItem('novel-curator:active-user');
    const userInDb = usersData.users.find((u) => u.id === activeUserId);
    if (activeUserId && !userInDb && activeUserId !== 'demo') {
      localStorage.removeItem('novel-curator:active-user');
    }

    if (activeUserId === 'demo') {
      activeUser = {
        id: 'demo',
        displayName: 'Demo User',
        email: 'demo@example.com'
      };
      hideAuth();
      startUserSession();
      return;
    }

    const storedUser = getStoredUsers().find((user) => user.id === activeUserId);
    if (storedUser) {
      activeUser = storedUser;
      window.__demoUser = null;
      hideAuth();
      startUserSession();
      return;
    }

    showAuth();
  })
  .catch((error) => {
    candidateElement.innerHTML = `
      <div class="empty-state">
        <p class="eyebrow">DATA ERROR</p>
        <h2>Unable to load data.</h2>
        <p class="muted">${escapeHtml(error.message)}</p>
      </div>`;
  });
