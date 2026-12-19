import { eligible, supportedLanguage } from './study/client.mjs';
import {
  applyPreferenceUpdate,
  canRestoreUndo,
  classifyEmptyState,
  cloneFilters,
  clonePreferences,
  createUndoSnapshot,
  emptyFilters,
  explainNovel,
  formatNovelStatus as formatStatusLabel,
  normalizeFilters,
  normalizeStoredRatings,
  resolveReadRating,
  scoreNovel
} from './discovery.mjs';
import { installStudy } from './study-ui.mjs';

const candidateElement = document.querySelector('#candidate');
const shortlistElement = document.querySelector('#shortlist');
const shortlistEmptyElement = document.querySelector('#shortlist-empty');
const evaluatedCountElement = document.querySelector('#evaluated-count');
const shortlistCountElement = document.querySelector('#shortlist-count');
const asideCountElement = document.querySelector('#aside-count');
const skippedCountElement = document.querySelector('#skipped-count');
const shortlistRateElement = document.querySelector('#shortlist-rate');
const genreElement = document.querySelector('#genre');
const languageElement = document.querySelector('#language');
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
const detailModal = document.querySelector('#detail-modal');
const detailModalImg = document.querySelector('#detail-modal-img');
const detailModalTitle = document.querySelector('#detail-modal-title');
const detailModalAuthor = document.querySelector('#detail-modal-author');
const detailModalMatch = document.querySelector('#detail-modal-match');
const detailModalReason = document.querySelector('#detail-modal-reason');
const detailModalBadges = document.querySelector('#detail-modal-badges');
const detailModalSynopsis = document.querySelector('#detail-modal-synopsis');
const detailModalActions = document.querySelector('#detail-modal-actions');
const detailModalBody = document.querySelector('#detail-modal-body');
const detailLabelDisclosure = document.querySelector('#detail-label-disclosure');
const detailModalBackdrop = document.querySelector('#detail-modal-backdrop');
const detailModalCloseBtn = document.querySelector('#detail-modal-close-btn');
const detailSkipBtn = document.querySelector('#detail-skip-btn');
const detailReadBtn = document.querySelector('#detail-read-btn');
const detailLikeBtn = document.querySelector('#detail-like-btn');
const recommendDialog = document.querySelector('#recommend-dialog');
const recommendNovelName = document.querySelector('#recommend-novel-name');
const discoverLayout = document.querySelector('#discover-layout');
const sideInfoPanel = document.querySelector('#side-info-panel');
const sideInfoBody = document.querySelector('#side-info-body');
const sideInfoClose = document.querySelector('#side-info-close');
const sideLabelDisclosure = document.querySelector('#side-label-disclosure');
const desktopSidePanelsQuery = window.matchMedia('(min-width: 1120px)');

let isAnimatingDecision = false;
let detailNovelId = null;
let detailTrigger = null;
let pendingReadId = null;
let sidePanelsOpen = false;
let sidePanelsDismissed = false;
let sideNovelId = null;

function novelLabels(novel) {
  const tags = novel.tags.filter((label) => !novel.genres.includes(label));
  return {
    preview: [...novel.genres.slice(0, 2), ...tags.slice(0, 2)],
    extra: [...novel.genres.slice(2), ...tags.slice(2)]
  };
}

function formatNovelStatus(status) {
  return formatStatusLabel(status);
}

function statusVariantClass(status) {
  const key = String(status || '').trim().toLowerCase();
  if (key === 'completed' || key === 'complete') return 'status--completed';
  if (key === 'ongoing') return 'status--ongoing';
  if (key === 'hiatus') return 'status--hiatus';
  if (key === 'cancelled' || key === 'canceled' || key === 'dropped' || key === 'axed') return 'status--cancelled';
  return '';
}

function previewSynopsisSentence(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return { text: '', truncated: false };
  const sentenceMatch = clean.match(/^.*?[.!?](?=\s|$)/);
  let preview = sentenceMatch ? sentenceMatch[0] : clean;
  let truncated = preview.length < clean.length;
  const maxLength = 96;
  if (preview.length > maxLength) {
    const cut = preview.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(' ');
    preview = (lastSpace > 45 ? cut.slice(0, lastSpace) : cut).replace(/[,;:.\s-]+$/, '');
    truncated = true;
  } else if (truncated) {
    preview = preview.replace(/[.!?]+$/, '');
  }
  return { text: preview, truncated };
}

function renderNovelDestinations(container, novel) {
  container.replaceChildren();
  const destinations = [
    [novel.sourceUrl, novel.sourceUrl ? 'Novel information on ' + new URL(novel.sourceUrl).hostname : ''],
    [novel.readingUrl, 'Start Reading']
  ];
  if (!catalogueVersion.startsWith('SYNTHETIC')) {
    for (const [url, label] of destinations) {
      if (!url) continue;
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      container.append(link);
    }
  }
}

function populateSideInfo(novel, expandLabels = false) {
  if (!sideInfoPanel || !novel) return;
  const explanation = explainNovel(calculateNovelScore(novel), sortMode, { compact: true });
  document.querySelector('#side-info-match').textContent = explanation.label;
  document.querySelector('#side-info-title').textContent = novel.title;
  document.querySelector('#side-info-author').textContent = novel.author;
  document.querySelector('#side-info-synopsis').textContent = novel.synopsis;

  const reasonEl = document.querySelector('#side-info-reason');
  reasonEl.textContent = explanation.text;
  reasonEl.hidden = !explanation.text;

  const statusClass = statusVariantClass(novel.status);
  const facts = [formatNovelStatus(novel.status)];
  if (Number.isFinite(novel.rating)) {
    const votes = Number.isInteger(novel.ratingCount) ? ' (' + novel.ratingCount.toLocaleString('en') + ' ratings)' : '';
    facts.push(novel.rating + ' / 5' + votes);
  }
  if (Number.isInteger(novel.chapterCount)) facts.push(novel.chapterCount.toLocaleString('en') + ' chapters');
  document.querySelector('#side-info-badges').innerHTML = facts
    .filter(Boolean)
    .map((fact, idx) => `<span class="badge status${idx === 0 && statusClass ? ' ' + statusClass : ''}">${escapeHtml(fact)}</span>`)
    .join('');

  const { preview, extra } = novelLabels(novel);
  const badges = (labels, primary = false) => labels
    .map((label) => `<span class="badge${primary ? ' primary' : ''}">${escapeHtml(label)}</span>`)
    .join('');
  document.querySelector('#side-label-preview').innerHTML = badges(preview, true);
  document.querySelector('#side-extra-labels').innerHTML = badges(extra);
  document.querySelector('#side-more-label').textContent = 'Show ' + extra.length + ' more';
  sideLabelDisclosure.hidden = extra.length === 0;
  sideLabelDisclosure.open = expandLabels && extra.length > 0;

  renderNovelDestinations(document.querySelector('#side-info-destinations'), novel);
  sideInfoBody.scrollTop = 0;
}

function openSidePanels(novel, options = {}) {
  if (!discoverLayout || !sideInfoPanel || !novel) return;
  const { expandLabels = false, toggle = false } = options;
  if (toggle && sidePanelsOpen && sideNovelId === novel.id) {
    closeSidePanels({ manual: true });
    return;
  }
  sidePanelsOpen = true;
  sidePanelsDismissed = false;
  sideNovelId = novel.id;
  populateSideInfo(novel, expandLabels);
  discoverLayout.classList.add('panels-open');
  sideInfoPanel.setAttribute('aria-hidden', 'false');

  if (expandLabels && !sideLabelDisclosure.hidden) {
    const summary = sideLabelDisclosure.querySelector('summary');
    summary?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    summary?.focus({ preventScroll: true });
  }
}

function closeSidePanels(options = {}) {
  if (!discoverLayout || !sideInfoPanel) return;
  if (options.manual) sidePanelsDismissed = true;
  sidePanelsOpen = false;
  sideNovelId = null;
  discoverLayout.classList.remove('panels-open');
  sideInfoPanel.setAttribute('aria-hidden', 'true');
}

function openNovelDetail(novel, options = {}) {
  if (!novel) return;
  const useSidePanels = desktopSidePanelsQuery.matches && options.showActions !== false && profileView.hidden;
  if (useSidePanels) {
    openSidePanels(novel, options);
  } else {
    openNovelDetailModal(novel, options);
  }
}

sideInfoClose?.addEventListener('click', () => closeSidePanels({ manual: true }));

function openNovelDetailModal(novel, options = {}) {
  if (!detailModal || !novel) return;
  const { showActions = true, expandLabels = false } = options;
  const explanation = explainNovel(calculateNovelScore(novel), sortMode);
  detailNovelId = novel.id;
  detailTrigger = document.activeElement;

  if (novel.coverUrl) {
    detailModalImg.src = novel.coverUrl;
    detailModalImg.alt = novel.title;
  } else {
    detailModalImg.src = '';
    detailModalImg.alt = '';
  }

  detailModalMatch.textContent = explanation.label;
  detailModalTitle.textContent = novel.title;
  detailModalAuthor.textContent = novel.author;
  detailModalSynopsis.textContent = novel.synopsis;

  detailModalReason.textContent = explanation.text;
  detailModalReason.hidden = !explanation.text;

  const statusClass = statusVariantClass(novel.status);
  const facts = [formatNovelStatus(novel.status)];
  if (Number.isFinite(novel.rating)) {
    const votes = Number.isInteger(novel.ratingCount) ? ' (' + novel.ratingCount.toLocaleString('en') + ' ratings)' : '';
    facts.push(novel.rating + ' / 5' + votes);
  }
  if (Number.isInteger(novel.chapterCount)) facts.push(novel.chapterCount.toLocaleString('en') + ' chapters');
  const statusBadges = facts
    .filter(Boolean)
    .map((fact, idx) => `<span class="badge status${idx === 0 && statusClass ? ' ' + statusClass : ''}">${escapeHtml(fact)}</span>`)
    .join('');
  detailModalBadges.innerHTML = statusBadges;
  const { preview, extra } = novelLabels(novel);
  const badges = (labels, primary = false) => labels.map((label) =>
    `<span class="badge${primary ? ' primary' : ''}">${escapeHtml(label)}</span>`).join('');
  document.querySelector('#detail-label-preview').innerHTML = badges(preview, true);
  document.querySelector('#detail-extra-labels').innerHTML = badges(extra);
  document.querySelector('#detail-more-label').textContent = 'Show ' + extra.length + ' more';
  detailLabelDisclosure.hidden = extra.length === 0;
  detailLabelDisclosure.open = expandLabels && extra.length > 0;
  renderNovelDestinations(document.querySelector('#detail-destinations'), novel);

  if (detailModalActions) {
    detailModalActions.hidden = !showActions;
  }

  detailModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  detailModalBody.scrollTop = 0;
  if (detailLabelDisclosure.open) detailLabelDisclosure.querySelector('summary').focus();
  else detailModalCloseBtn.focus({ preventScroll: true });
}

function closeNovelDetailModal() {
  if (!detailModal) return;
  detailModal.classList.add('hidden');
  detailModalImg.src = '';
  document.body.style.overflow = '';
  detailNovelId = null;
  detailTrigger?.focus({ preventScroll: true });
  detailTrigger = null;
}

if (detailModalBackdrop) detailModalBackdrop.addEventListener('click', closeNovelDetailModal);
if (detailModalCloseBtn) detailModalCloseBtn.addEventListener('click', closeNovelDetailModal);

function decideFromDetail(action) {
  const isCurrent = queue[index]?.id === detailNovelId;
  closeNovelDetailModal();
  if (isAnimatingDecision || !isCurrent) return;
  triggerSwipeAnimation(candidateElement.querySelector('.swipe-card.is-top'), action);
}

function openRecommendationPrompt(novel) {
  if (isAnimatingDecision || recommendDialog.open || !novel || queue[index]?.id !== novel.id) return;
  pendingReadId = novel.id;
  recommendNovelName.textContent = novel.title;
  recommendDialog.showModal();
}

detailSkipBtn.addEventListener('click', () => decideFromDetail('SKIP'));
detailReadBtn.addEventListener('click', () => {
  if (queue[index]?.id === detailNovelId) openRecommendationPrompt(queue[index]);
});
detailLikeBtn.addEventListener('click', () => decideFromDetail('SHORTLIST'));

recommendDialog.addEventListener('submit', (event) => {
  event.preventDefault();
  const choice = event.submitter?.value;
  const isCurrent = queue[index]?.id === pendingReadId;
  pendingReadId = null;
  recommendDialog.close();
  const resolved = resolveReadRating(choice);
  if (isAnimatingDecision || !isCurrent || !resolved) return;
  if (!detailModal.classList.contains('hidden')) closeNovelDetailModal();
  submitDecision('READ', choice);
});

window.addEventListener('keydown', (e) => {
  if (recommendDialog.open || document.querySelector('#study-dialog').open) return;
  if (e.key === 'Escape' && detailModal && !detailModal.classList.contains('hidden')) {
    closeNovelDetailModal();
    return;
  }
  if (e.key === 'Escape' && sidePanelsOpen && profileView.hidden) {
    closeSidePanels({ manual: true });
    return;
  }

  const isTyping = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  const modalOpen = detailModal && !detailModal.classList.contains('hidden');
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isTyping && !modalOpen && profileView.hidden) {
    if (canRestoreUndo(latestUndo, activeFilters, sortMode) && !isAnimatingDecision) {
      e.preventDefault();
      performUndo();
    }
    return;
  }
  if (isTyping || modalOpen || !profileView.hidden || isAnimatingDecision || index >= queue.length) return;

  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !isTyping && !studyOpen && !modalOpen && profileView.hidden) {
    if (canRestoreUndo(latestUndo, activeFilters, sortMode) && !isAnimatingDecision) {
      e.preventDefault();
      performUndo();
    }
    return;
  }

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
let ratings = {};
let userPreferences = {
  genres: {},
  tags: {},
  authors: {},
  status: {}
};
let sortMode = 'recommended';
let index = 0;
let evaluatedCount = 0;
let activeFilters = emptyFilters();
let catalogueVersion = null;
let replaying = false;
let stagedFilterState = null;
let latestUndo = null;

function invalidateUndo() {
  latestUndo = null;
}
const productKey = 'nc.product.v1';
const study = installStudy({
  getShortlist: () => shortlist.map((novel) => novel.id),
  getNovel: (id) => catalogue.find((novel) => novel.id === id),
  getCatalogueVersion: () => catalogueVersion
});

function secureUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // An absent destination has no link.
  }
  return null;
}

function normalizeNovel(novel, localCatalogue) {
  if (!novel || typeof novel.id !== 'string' || !novel.id.trim()) {
    throw new Error('The catalogue contains a novel without a stable ID.');
  }
  const labels = (values) => [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  return {
    ...novel,
    author: novel.author || '',
    status: novel.status || '',
    genres: labels(novel.genres),
    tags: labels(novel.tags),
    coverUrl: secureUrl(novel.coverUrl),
    sourceUrl: secureUrl(novel.sourceUrl),
    readingUrl: secureUrl(novel.readingUrl)
  };
}

function escapeHtml(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML.replaceAll('"', '&quot;');
}

function calculateNovelScore(novel) {
  if (!userPreferences) {
    userPreferences = { genres: {}, tags: {}, authors: {}, status: {} };
  }
  return scoreNovel(novel, userPreferences, activeFilters, sortMode);
}

function updateUserPreferences(novel, action, multiplier = 1) {
  userPreferences = applyPreferenceUpdate(userPreferences, novel, action, multiplier);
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

  if (!eligible(novel, filters)) return false;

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
  genreElement.value = filters.preferredGenre;
  document.querySelector('#preferred-tag').value = filters.preferredTag;
  languageElement.value = filters.language;
  document.querySelector('#hard-genre').value = filters.hardGenres[0] || '';
  document.querySelector('#hard-tag').value = filters.hardTags[0] || '';
  document.querySelector('#soft-genre').value = filters.softGenres[0] || '';
  document.querySelector('#soft-tag').value = filters.softTags[0] || '';
  statusElement.value = filters.status ?? 'all';
  searchElement.value = filters.search ?? '';
  if (sortModeElement) sortModeElement.value = sortMode;
}

function initializeSession(filters, replay = false) {
  invalidateUndo();
  replaying = replay;
  activeFilters = filters;
  const shortlistedIds = new Set(shortlist.map((novel) => novel.id));
  const skippedSet = new Set(skippedIds);
  const readSet = new Set(readIds);

  const matched = catalogue.filter((novel) => {
    if (shortlistedIds.has(novel.id)) return false;
    if (skippedSet.has(novel.id) !== replay) return false;
    if (readSet.has(novel.id)) return false;
    return matchesFilters(novel, filters);
  });

  queue = sortCandidateQueue(matched);
  index = 0;
  render();
}

function submitDecision(action, rating = 'unrated') {
  if (index >= queue.length) return;

  const currentNovel = queue[index];
  const snapshot = createUndoSnapshot({
    novelId: currentNovel.id,
    action,
    queueIds: queue.map((novel) => novel.id),
    index,
    replaying,
    evaluatedCount,
    shortlistIds: shortlist.map((novel) => novel.id),
    readIds,
    skippedIds,
    ratings,
    userPreferences,
    filters: activeFilters,
    sortMode
  });
  let added = false;
  if (action === 'SHORTLIST' && !shortlist.some((item) => item.id === currentNovel.id)) {
    shortlist.push(currentNovel);
    updateUserPreferences(currentNovel, action);
    added = true;
  } else if (action === 'SKIP' && !skippedIds.includes(currentNovel.id)) {
    skippedIds.push(currentNovel.id);
    updateUserPreferences(currentNovel, action);
  } else if (action === 'READ' && !readIds.includes(currentNovel.id)) {
    const resolved = resolveReadRating(rating);
    if (!resolved) return;
    readIds.push(currentNovel.id);
    if (resolved.storedRating) {
      Object.defineProperty(ratings, currentNovel.id, {
        value: resolved.storedRating, enumerable: true, configurable: true, writable: true
      });
    }
    if (resolved.preferenceAction) {
      updateUserPreferences(currentNovel, resolved.preferenceAction, resolved.multiplier);
    }
  }

  latestUndo = snapshot;
  evaluatedCount += 1;
  index += 1;
  if (sortMode === 'recommended' && index < queue.length) {
    queue = queue.slice(0, index).concat(sortCandidateQueue(queue.slice(index)));
  }

  const saved = saveProduct();
  if (added && saved) study.recordShortlist(currentNovel.id);
  render();
}

function performUndo() {
  if (isAnimatingDecision) return;
  if (!canRestoreUndo(latestUndo, activeFilters, sortMode)) {
    invalidateUndo();
    render();
    return;
  }
  const snapshot = latestUndo;
  latestUndo = null;

  const byId = new Map(catalogue.map((novel) => [novel.id, novel]));
  shortlist = snapshot.shortlistIds.map((id) => byId.get(id)).filter(Boolean);
  readIds = [...snapshot.readIds];
  skippedIds = [...snapshot.skippedIds];
  ratings = { ...snapshot.ratings };
  userPreferences = clonePreferences(snapshot.userPreferences);
  evaluatedCount = snapshot.evaluatedCount;
  replaying = snapshot.replaying;
  queue = snapshot.queueIds.map((id) => byId.get(id)).filter(Boolean);
  index = Math.min(snapshot.index, queue.length);

  saveProduct();
  if (snapshot.action === 'SHORTLIST') {
    study.undoShortlist(snapshot.novelId);
  }
  render();
}

function buildSwipeCardHtml(novel, isTop) {
  const { preview, extra } = novelLabels(novel);
  const tagPills = preview.map((label) =>
    `<span class="card-tag-pill">${escapeHtml(label)}</span>`
  ).join('');
  const statusClass = statusVariantClass(novel.status);
  const status = novel.status
    ? `<span class="card-meta-pill card-status${statusClass ? ' ' + statusClass : ''}">${escapeHtml(formatNovelStatus(novel.status))}</span>`
    : '<span></span>';
  const rating = Number.isFinite(novel.rating)
    ? `<span class="card-meta-pill card-rating" role="img" aria-label="${novel.rating} out of 5 stars">
        <span aria-hidden="true">★ ${novel.rating} / 5</span>
      </span>`
    : '';
  const more = isTop && extra.length
    ? `<button type="button" class="card-label-more" aria-haspopup="dialog">Show ${extra.length} more</button>`
    : '';
  const synopsisPreview = previewSynopsisSentence(novel.synopsis);
  const synopsisHtml = synopsisPreview.text
    ? `<p class="card-synopsis"><span>${escapeHtml(synopsisPreview.text)}</span>${
        isTop && synopsisPreview.truncated
          ? ' <button type="button" class="card-read-more">... read more</button>'
          : ''
      }</p>`
    : '';

  const coverHtml = novel.coverUrl
    ? `<img class="page-cover-backdrop" src="${escapeHtml(novel.coverUrl)}" alt="" aria-hidden="true" draggable="false" onerror="this.remove();" /><img class="swipe-card-bg" src="${escapeHtml(novel.coverUrl)}" alt="${escapeHtml(novel.title)}" draggable="false" onerror="this.parentElement.querySelector('.page-cover-backdrop')?.remove();this.outerHTML='<div class=\\'swipe-card-placeholder\\'><span class=\\'cover-mark\\'>NC</span></div>';" />`
    : `<div class="swipe-card-placeholder"><span class="cover-mark">NC</span></div>`;

  return `
    <article class="swipe-card ${isTop ? 'is-top' : 'is-next'}" ${isTop ? 'tabindex="0" aria-label="' + escapeHtml(novel.title) + ' — view synopsis"' : 'aria-hidden="true"'}>
      ${isTop ? `
        <div class="swipe-stamp like">SAVED</div>
        <div class="swipe-stamp nope">TORN</div>
        <div class="page-back-sheen" aria-hidden="true"></div>
      ` : ''}
      <div class="page-header">
        ${status}
        ${rating}
      </div>
      <div class="page-cover-frame">
        ${coverHtml}
      </div>
      <div class="swipe-card-info">
        <h2 class="swipe-card-title">${escapeHtml(novel.title)}</h2>
        <p class="swipe-card-author">${escapeHtml(novel.author)}</p>
        ${synopsisHtml}
        <div class="swipe-card-tags">${tagPills}${more}</div>
      </div>
    </article>`;
}

function triggerSwipeAnimation(cardElement, action, flipState = null) {
  if (isAnimatingDecision) return;
  if (!cardElement) {
    submitDecision(action);
    return;
  }

  const animatedNovel = queue[index];
  isAnimatingDecision = true;
  const isLike = action === 'SHORTLIST';
  const likeStamp = cardElement.querySelector('.swipe-stamp.like');
  const nopeStamp = cardElement.querySelector('.swipe-stamp.nope');

  cardElement.classList.remove('is-animating');

  if (isLike) {
    const startAngle = flipState ? Math.max(0, Math.min(132, flipState.angle)) : 0;
    const startTilt = flipState ? flipState.tilt : 0;
    const startShade = flipState ? flipState.shade : 1;
    const duration = Math.max(220, Math.round(480 * (1 - startAngle / 185)));

    cardElement.style.setProperty('--flip-start-angle', `${startAngle.toFixed(1)}deg`);
    cardElement.style.setProperty('--flip-start-tilt', `-${startTilt.toFixed(2)}deg`);
    cardElement.style.setProperty('--flip-start-shade', startShade.toFixed(2));
    cardElement.style.setProperty('--flip-duration', `${duration}ms`);
    cardElement.style.transformOrigin = 'right center';
    cardElement.style.transform = '';
    cardElement.style.filter = '';
    cardElement.classList.toggle('is-past-mid', startAngle >= 88);

    if (likeStamp) likeStamp.style.opacity = '1';
    if (nopeStamp) nopeStamp.style.opacity = '0';
    void cardElement.offsetWidth;
    cardElement.classList.add('flip-page');
    setTimeout(() => {
      isAnimatingDecision = false;
      if (queue[index] === animatedNovel) submitDecision(action);
    }, duration + 10);
    return;
  }

  cardElement.style.transform = '';
  cardElement.style.filter = '';
  cardElement.classList.remove('is-past-mid');

  // SKIP: tear the page along the jagged binding line into a stub + falling sheet
  if (nopeStamp) nopeStamp.style.opacity = '1';
  if (likeStamp) likeStamp.style.opacity = '0';
  const pagesHost = cardElement.parentElement;
  if (!pagesHost) {
    isAnimatingDecision = false;
    submitDecision(action);
    return;
  }

  const makeClone = (cls) => {
    const clone = cardElement.cloneNode(true);
    clone.classList.remove('is-top');
    clone.classList.add(cls);
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('tabindex');
    return clone;
  };

  const stub = makeClone('tear-stub');
  const piece = makeClone('tear-piece');
  cardElement.classList.add('is-tearing-hidden');
  pagesHost.append(stub, piece);

  setTimeout(() => {
    stub.remove();
    piece.remove();
    isAnimatingDecision = false;
    if (queue[index] === animatedNovel) submitDecision(action);
  }, 450);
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
  let currentFlip = null;

  cardElement.addEventListener('pointerdown', (e) => {
    if (isAnimatingDecision || e.button > 0 || e.target.closest('button')) return;
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    currentX = 0;
    movedDistance = 0;
    currentFlip = null;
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

    if (dx > 0) {
      // Smooth continuous 3D page turn proportional to drag distance
      const cardWidth = cardElement.offsetWidth || 380;
      const angle = Math.min(132, (dx / Math.max(165, cardWidth * 0.58)) * 90);
      const tilt = Math.min(4, angle * 0.032);
      const shade = Math.max(0.74, 1 - (angle / 132) * 0.26);
      currentFlip = { angle, tilt, shade };
      cardElement.style.transformOrigin = 'right center';
      cardElement.style.transform = `rotateY(${angle}deg) skewY(-${tilt}deg)`;
      cardElement.style.filter = `brightness(${shade})`;
      cardElement.classList.toggle('is-past-mid', angle >= 88);
    } else {
      // Gently pull loose toward the left as if tearing to skip
      currentFlip = null;
      const rotate = Math.max(-10, dx * 0.045);
      const drop = Math.min(28, Math.abs(dx) * 0.14);
      cardElement.style.transformOrigin = 'right top';
      cardElement.style.transform = `translate(${dx * 0.35}px, ${drop + dy * 0.12}px) rotate(${rotate}deg)`;
      cardElement.style.filter = '';
      cardElement.classList.remove('is-past-mid');
    }

    const progress = Math.min(1, Math.abs(dx) / 100);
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
      cardElement.style.filter = '';
      cardElement.classList.remove('is-past-mid');
      currentFlip = null;
      if (likeStamp) likeStamp.style.opacity = '0';
      if (nopeStamp) nopeStamp.style.opacity = '0';
      openNovelDetail(novel, { toggle: true });
      return;
    }

    if (Math.abs(currentX) >= 95) {
      const action = currentX > 0 ? 'SHORTLIST' : 'SKIP';
      const flipSnapshot = action === 'SHORTLIST' ? currentFlip : null;
      currentFlip = null;
      triggerSwipeAnimation(cardElement, action, flipSnapshot);
      return;
    }

    currentFlip = null;
    cardElement.classList.add('is-animating');
    cardElement.style.transform = '';
    cardElement.style.filter = '';
    cardElement.classList.remove('is-past-mid');
    if (likeStamp) likeStamp.style.opacity = '0';
    if (nopeStamp) nopeStamp.style.opacity = '0';
  };

  cardElement.addEventListener('pointerup', endDrag);
  cardElement.addEventListener('pointercancel', endDrag);

  cardElement.addEventListener('keydown', (e) => {
    if (e.target === cardElement && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openNovelDetail(novel, { toggle: true });
    }
  });
}

function renderCandidate() {
  if (index >= queue.length) {
    if (sidePanelsOpen) closeSidePanels();
    const emptyState = classifyEmptyState({
      catalogue,
      shortlistIds: shortlist.map((novel) => novel.id),
      readIds,
      skippedIds,
      filters: activeFilters,
      matchesFilters,
      replaying
    });

    candidateElement.innerHTML = `
      <div class="empty-state">
        <h2>${escapeHtml(emptyState.title)}</h2>
        <p class="empty-state-message">${escapeHtml(emptyState.message)}</p>
        <div class="empty-state-actions">
          ${canRestoreUndo(latestUndo, activeFilters, sortMode) ? '<button type="button" id="undo-action" class="secondary-action">Undo last decision</button>' : ''}
          ${emptyState.mayReplay ? '<button type="button" id="restart">Revisit skipped novels</button>' : ''}
          ${replaying ? '<button type="button" id="exit-replay" class="secondary-action">Return from replay</button>' : ''}
          <button type="button" id="edit-preferences" class="secondary-action">Edit preferences</button>
        </div>
      </div>`;
    document.querySelector('#undo-action')?.addEventListener('click', performUndo);
    document.querySelector('#restart')?.addEventListener('click', () => initializeSession(activeFilters, true));
    document.querySelector('#exit-replay')?.addEventListener('click', () => initializeSession(activeFilters, false));
    document.querySelector('#edit-preferences')?.addEventListener('click', openStagedFilterEditor);
    return;
  }

  const novel = queue[index];
  const nextNovel = queue[index + 1] || null;
  candidateElement.innerHTML = `
    ${replaying ? `
      <div class="replay-banner" role="status">
        <span>Revisiting skipped novels</span>
        <button type="button" id="exit-replay" class="replay-exit-btn">Return from replay</button>
      </div>
    ` : ''}
    <div class="swipe-deck">
      <div class="swipe-deck-pages">
        ${nextNovel ? buildSwipeCardHtml(nextNovel, false, index + 2) : ''}
        ${buildSwipeCardHtml(novel, true, index + 1)}
      </div>
    </div>
    <div class="deck-actions">
      <button class="circle-btn skip-btn" type="button" id="skip" aria-label="Skip novel (tear page)" title="Skip · Tear page (Left Arrow)">
        <span aria-hidden="true">✕</span>
      </button>
      <button class="already-read-btn" type="button" id="already-read-btn" aria-label="Already read this novel" title="Already Read">
        <span aria-hidden="true">✓</span> Already Read
      </button>
      <button class="circle-btn like-btn" type="button" id="shortlist-action" aria-label="Shortlist novel (save and turn page)" title="Shortlist · Turn page (Right Arrow)">
        <span aria-hidden="true">♥</span>
      </button>
    </div>
    <div class="deck-undo-row">
      <button class="undo-btn" type="button" id="undo-action" aria-label="Undo last decision" title="Undo (Ctrl+Z)" ${canRestoreUndo(latestUndo, activeFilters, sortMode) ? '' : 'disabled'}>
        <span aria-hidden="true">↶</span> Undo last action
      </button>
    </div>
  `;

  const topCard = candidateElement.querySelector('.swipe-card.is-top');
  attachSwipeHandlers(topCard, novel);
  topCard.querySelector('.card-read-more')?.addEventListener('click', () => {
    if (!isAnimatingDecision) openNovelDetail(novel);
  });
  topCard.querySelector('.card-label-more')?.addEventListener('click', () => {
    if (!isAnimatingDecision) openNovelDetail(novel, { expandLabels: true });
  });

  if (!sidePanelsDismissed) {
    openSidePanels(novel);
  }

  document.querySelector('#exit-replay')?.addEventListener('click', () => initializeSession(activeFilters, false));
  document.querySelector('#undo-action')?.addEventListener('click', performUndo);
  document.querySelector('#skip').addEventListener('click', () => triggerSwipeAnimation(topCard, 'SKIP'));
  document.querySelector('#already-read-btn').addEventListener('click', () => openRecommendationPrompt(novel));
  document.querySelector('#shortlist-action').addEventListener('click', () => triggerSwipeAnimation(topCard, 'SHORTLIST'));
}

function renderShortlist() {
  shortlistElement.replaceChildren();
  for (const novel of shortlist) {
    const item = document.createElement('li');
    item.className = 'shortlist-item';

    const details = document.createElement('button');
    details.type = 'button';
    details.className = 'shortlist-open';
    details.addEventListener('click', () => openNovelDetailModal(novel, { showActions: false }));

    const fallback = () => {
      const box = document.createElement('span');
      box.className = 'shortlist-thumb-fallback';
      box.setAttribute('aria-hidden', 'true');
      box.textContent = 'NC';
      return box;
    };

    let thumb;
    if (novel.coverUrl) {
      const img = document.createElement('img');
      img.className = 'shortlist-thumb';
      img.src = novel.coverUrl;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
      thumb = img;
    } else {
      thumb = fallback();
    }

    const meta = document.createElement('span');
    meta.className = 'shortlist-meta';
    const title = document.createElement('strong');
    title.textContent = novel.title;
    const sub = document.createElement('span');
    sub.textContent = [novel.author, novel.status ? formatNovelStatus(novel.status) : ''].filter(Boolean).join(' · ');
    meta.append(title, sub);
    details.append(thumb, meta);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'shortlist-remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + novel.title);
    remove.addEventListener('click', () => {
      shortlist = shortlist.filter((saved) => saved.id !== novel.id);
      saveProduct();
      initializeSession(activeFilters);
      (shortlistElement.querySelector('button') || tabProfile).focus();
    });

    item.append(details, remove);
    shortlistElement.append(item);
  }

  shortlistEmptyElement.hidden = shortlist.length > 0;
  shortlistCountElement.textContent = shortlist.length;
  asideCountElement.textContent = shortlist.length;
}

function buildTasteGroupHtml(title, entries, variant) {
  if (!entries.length) return '';
  const chips = entries.map((item, idx) => `
      <span class="taste-chip ${idx === 0 ? 'is-top' : ''}" title="${escapeHtml(item.name)} (+${item.weight.toFixed(1)})">
        <span class="taste-chip-rank">#${idx + 1}</span>
        <span class="taste-chip-label">${escapeHtml(item.name)}</span>
        <span class="taste-chip-score">+${item.weight.toFixed(1)}</span>
      </span>`).join('');

  return `
    <div class="taste-group taste-group--${variant}">
      <h3 class="taste-group-title">${escapeHtml(title)}</h3>
      <div class="taste-chips">${chips}</div>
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
      buildTasteGroupHtml('Top Genres', topGenres, 'genres') +
      buildTasteGroupHtml('Top Tags', topTags, 'tags') +
      buildTasteGroupHtml('Favorite Authors', topAuthors, 'authors');
  }
}

function updateExclusionsSummary(filters = readFilterInputs(), { expandIfActive = false } = {}) {
  const badge = document.querySelector('#exclusions-badge');
  const details = document.querySelector('#filter-exclusions');
  const clearSoft = document.querySelector('#clear-soft-filters');
  const hardCount = (filters.hardGenres?.length || 0) + (filters.hardTags?.length || 0);
  const softCount = (filters.softGenres?.length || 0) + (filters.softTags?.length || 0);
  const total = hardCount + softCount;

  if (badge) {
    badge.textContent = `${total} active`;
    badge.hidden = total === 0;
  }
  if (clearSoft) {
    clearSoft.disabled = softCount === 0;
  }
  if (expandIfActive && details && total > 0) {
    details.open = true;
  }
}

function updateFilterActiveDot() {
  if (!filterActiveDot) return;
  const hasFilter =
    (activeFilters.preferredGenre || activeFilters.preferredTag || activeFilters.language ||
      activeFilters.hardGenres.length || activeFilters.hardTags.length ||
      activeFilters.softGenres.length || activeFilters.softTags.length) ||
    (activeFilters.status && activeFilters.status !== 'all') ||
    (activeFilters.search && activeFilters.search.trim().length > 0);
  filterActiveDot.hidden = !hasFilter;
  updateExclusionsSummary(activeFilters);
}

function render() {
  evaluatedCountElement.textContent = evaluatedCount;
  skippedCountElement.textContent = skippedIds.length;
  const rate = evaluatedCount > 0 ? Math.round((shortlist.length / evaluatedCount) * 100) : 0;
  shortlistRateElement.textContent = `${rate}%`;
  updateFilterActiveDot();
  renderCandidate();
  renderShortlist();
  renderTasteProfile();
}

function saveProduct() {
  try {
    localStorage.setItem(productKey, JSON.stringify({
      shortlist: shortlist.map((novel) => novel.id),
      skippedIds, readIds, ratings, preferences: userPreferences, evaluatedCount, sortMode, filters: activeFilters
    }));
    document.querySelector('#product-warning').hidden = true;
    return true;
  } catch {
    document.querySelector('#product-warning').hidden = false;
    return false;
  }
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
    if (stagedFilterState) cancelStagedFilterEditor();
    else closeFilterDrawer();
  }
}

if (tabDiscover) tabDiscover.addEventListener('click', () => switchTab('discover'));
if (tabProfile) tabProfile.addEventListener('click', () => switchTab('profile'));

function closeFilterDrawer() {
  if (!filtersDrawer) return;
  filtersDrawer.hidden = true;
  if (searchToggleBtn) {
    searchToggleBtn.classList.remove('active');
    searchToggleBtn.setAttribute('aria-expanded', 'false');
  }
}

function clearStagedFilterEditor() {
  stagedFilterState = null;
  const cancelBtn = document.querySelector('#cancel-filters');
  if (cancelBtn) cancelBtn.hidden = true;
}

function openStagedFilterEditor() {
  if (!filtersDrawer) return;
  stagedFilterState = {
    filters: cloneFilters(activeFilters),
    sortMode
  };
  syncFilterInputs(activeFilters);
  updateExclusionsSummary(activeFilters, { expandIfActive: true });
  switchTab('discover');
  filtersDrawer.hidden = false;
  if (searchToggleBtn) {
    searchToggleBtn.classList.add('active');
    searchToggleBtn.setAttribute('aria-expanded', 'true');
  }
  const cancelBtn = document.querySelector('#cancel-filters');
  if (cancelBtn) cancelBtn.hidden = false;
  genreElement.focus();
}

function cancelStagedFilterEditor() {
  if (!stagedFilterState) return;
  const prior = stagedFilterState;
  clearStagedFilterEditor();
  sortMode = prior.sortMode;
  syncFilterInputs(prior.filters);
  closeFilterDrawer();
}

if (searchToggleBtn && filtersDrawer) {
  searchToggleBtn.addEventListener('click', () => {
    const willOpen = filtersDrawer.hidden;
    if (!willOpen && stagedFilterState) {
      cancelStagedFilterEditor();
      return;
    }
    filtersDrawer.hidden = !willOpen;
    searchToggleBtn.classList.toggle('active', willOpen);
    searchToggleBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen) {
      clearStagedFilterEditor();
      updateExclusionsSummary(activeFilters, { expandIfActive: true });
      switchTab('discover');
      if (searchElement) searchElement.focus();
    }
  });
}

function readFilterInputs() {
  return {
    preferredGenre: genreElement.value,
    preferredTag: document.querySelector('#preferred-tag').value,
    language: languageElement.value,
    hardGenres: [document.querySelector('#hard-genre').value].filter(Boolean),
    hardTags: [document.querySelector('#hard-tag').value].filter(Boolean),
    softGenres: [document.querySelector('#soft-genre').value].filter(Boolean),
    softTags: [document.querySelector('#soft-tag').value].filter(Boolean),
    status: statusElement.value,
    search: searchElement.value
  };
}

function applyFilters({ commitStaged = false } = {}) {
  if (stagedFilterState && !commitStaged) {
    updateExclusionsSummary(readFilterInputs());
    return;
  }
  if (commitStaged && stagedFilterState) {
    sortMode = sortModeElement ? sortModeElement.value : sortMode;
    clearStagedFilterEditor();
    closeFilterDrawer();
  }
  const filters = readFilterInputs();
  initializeSession(filters, false);
  saveProduct();
}

document.querySelector('#cancel-filters')?.addEventListener('click', cancelStagedFilterEditor);

document.querySelector('#clear-soft-filters')?.addEventListener('click', () => {
  document.querySelector('#soft-genre').value = '';
  document.querySelector('#soft-tag').value = '';
  if (stagedFilterState) updateExclusionsSummary(readFilterInputs());
  else applyFilters();
});

document.querySelector('#filters').addEventListener('submit', (event) => {
  event.preventDefault();
  applyFilters({ commitStaged: true });
});

document.querySelectorAll('#filters select:not(#sort-mode)').forEach((input) => {
  input.addEventListener('change', () => applyFilters());
});
searchElement.addEventListener('input', () => applyFilters());

if (sortModeElement) {
  sortModeElement.addEventListener('change', () => {
    if (stagedFilterState) return;
    sortMode = sortModeElement.value;
    initializeSession(activeFilters);
    saveProduct();
  });
}

if (resetTastesButton) {
  resetTastesButton.addEventListener('click', () => {
    invalidateUndo();
    userPreferences = { genres: {}, tags: {}, authors: {}, status: {} };
    initializeSession(activeFilters);
    saveProduct();
  });
}

function restoreProduct() {
  invalidateUndo();
  let data;
  try {
    data = JSON.parse(localStorage.getItem(productKey)) || {};
  } catch {
    data = {};
  }

  const asIds = (items) => Array.isArray(items)
    ? [...new Set(items.map((item) => typeof item === 'string' ? item : item?.id).filter((id) => typeof id === 'string'))]
    : [];
  const novels = new Map(catalogue.map((novel) => [novel.id, novel]));
  shortlist = asIds(data.shortlist).map((id) => novels.get(id)).filter(Boolean);
  skippedIds = asIds(data.skippedIds);
  readIds = asIds(data.readIds);
  ratings = normalizeStoredRatings(data.ratings);
  userPreferences = Object.fromEntries(['genres', 'tags', 'authors', 'status'].map((group) => [
    group, Object.fromEntries(Object.entries(data.preferences?.[group] || {}).filter(([, weight]) => Number.isFinite(weight)))
  ]));
  sortMode = data.sortMode === 'catalog' ? 'catalog' : 'recommended';
  evaluatedCount = Number.isInteger(data.evaluatedCount) ? data.evaluatedCount : 0;
  activeFilters = normalizeFilters(data.filters, catalogue);
  activeFilters.language = supportedLanguage(activeFilters.language, catalogue);
  if (![...statusElement.options].some((option) => option.value === activeFilters.status)) {
    activeFilters.status = 'all';
  }
  syncFilterInputs(activeFilters);
  initializeSession(activeFilters);
}

document.querySelector('#reset-product').addEventListener('click', () => {
  if (!window.confirm('Clear the shortlist, history and preferences in this browser?')) return;
  invalidateUndo();
  try {
    localStorage.removeItem(productKey);
    restoreProduct();
  } catch {
    document.querySelector('#product-warning').hidden = false;
  }
});

window.addEventListener('storage', (event) => {
  if ((event.key === productKey || event.key === null) && catalogueVersion) restoreProduct();
});

function addOptions(selector, values, label = (value) => value) {
  const input = document.querySelector(selector);
  for (const value of [...new Set(values.filter(Boolean))].sort()) {
    input.add(new Option(label(value), value));
  }
}

fetch('./catalogue.json')
  .then(async (response) => {
    if (!response.ok) throw new Error('Unable to load the catalogue.');
    const data = await response.json();
    if (typeof data.catalogueVersion !== 'string' || !Array.isArray(data.novels)) {
      throw new Error('The catalogue format is invalid.');
    }
    const localCatalogue = data.catalogueVersion.startsWith('NGAN-LOCAL-');
    const novels = data.novels.map((novel) => normalizeNovel(novel, localCatalogue));
    if (new Set(novels.map((novel) => novel.id)).size !== novels.length) {
      throw new Error('The catalogue contains duplicate IDs.');
    }
    catalogue = novels;
    catalogueVersion = data.catalogueVersion;
    document.querySelector('#synthetic-note').hidden = !catalogueVersion.startsWith('SYNTHETIC');
    addOptions('#genre', catalogue.flatMap((novel) => novel.genres));
    addOptions('#hard-genre', catalogue.flatMap((novel) => novel.genres));
    addOptions('#soft-genre', catalogue.flatMap((novel) => novel.genres));
    addOptions('#preferred-tag', catalogue.flatMap((novel) => novel.tags));
    addOptions('#hard-tag', catalogue.flatMap((novel) => novel.tags));
    addOptions('#soft-tag', catalogue.flatMap((novel) => novel.tags));
    addOptions('#status', catalogue.map((novel) => novel.status), (value) => value[0].toUpperCase() + value.slice(1));
    addOptions('#language', catalogue.map((novel) => novel.language));
    const hasLanguages = languageElement.options.length > 1;
    languageElement.disabled = !hasLanguages;
    document.querySelector('#language-note').hidden = hasLanguages;
    restoreProduct();
    void study.offerConsent();
  })
  .catch((error) => {
    candidateElement.textContent = error.message;
  });
