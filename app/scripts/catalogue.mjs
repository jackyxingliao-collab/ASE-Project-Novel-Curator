import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const utf8 = new TextDecoder('utf-8', { fatal: true });

export function validateCatalogue(catalogue) {
  if (typeof catalogue?.catalogueVersion !== 'string' || !catalogue.catalogueVersion.trim()
      || !Array.isArray(catalogue.novels) || !catalogue.novels.length) {
    throw new Error('The versioned catalogue is invalid.');
  }

  const catalogueIds = new Set();
  for (const novel of catalogue.novels) {
    if (!novel || !['id', 'title', 'synopsis'].every((name) => typeof novel[name] === 'string' && novel[name].trim())
        || !['genres', 'tags'].every((name) => Array.isArray(novel[name]) && novel[name].length
          && novel[name].every((label) => typeof label === 'string' && label.trim()))
        || !(novel.origin === null || /^[A-Z]{2}$/.test(novel.origin))
        || (novel.language != null && (typeof novel.language !== 'string' || !novel.language || novel.language !== novel.language.trim()))
        || catalogueIds.has(novel.id)) {
      throw new Error('The catalogue contains missing metadata or a duplicate ID.');
    }
    catalogueIds.add(novel.id);
  }
}

export async function loadNganCatalogue() {
  const source = await readFile(new URL('../data/novels.json', import.meta.url));
  const rows = JSON.parse(utf8.decode(source));
  if (!Array.isArray(rows)) throw new Error('Expected an array in data/novels.json.');

  const hash = createHash('sha256').update(source).digest('hex');
  const commentsByNovel = new Map();
  const catalogue = {
    catalogueVersion: 'NGAN-LOCAL-' + hash.slice(0, 12),
    novels: rows.map((novel) => {
      const comments = Array.isArray(novel.comments)
        ? novel.comments.filter((comment) => typeof comment?.text === 'string' && comment.text.trim())
          .map(({ user, date, status, text }) => ({ user, date, status, text }))
        : [];
      commentsByNovel.set(novel.id, comments);
      return {
        id: novel.id,
        title: novel.title,
        author: novel.author ?? null,
        synopsis: novel.synopsis,
        genres: novel.genres,
        tags: novel.tags,
        origin: null,
        language: novel.language ?? null,
        status: novel.status ?? null,
        coverUrl: novel.coverUrl ?? null,
        sourceUrl: novel.sourceUrl ?? null,
        readingUrl: null,
        chapterCount: novel.chapters ?? null,
        rating: novel.rating ?? null,
        ratingCount: novel.votes ?? null,
        commentCount: comments.length,
      };
    }),
  };
  validateCatalogue(catalogue);
  return { catalogue, commentsByNovel };
}
