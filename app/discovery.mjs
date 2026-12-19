export const RATING_VALUES = new Set(['like', 'dislike', 'unrated']);
export const SOFT_EXCLUSION_PENALTY = 5;

export function emptyFilters() {
  return {
    preferredGenre: '',
    preferredTag: '',
    language: '',
    hardGenres: [],
    hardTags: [],
    softGenres: [],
    softTags: [],
    status: 'all',
    search: ''
  };
}

export function normalizeFilters(raw, catalogue = null) {
  const base = emptyFilters();
  const input = raw && typeof raw === 'object' ? raw : {};
  const uniqueStrings = (values, allowed) => {
    if (!Array.isArray(values)) return [];
    const out = [];
    const seen = new Set();
    for (const value of values) {
      if (typeof value !== 'string' || !value.trim()) continue;
      if (allowed && !allowed.has(value)) continue;
      if (!seen.has(value)) {
        seen.add(value);
        out.push(value);
      }
    }
    return out;
  };
  const availableGenres = catalogue ? new Set(catalogue.flatMap((n) => n.genres || [])) : null;
  const availableTags = catalogue ? new Set(catalogue.flatMap((n) => n.tags || [])) : null;
  const availableLanguages = catalogue ? new Set(catalogue.map((n) => n.language).filter(Boolean)) : null;

  const language = typeof input.language === 'string' && (!availableLanguages || availableLanguages.has(input.language))
    ? input.language
    : '';
  const preferredGenre = typeof input.preferredGenre === 'string' && (!availableGenres || availableGenres.has(input.preferredGenre))
    ? input.preferredGenre
    : '';
  const preferredTag = typeof input.preferredTag === 'string' && (!availableTags || availableTags.has(input.preferredTag))
    ? input.preferredTag
    : '';

  return {
    ...base,
    preferredGenre,
    preferredTag,
    language,
    hardGenres: uniqueStrings(input.hardGenres, availableGenres),
    hardTags: uniqueStrings(input.hardTags, availableTags),
    softGenres: uniqueStrings(input.softGenres, availableGenres),
    softTags: uniqueStrings(input.softTags, availableTags),
    status: typeof input.status === 'string' && input.status ? input.status : 'all',
    search: typeof input.search === 'string' ? input.search : ''
  };
}

export function normalizeStoredRating(value) {
  return typeof value === 'string' && RATING_VALUES.has(value) ? value : null;
}

export function normalizeStoredRatings(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [id, value] of Object.entries(raw)) {
    if (!id) continue;
    const normalized = normalizeStoredRating(value);
    if (normalized) {
      Object.defineProperty(result, id, {
        value: normalized,
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
  }
  return result;
}

export function resolveReadRating(choice) {
  if (choice === 'like' || choice === 'recommend') {
    return {
      storedRating: choice === 'like' ? 'like' : null,
      preferenceAction: 'SHORTLIST',
      multiplier: 2
    };
  }
  if (choice === 'dislike') {
    return {
      storedRating: 'dislike',
      preferenceAction: 'SKIP',
      multiplier: 2
    };
  }
  if (choice === 'unrated' || choice === 'no-rating') {
    return {
      storedRating: 'unrated',
      preferenceAction: null,
      multiplier: 0
    };
  }
  return null;
}

export function applyPreferenceUpdate(preferences, novel, action, multiplier = 1) {
  const save = action === 'SHORTLIST';
  const next = {
    genres: { ...(preferences?.genres || {}) },
    tags: { ...(preferences?.tags || {}) },
    authors: { ...(preferences?.authors || {}) },
    status: { ...(preferences?.status || {}) }
  };
  for (const [group, values, delta] of [
    ['genres', novel.genres || [], save ? 3 : -0.8],
    ['authors', [novel.author], save ? 2.5 : -0.6],
    ['tags', novel.tags || [], save ? 1.2 : -0.3],
    ['status', [novel.status], save ? 1 : -0.3]
  ]) {
    const weights = next[group];
    const keys = new Set(values.filter(Boolean).map((value) => value.toLowerCase()));
    for (const key of keys) {
      const prior = Object.hasOwn(weights, key) ? weights[key] : 0;
      Object.defineProperty(weights, key, {
        value: Math.round((prior + delta * multiplier) * 10) / 10,
        enumerable: true,
        configurable: true,
        writable: true
      });
    }
  }
  return next;
}

export function formatNovelStatus(status) {
  if (!status) return '';
  return status.toLowerCase() === 'completed'
    ? 'Complete'
    : status.charAt(0).toUpperCase() + status.slice(1);
}

export function scoreNovel(novel, userPreferences, filters, sortMode = 'recommended') {
  const prefs = userPreferences || { genres: {}, tags: {}, authors: {}, status: {} };
  const active = filters || {};

  let score = 0;
  let hasNegative = false;
  const reasons = [];
  const softMatches = [];

  for (const [values, choice, type] of [
    [novel.genres || [], active.preferredGenre, 'genre'],
    [novel.tags || [], active.preferredTag, 'tag']
  ]) {
    if (choice && values.includes(choice)) {
      score += 2;
      reasons.push({ name: choice, weight: 2, type, explicit: true });
    }
  }

  for (const genre of novel.genres || []) {
    const key = genre.toLowerCase();
    const weight = Object.hasOwn(prefs.genres || {}, key) ? prefs.genres[key] : 0;
    if (weight !== 0) {
      const contribution = weight * 2.0;
      score += contribution;
      if (contribution > 0) {
        reasons.push({ name: genre, weight: contribution, type: 'genre', explicit: false });
      } else {
        hasNegative = true;
      }
    }
  }

  for (const tag of novel.tags || []) {
    const key = tag.toLowerCase();
    const weight = Object.hasOwn(prefs.tags || {}, key) ? prefs.tags[key] : 0;
    if (weight !== 0) {
      const contribution = weight * 1.0;
      score += contribution;
      if (contribution > 0) {
        reasons.push({ name: tag, weight: contribution, type: 'tag', explicit: false });
      } else {
        hasNegative = true;
      }
    }
  }

  const authorKey = (novel.author || '').toLowerCase();
  const authorWeight = authorKey && Object.hasOwn(prefs.authors || {}, authorKey) ? prefs.authors[authorKey] : 0;
  if (authorWeight !== 0) {
    const contribution = authorWeight * 1.5;
    score += contribution;
    if (contribution > 0) {
      reasons.push({ name: novel.author, weight: contribution, type: 'author', explicit: false });
    } else {
      hasNegative = true;
    }
  }

  const statusKey = (novel.status || '').toLowerCase();
  const statusWeight = statusKey && Object.hasOwn(prefs.status || {}, statusKey) ? prefs.status[statusKey] : 0;
  if (statusWeight !== 0) {
    const contribution = statusWeight * 0.5;
    score += contribution;
    if (contribution > 0) {
      reasons.push({
        name: formatNovelStatus(novel.status),
        weight: contribution,
        type: 'status',
        explicit: false
      });
    } else {
      hasNegative = true;
    }
  }

  const softMatchKeys = new Set();
  for (const [values, excluded, type] of [
    [novel.genres || [], active.softGenres || [], 'genre'],
    [novel.tags || [], active.softTags || [], 'tag']
  ]) {
    const excludedSet = new Set(excluded.filter(Boolean).map((v) => v.toLowerCase()));
    for (const label of values) {
      const key = `${type}:${label.toLowerCase()}`;
      if (excludedSet.has(label.toLowerCase()) && !softMatchKeys.has(key)) {
        softMatchKeys.add(key);
        softMatches.push({ name: label, type });
      }
    }
  }

  if (sortMode === 'recommended' && softMatches.length > 0) {
    score -= SOFT_EXCLUSION_PENALTY * softMatches.length;
    hasNegative = true;
  }

  reasons.sort((a, b) => b.weight - a.weight);

  return { score, reasons, hasNegative, softMatches };
}

export function explainNovel(scoreResult, sortMode = 'recommended', { compact = false } = {}) {
  if (sortMode === 'catalog') {
    return {
      label: 'Default order',
      text: 'Shown in default catalogue order.'
    };
  }

  const { reasons = [], hasNegative = false, softMatches = [] } = scoreResult || {};
  const softNote = softMatches.length > 0
    ? `Lowered by your soft-excluded ${softMatches.map((m) => m.name).join(', ')} preference.`
    : '';
  if (reasons.length > 0) {
    const top = reasons[0];
    let text;
    if (top.explicit) {
      text = `Matches your selected ${top.name} ${top.type}.`;
    } else if (top.type === 'status') {
      text = `Matches your past interest in ${top.name} novels.`;
    } else {
      text = `Your past choices favour ${top.name}.`;
    }
    if (softNote) {
      text += ' ' + softNote;
    } else if (hasNegative) {
      text += ' Some labels also scored lower in your past choices.';
    }
    return { label: 'Top Pick', text };
  }

  if (softNote) {
    return {
      label: compact ? 'Explore' : 'Explore the catalogue',
      text: softNote
    };
  }

  if (hasNegative) {
    return {
      label: compact ? 'Explore' : 'Explore the catalogue',
      text: 'Lowered by signals from your past choices.'
    };
  }

  return {
    label: compact ? 'Explore' : 'Explore the catalogue',
    text: 'No strong preference signals yet.'
  };
}

export function cloneFilters(filters) {
  const f = filters || emptyFilters();
  return {
    ...emptyFilters(),
    ...f,
    hardGenres: [...(f.hardGenres || [])],
    hardTags: [...(f.hardTags || [])],
    softGenres: [...(f.softGenres || [])],
    softTags: [...(f.softTags || [])]
  };
}

export function classifyEmptyState({
  catalogue,
  shortlistIds,
  readIds,
  skippedIds,
  filters,
  matchesFilters,
  replaying = false
}) {
  const savedSet = new Set(shortlistIds || []);
  const readSet = new Set(readIds || []);
  const skippedSet = new Set(skippedIds || []);
  const matched = (catalogue || []).filter((novel) => matchesFilters(novel, filters));
  const remainingSkipped = matched.filter(
    (novel) => skippedSet.has(novel.id) && !readSet.has(novel.id) && !savedSet.has(novel.id)
  );
  const mayReplay = !replaying && remainingSkipped.length > 0;

  if (matched.length === 0) {
    return {
      reason: 'no-matches',
      title: 'No novels match your filters',
      message: 'Edit your preferences to broaden your results.',
      mayReplay: false
    };
  }

  const allSaved = matched.every((novel) => savedSet.has(novel.id));
  if (allSaved) {
    return {
      reason: 'all-saved',
      title: 'All matching novels are shortlisted',
      message: 'Edit your preferences to discover more novels, or review your Shortlist.',
      mayReplay: false
    };
  }

  const allRead = matched.every((novel) => readSet.has(novel.id));
  if (allRead) {
    return {
      reason: 'all-read',
      title: 'All matching novels are marked as read',
      message: 'Edit your preferences to discover more novels.',
      mayReplay: false
    };
  }

  if (replaying) {
    return {
      reason: 'replay-exhausted',
      title: 'No more skipped novels to revisit',
      message: 'Return from replay or edit your preferences to explore more novels.',
      mayReplay: false
    };
  }

  const allSkipped = matched.every((novel) => skippedSet.has(novel.id));
  if (allSkipped && mayReplay) {
    return {
      reason: 'all-skipped',
      title: 'All matching novels were skipped',
      message: 'Revisit skipped novels or edit your preferences to adjust filters.',
      mayReplay: true
    };
  }

  return {
    reason: 'exhausted',
    title: 'No more eligible novels',
    message: mayReplay
      ? 'Revisit skipped novels or edit your preferences to continue.'
      : 'Edit your preferences to see more novels.',
    mayReplay
  };
}

export function clonePreferences(prefs) {
  return {
    genres: { ...(prefs?.genres || {}) },
    tags: { ...(prefs?.tags || {}) },
    authors: { ...(prefs?.authors || {}) },
    status: { ...(prefs?.status || {}) }
  };
}

export function filterSignature(filters, sortMode = 'recommended') {
  const f = cloneFilters(filters);
  return JSON.stringify({ ...f, sortMode });
}

export function createUndoSnapshot({
  novelId,
  action,
  queueIds,
  index,
  replaying,
  evaluatedCount,
  shortlistIds,
  readIds,
  skippedIds,
  ratings,
  userPreferences,
  filters,
  sortMode
}) {
  return {
    novelId,
    action,
    queueIds: [...queueIds],
    index,
    replaying: Boolean(replaying),
    evaluatedCount,
    shortlistIds: [...shortlistIds],
    readIds: [...readIds],
    skippedIds: [...skippedIds],
    ratings: { ...(ratings || {}) },
    userPreferences: clonePreferences(userPreferences),
    signature: filterSignature(filters, sortMode)
  };
}

export function canRestoreUndo(snapshot, filters, sortMode = 'recommended') {
  return Boolean(snapshot && snapshot.signature === filterSignature(filters, sortMode));
}

export function reconcileVisitOnUndo(visit, novelId) {
  if (!visit || visit.phase !== 'active' || !novelId) {
    return { visit, changed: false };
  }
  if (Array.isArray(visit.baseline) && visit.baseline.includes(novelId)) {
    return { visit, changed: false };
  }
  const hasAdded = Array.isArray(visit.added) && visit.added.includes(novelId);
  const selectedMatches = visit.draft?.selectedId === novelId;
  if (!hasAdded && !selectedMatches) {
    return { visit, changed: false };
  }
  const added = hasAdded ? visit.added.filter((id) => id !== novelId) : visit.added;
  const draft = selectedMatches
    ? {
        ...visit.draft,
        selectedId: null,
        answers: { ...visit.draft.answers, q2: null, q3: null }
      }
    : visit.draft;
  return {
    visit: { ...visit, added, draft },
    changed: true
  };
}

