import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SOFT_EXCLUSION_PENALTY,
  applyPreferenceUpdate,
  canRestoreUndo,
  classifyEmptyState,
  createUndoSnapshot,
  emptyFilters,
  explainNovel,
  normalizeFilters,
  normalizeStoredRatings,
  reconcileVisitOnUndo,
  resolveReadRating,
  scoreNovel
} from './discovery.mjs';
import { deck } from './study/client.mjs';

const sampleNovel = {
  id: 'n1',
  genres: ['Fantasy', 'fantasy', 'Action'],
  author: 'Author One',
  tags: ['Magic', 'magic', 'Travel'],
  status: 'ongoing'
};

test('FR-09 numeric weights match regression values per unique attribute', () => {
  const empty = { genres: {}, tags: {}, authors: {}, status: {} };

  const shortlisted = applyPreferenceUpdate(empty, sampleNovel, 'SHORTLIST');
  assert.deepEqual(shortlisted, {
    genres: { fantasy: 3, action: 3 },
    authors: { 'author one': 2.5 },
    tags: { magic: 1.2, travel: 1.2 },
    status: { ongoing: 1 }
  });

  const skipped = applyPreferenceUpdate(empty, sampleNovel, 'SKIP');
  assert.deepEqual(skipped, {
    genres: { fantasy: -0.8, action: -0.8 },
    authors: { 'author one': -0.6 },
    tags: { magic: -0.3, travel: -0.3 },
    status: { ongoing: -0.3 }
  });

  const like = resolveReadRating('like');
  const liked = applyPreferenceUpdate(empty, sampleNovel, like.preferenceAction, like.multiplier);
  assert.deepEqual(liked, {
    genres: { fantasy: 6, action: 6 },
    authors: { 'author one': 5 },
    tags: { magic: 2.4, travel: 2.4 },
    status: { ongoing: 2 }
  });

  const dislike = resolveReadRating('dislike');
  const disliked = applyPreferenceUpdate(empty, sampleNovel, dislike.preferenceAction, dislike.multiplier);
  assert.deepEqual(disliked, {
    genres: { fantasy: -1.6, action: -1.6 },
    authors: { 'author one': -1.2 },
    tags: { magic: -0.6, travel: -0.6 },
    status: { ongoing: -0.6 }
  });

  const unrated = resolveReadRating('unrated');
  assert.equal(unrated.preferenceAction, null);
  assert.equal(unrated.storedRating, 'unrated');
});

test('FR-08 legacy recommend action keeps numeric compatibility without storing personal like', () => {
  const legacy = resolveReadRating('recommend');
  assert.equal(legacy.preferenceAction, 'SHORTLIST');
  assert.equal(legacy.multiplier, 2);
  assert.equal(legacy.storedRating, null);

  assert.deepEqual(
    normalizeStoredRatings({
      a: 'like',
      b: 'dislike',
      c: 'unrated',
      d: 'recommend',
      e: 'invalid'
    }),
    { a: 'like', b: 'dislike', c: 'unrated' }
  );
});

test('FR-09 explanations cover explicit, status-only, mixed signals, neutral fallback and default order', () => {
  const novel = { id: 'n2', genres: ['Drama'], tags: ['Slice of Life'], author: 'Kim', status: 'completed' };
  const statusOnly = scoreNovel(novel, { genres: {}, tags: {}, authors: {}, status: { completed: 2 } }, {});
  assert.equal(statusOnly.score, 1);
  assert.equal(statusOnly.reasons[0].type, 'status');
  const statusExp = explainNovel(statusOnly, 'recommended');
  assert.equal(statusExp.label, 'Top Pick');
  assert.match(statusExp.text, /Complete/);
  assert.doesNotMatch(statusExp.text, /%/);

  const explicit = scoreNovel(novel, { genres: {}, tags: {}, authors: {}, status: {} }, { preferredGenre: 'Drama' });
  assert.equal(explainNovel(explicit, 'recommended').text, 'Matches your selected Drama genre.');

  const mixed = scoreNovel(novel, { genres: { drama: -0.8 }, tags: {}, authors: {}, status: { completed: 2 } }, {});
  assert.equal(mixed.hasNegative, true);
  assert.match(explainNovel(mixed, 'recommended').text, /Some labels also scored lower/);

  const neutral = scoreNovel(novel, { genres: {}, tags: {}, authors: {}, status: {} }, {});
  assert.equal(explainNovel(neutral, 'recommended').label, 'Explore the catalogue');
  assert.equal(explainNovel(neutral, 'recommended', { compact: true }).label, 'Explore');
  assert.match(explainNovel(neutral, 'recommended').text, /No strong preference signals/);

  const catalogExp = explainNovel(explicit, 'catalog');
  assert.equal(catalogExp.label, 'Default order');
  assert.equal(catalogExp.text, 'Shown in default catalogue order.');
});

test('FR-02/04/15-17 soft exclusions penalize Top Picks per distinct match without filtering or changing history', () => {
  const emptyPrefs = { genres: {}, tags: {}, authors: {}, status: {} };
  const bothMatch = { id: 'both', genres: ['Horror', 'Horror'], tags: ['Gore'], author: 'A', status: 'ongoing', language: 'Japanese' };
  const soleMatch = { id: 'sole', genres: ['Fantasy'], tags: ['Gore'], author: 'B', status: 'ongoing', language: 'Japanese' };
  const clean = { id: 'clean', genres: ['Fantasy'], tags: ['Magic'], author: 'C', status: 'ongoing', language: 'Japanese' };

  const filters = {
    ...emptyFilters(),
    preferredGenre: 'Fantasy',
    hardGenres: ['Tragedy'],
    softGenres: ['Horror', 'Horror'],
    softTags: ['Gore']
  };

  const bothScore = scoreNovel(bothMatch, emptyPrefs, filters, 'recommended');
  assert.equal(bothScore.score, -SOFT_EXCLUSION_PENALTY * 2);
  assert.equal(bothScore.softMatches.length, 2);
  assert.match(explainNovel(bothScore, 'recommended').text, /soft-excluded Horror, Gore/);

  const soleScore = scoreNovel(soleMatch, emptyPrefs, filters, 'recommended');
  assert.equal(soleScore.score, 2 - SOFT_EXCLUSION_PENALTY);
  assert.equal(soleScore.softMatches.length, 1);

  const catalogScore = scoreNovel(bothMatch, emptyPrefs, filters, 'catalog');
  assert.equal(catalogScore.score, 0);
  assert.equal(explainNovel(catalogScore, 'catalog').label, 'Default order');

  // Hard exclusion always wins; soft exclusions never filter out in normal discovery or replay
  const hardBlocked = { ...clean, id: 'hard', genres: ['Tragedy'] };
  const state = { shortlist: [], read: [], skipped: [], preferences: filters };
  assert.deepEqual(deck([bothMatch, soleMatch, clean, hardBlocked], state).map((n) => n.id), ['both', 'sole', 'clean']);
  state.skipped = ['both', 'sole', 'clean'];
  assert.deepEqual(deck([bothMatch, soleMatch, clean, hardBlocked], state, true).map((n) => n.id), ['both', 'sole', 'clean']);

  // Clearing soft exclusions restores normal score
  const cleared = { ...filters, softGenres: [], softTags: [] };
  assert.equal(scoreNovel(bothMatch, emptyPrefs, cleared, 'recommended').score, 0);

  // Old saved state migrates with empty soft exclusions and strips legacy countries / unsupported values
  const migrated = normalizeFilters(
    { countries: ['JP'], preferredGenre: 'Fantasy', softGenres: ['Unknown'], status: 'ongoing' },
    [clean]
  );
  assert.deepEqual(migrated.softGenres, []);
  assert.deepEqual(migrated.softTags, []);
  assert.equal(migrated.preferredGenre, 'Fantasy');
  assert.equal(Object.hasOwn(migrated, 'countries'), false);
});

test('FR-11 empty state distinguishes no matches, all saved, all read, all skipped and replay exhaustion', () => {
  const novels = [{ id: 'a' }, { id: 'b' }];
  const matchAll = () => true;
  const matchNone = () => false;

  assert.equal(
    classifyEmptyState({ catalogue: novels, shortlistIds: [], readIds: [], skippedIds: [], filters: {}, matchesFilters: matchNone }).reason,
    'no-matches'
  );
  assert.equal(
    classifyEmptyState({ catalogue: novels, shortlistIds: ['a', 'b'], readIds: [], skippedIds: [], filters: {}, matchesFilters: matchAll }).reason,
    'all-saved'
  );
  assert.equal(
    classifyEmptyState({ catalogue: novels, shortlistIds: [], readIds: ['a', 'b'], skippedIds: [], filters: {}, matchesFilters: matchAll }).reason,
    'all-read'
  );
  const allSkipped = classifyEmptyState({ catalogue: novels, shortlistIds: [], readIds: [], skippedIds: ['a', 'b'], filters: {}, matchesFilters: matchAll });
  assert.equal(allSkipped.reason, 'all-skipped');
  assert.equal(allSkipped.mayReplay, true);

  const replayDone = classifyEmptyState({ catalogue: novels, shortlistIds: [], readIds: [], skippedIds: ['a', 'b'], filters: {}, matchesFilters: matchAll, replaying: true });
  assert.equal(replayDone.reason, 'replay-exhausted');
  assert.equal(replayDone.mayReplay, false);
});

test('FR-10 undo snapshot deep-clones state and guards changed filters/sort', () => {
  const filters = emptyFilters();
  const prefs = { genres: { fantasy: 3 }, tags: {}, authors: {}, status: {} };
  const shortlistIds = ['a'];
  const ratings = { b: 'like' };
  const snapshot = createUndoSnapshot({
    novelId: 'c',
    action: 'SHORTLIST',
    queueIds: ['c', 'd'],
    index: 0,
    replaying: true,
    evaluatedCount: 4,
    shortlistIds,
    readIds: ['b'],
    skippedIds: ['e'],
    ratings,
    userPreferences: prefs,
    filters,
    sortMode: 'recommended'
  });

  // Mutate original objects after snapshot
  prefs.genres.fantasy = 99;
  shortlistIds.push('c');
  ratings.c = 'dislike';

  assert.equal(snapshot.userPreferences.genres.fantasy, 3);
  assert.deepEqual(snapshot.shortlistIds, ['a']);
  assert.deepEqual(snapshot.ratings, { b: 'like' });
  assert.equal(snapshot.replaying, true);
  assert.equal(canRestoreUndo(snapshot, filters, 'recommended'), true);
  assert.equal(canRestoreUndo(snapshot, filters, 'catalog'), false);
  assert.equal(canRestoreUndo(snapshot, { ...filters, language: 'Japanese' }, 'recommended'), false);
});

test('FR-10 reconcileVisitOnUndo only updates active unsent additions and preserves baseline and submitted records', () => {
  const activeVisit = {
    studyId: 's1',
    phase: 'active',
    baseline: ['base-1'],
    added: ['new-1', 'other-1'],
    draft: { selectedId: 'new-1', answers: { q1: 'Yes', q2: 'A', q3: 'B', q4: 'Keep' } }
  };
  const { visit: undone, changed } = reconcileVisitOnUndo(activeVisit, 'new-1');
  assert.equal(changed, true);
  assert.deepEqual(undone.baseline, ['base-1']);
  assert.deepEqual(undone.added, ['other-1']);
  assert.equal(undone.draft.selectedId, null);
  assert.equal(undone.draft.answers.q1, 'Yes');
  assert.equal(undone.draft.answers.q2, null);
  assert.equal(undone.draft.answers.q3, null);
  assert.equal(undone.draft.answers.q4, 'Keep');

  // Baseline novel is immutable
  assert.equal(reconcileVisitOnUndo(activeVisit, 'base-1').changed, false);

  // Submitted / saved / withdrawn visits are never modified
  for (const phase of ['saving', 'saved', 'withdrawing', 'withdrawn', 'closed']) {
    const locked = { ...activeVisit, phase };
    assert.equal(reconcileVisitOnUndo(locked, 'new-1').changed, false);
  }
});
