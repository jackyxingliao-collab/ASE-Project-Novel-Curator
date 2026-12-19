import assert from 'node:assert/strict';
import test from 'node:test';
import { deck, supportedLanguage } from './client.mjs';

test('restore only a language present in the active catalogue', () => {
  const catalogue = [{ language: 'Japanese' }, { language: null }];
  assert.equal(supportedLanguage('Japanese', catalogue), 'Japanese');
  assert.equal(supportedLanguage('Korean', catalogue), '');
  assert.equal(supportedLanguage('Japanese', [{ origin: 'JP' }]), '');
  assert.equal(supportedLanguage(undefined, catalogue), '');
});

test('language and hard exclusions precede preferred genre and apply during replay', () => {
  const novel = (id, language, genre, tag) => ({ id, language, genres: [genre], tags: [tag] });
  const novels = [
    novel('romance', 'Japanese', 'Romance', 'Travel'),
    novel('foreign', 'Korean', 'Fantasy', 'Travel'),
    novel('unknown', null, 'Fantasy', 'Travel'),
    novel('blocked-tag', 'Japanese', 'Fantasy', 'Excluded'),
    novel('blocked-genre', 'Japanese', 'Horror', 'Travel')
  ];
  const state = { shortlist: [], read: [], skipped: [], preferences: {
    language: 'Japanese', preferredGenre: 'Fantasy', hardGenres: ['Horror'], hardTags: ['Excluded']
  } };
  assert.deepEqual(deck(novels, state).map(n => n.id), ['romance']);
  state.skipped = novels.map(n => n.id);
  assert.deepEqual(deck(novels, state), []);
  assert.deepEqual(deck(novels, state, true).map(n => n.id), ['romance']);
  state.preferences.language = '';
  assert.deepEqual(deck(novels, state, true).map(n => n.id), ['romance', 'foreign', 'unknown']);
});
