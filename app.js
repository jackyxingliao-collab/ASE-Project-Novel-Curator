/* ============================================
   Novel Curator — Application Logic
   ============================================ */

// ===== SVG ICON LIBRARY =====
const ICONS = {
  // Genre / cover icons
  fantasy:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="M9 15l3-3 3 3"/></svg>',
  scifi:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M6.34 17.66l-1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/></svg>',
  romance:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  mystery:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  horror:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"/><path d="M12 6v6l4 2"/></svg>',
  adventure: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
  literary:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>',
  thriller:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  historical:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M5 20V8l7-5 7 5v12"/><path d="M9 20v-4h6v4"/><path d="M9 12h.01"/><path d="M15 12h.01"/></svg>',
  comedy:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
  // UI meta icons
  chapters:  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  rating:    '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  // Empty state icons
  complete:  '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  list:      '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  logo:      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
};

// ===== SAMPLE DATA =====
const GENRES = [
  { id: 'fantasy',    label: 'Fantasy' },
  { id: 'scifi',      label: 'Sci-Fi' },
  { id: 'romance',    label: 'Romance' },
  { id: 'mystery',    label: 'Mystery' },
  { id: 'horror',     label: 'Horror' },
  { id: 'adventure',  label: 'Adventure' },
  { id: 'literary',   label: 'Literary' },
  { id: 'thriller',   label: 'Thriller' },
  { id: 'historical', label: 'Historical' },
  { id: 'comedy',     label: 'Comedy' },
];

const NOVELS = [
  {
    id: 1,
    title: "The Last Ember of Arathis",
    author: "Lysandra Vail",
    genres: ["fantasy"],
    tags: ["Epic Fantasy", "Magic System", "Chosen One"],
    status: "Ongoing",
    chapters: 247,
    rating: 4.7,
    synopsis: "When the ancient Ember that sustains all magic begins to flicker and die, a reluctant blacksmith's apprentice discovers she is the last living descendant of the Arathian flame-weavers. Hunted by shadow courts and guided by a blind oracle, she must journey across fractured kingdoms to reignite the source — or watch civilisation crumble into darkness.",
    coverClass: "cover-fantasy",
    coverIcon: "fantasy"
  },
  {
    id: 2,
    title: "Neon Veins",
    author: "Kai Mercer",
    genres: ["scifi"],
    tags: ["Cyberpunk", "AI", "Noir"],
    status: "Completed",
    chapters: 188,
    rating: 4.5,
    synopsis: "In the rain-soaked megacity of Neo Kyoto, bioware hacker Ren Sato takes a contract to extract data from a rogue AI — only to discover the AI is sentient, desperate, and carrying memories of a life that might have been his own. As corporate kill-squads close in, Ren must decide what it means to be human in a world of synthetic minds.",
    coverClass: "cover-scifi",
    coverIcon: "scifi"
  },
  {
    id: 3,
    title: "Letters to a Stranger",
    author: "Camille Fontaine",
    genres: ["romance"],
    tags: ["Slow Burn", "Pen Pals", "Second Chance"],
    status: "Completed",
    chapters: 96,
    rating: 4.8,
    synopsis: "After a mix-up at a Parisian bookshop, two strangers begin exchanging letters tucked inside second-hand novels. Neither knows the other's name, yet their words become an anchor through heartbreak, career upheaval, and the terrifying thrill of falling in love with someone you've never met.",
    coverClass: "cover-romance",
    coverIcon: "romance"
  },
  {
    id: 4,
    title: "The Vanishing at Hollow Creek",
    author: "Desmond Hale",
    genres: ["mystery"],
    tags: ["Small Town", "Cold Case", "Dual Timeline"],
    status: "Completed",
    chapters: 132,
    rating: 4.4,
    synopsis: "Twenty years after a teenage girl vanished from the quiet town of Hollow Creek, an investigative journalist returns home to re-examine the case. But the deeper she digs, the more she realises the town's silence isn't grief — it's complicity. And someone will do anything to keep the past buried.",
    coverClass: "cover-mystery",
    coverIcon: "mystery"
  },
  {
    id: 5,
    title: "The Bone Garden",
    author: "Sienna Blackwood",
    genres: ["horror"],
    tags: ["Gothic", "Haunted House", "Psychological"],
    status: "Ongoing",
    chapters: 73,
    rating: 4.3,
    synopsis: "Archaeologist Maren Cole inherits a decaying Victorian estate from a grandmother she never knew. Beneath the overgrown garden lie bones — hundreds of them — arranged in patterns that predate the house by centuries. As Maren excavates the truth, the house begins to remember her, too.",
    coverClass: "cover-horror",
    coverIcon: "horror"
  },
  {
    id: 6,
    title: "Sky Road",
    author: "Tomas Achebe",
    genres: ["adventure"],
    tags: ["Exploration", "Survival", "Found Family"],
    status: "Ongoing",
    chapters: 156,
    rating: 4.6,
    synopsis: "A disgraced cartographer, a mute engineer, and a twelve-year-old stowaway set out to map the Sky Road — a chain of floating islands drifting across an uncharted ocean. With dwindling supplies and rival expeditions on their tail, they must learn to trust each other or be lost to the clouds forever.",
    coverClass: "cover-adventure",
    coverIcon: "adventure"
  },
  {
    id: 7,
    title: "All the Quiet Between",
    author: "Harper Ellison",
    genres: ["literary"],
    tags: ["Introspective", "Family Drama", "Grief"],
    status: "Completed",
    chapters: 64,
    rating: 4.9,
    synopsis: "In the year after her mother's death, June dismantles the family home room by room. Each object — a cracked teapot, a box of unsent letters, a dress still smelling of jasmine — unlocks a memory, a secret, or a conversation that should have happened. A luminous meditation on loss, silence, and the things we inherit.",
    coverClass: "cover-literary",
    coverIcon: "literary"
  },
  {
    id: 8,
    title: "Dead Drop",
    author: "Viktor Rahn",
    genres: ["thriller"],
    tags: ["Espionage", "Fast-Paced", "Conspiracy"],
    status: "Completed",
    chapters: 204,
    rating: 4.2,
    synopsis: "CIA analyst Maya Chen intercepts a coded message that was never meant for American eyes. Within hours, three agents are dead and Maya is running — not from enemies abroad, but from her own agency. With a 72-hour window before a catastrophic false-flag attack, she must expose the conspiracy from the inside.",
    coverClass: "cover-thriller",
    coverIcon: "thriller"
  },
  {
    id: 9,
    title: "The Cartographer's Daughter",
    author: "Isabelle de Marchetti",
    genres: ["historical"],
    tags: ["Renaissance", "Art", "Political Intrigue"],
    status: "Completed",
    chapters: 178,
    rating: 4.6,
    synopsis: "Florence, 1497. When her father is imprisoned for heresy, seventeen-year-old Lucia takes over his workshop, forging maps for the Medici court while secretly encoding escape routes for condemned scholars. But when a mysterious commission arrives from the Vatican itself, Lucia must navigate a labyrinth of art, power, and betrayal.",
    coverClass: "cover-historical",
    coverIcon: "historical"
  },
  {
    id: 10,
    title: "Deus Error Machina",
    author: "Priya Chakraborty",
    genres: ["comedy", "scifi"],
    tags: ["Satire", "Workplace Humour", "AI"],
    status: "Ongoing",
    chapters: 89,
    rating: 4.5,
    synopsis: "When a mid-level IT technician accidentally uploads her consciousness into the company's new AI assistant, she discovers corporate life is even worse from the inside. Now she's fielding existential crises from the chatbot, dodging a VP who wants to 'optimise' her, and trying to get back into her body before the free trial expires.",
    coverClass: "cover-comedy",
    coverIcon: "comedy"
  },
  {
    id: 11,
    title: "Thornfield Rising",
    author: "Elara Quinn",
    genres: ["fantasy", "romance"],
    tags: ["Dark Academia", "Rivals to Lovers", "Magic School"],
    status: "Ongoing",
    chapters: 134,
    rating: 4.7,
    synopsis: "At the ancient Thornfield Academy, where students wield ink-based sorcery, two rival scholars compete for the only seat on the Arcane Council. But when forbidden glyphs begin appearing across campus — glyphs that kill — they must set aside their bitter rivalry and work together. Falling for each other was not part of the plan.",
    coverClass: "cover-fantasy",
    coverIcon: "fantasy"
  },
  {
    id: 12,
    title: "The Silence Protocol",
    author: "James Whitford",
    genres: ["scifi", "thriller"],
    tags: ["Space Opera", "Military", "First Contact"],
    status: "Ongoing",
    chapters: 312,
    rating: 4.4,
    synopsis: "Humanity's deep-space listening array picks up a signal: a perfect silence in the cosmic background radiation, shaped like a warning. Captain Lena Vasquez and her crew are sent to investigate the source at the galaxy's edge. What they find isn't an alien civilisation — it's what's left after one goes quiet.",
    coverClass: "cover-scifi",
    coverIcon: "scifi"
  },
  {
    id: 13,
    title: "Rosemary and Rue",
    author: "Aoife Brennan",
    genres: ["romance", "literary"],
    tags: ["LGBTQ+", "Small Town", "Healing"],
    status: "Completed",
    chapters: 78,
    rating: 4.8,
    synopsis: "After a public breakdown ends her career in London, chef Niamh retreats to her grandmother's cottage in rural Kerry. There she meets Saoirse — a laconic beekeeper with a greenhouse full of secrets and no interest in being anyone's manic pixie dream girl. A warm, honest story about rebuilding from scratch.",
    coverClass: "cover-romance",
    coverIcon: "romance"
  },
  {
    id: 14,
    title: "Echoes in the Abattoir",
    author: "Marcus Crane",
    genres: ["horror", "mystery"],
    tags: ["Cosmic Horror", "Unreliable Narrator", "Rural"],
    status: "Completed",
    chapters: 102,
    rating: 4.1,
    synopsis: "A livestock inspector is called to a remote abattoir where workers are reporting impossible things: animals that won't die, meat that rearranges itself, a humming from beneath the killing floor. His report will be deemed 'inconclusive.' His sanity will not be so lucky.",
    coverClass: "cover-horror",
    coverIcon: "horror"
  },
  {
    id: 15,
    title: "The Mapmaker's Gambit",
    author: "Rafael dos Santos",
    genres: ["adventure", "historical"],
    tags: ["Age of Sail", "Treasure Hunt", "Rivalry"],
    status: "Completed",
    chapters: 221,
    rating: 4.5,
    synopsis: "1718. Two rival cartographers — one a disgraced Portuguese noble, the other a formerly enslaved polyglot — race across the Atlantic following fragments of a map that promises something far stranger than gold. Their competition becomes an unlikely partnership as they face storms, mutiny, and the question of what's worth finding.",
    coverClass: "cover-adventure",
    coverIcon: "adventure"
  },
];

// ===== STATE =====
const state = {
  selectedGenres: new Set(),
  deck: [],           // novels in current session (filtered, shuffled)
  currentIndex: 0,
  shortlist: [],       // shortlisted novel objects
  history: [],         // for undo: { novel, action }
  previousScreen: 'swipe',
};

// ===== DOM REFS =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  genreGrid:       $('#genre-grid'),
  btnStart:        $('#btn-start'),
  screenWelcome:   $('#screen-welcome'),
  screenSwipe:     $('#screen-swipe'),
  screenShortlist: $('#screen-shortlist'),
  swipeArea:       $('#swipe-area'),
  swipeControls:   $('#swipe-controls'),
  swipeHint:       $('#swipe-hint'),
  emptyState:      $('#empty-state'),
  btnSkip:         $('#btn-skip'),
  btnShortlist:    $('#btn-shortlist'),
  btnUndo:         $('#btn-undo'),
  btnShortlistView:$('#btn-shortlist-view'),
  shortlistBadge:  $('#shortlist-badge'),
  shortlistGrid:   $('#shortlist-grid'),
  shortlistEmpty:  $('#shortlist-empty'),
  btnBackSwipe:    $('#btn-back-swipe'),
  btnClear:        $('#btn-clear-shortlist'),
  btnNewGenres:    $('#btn-new-genres'),
  btnViewShortlistEmpty: $('#btn-view-shortlist-empty'),
  logoHome:        $('#logo-home'),
  toast:           $('#toast'),
};

// ===== CATALOGUE CONTRACT NORMALIZATION =====
function normalizeNovel(raw) {
  if (!raw) return null;
  const genres = Array.isArray(raw.genres)
    ? raw.genres
    : (raw.genre ? [raw.genre] : ['literary']);
  const tags = Array.isArray(raw.tags) ? raw.tags : [];
  const primaryGenre = genres[0] || 'literary';

  return {
    id: raw.id !== undefined && raw.id !== null ? raw.id : Math.random().toString(36).substring(2, 9),
    title: raw.title ? String(raw.title) : 'Untitled Novel',
    author: raw.author ? String(raw.author) : '',
    synopsis: raw.synopsis || raw.description || 'No description available for this novel.',
    genres: genres,
    tags: tags,
    status: raw.status ? String(raw.status) : '',
    chapters: typeof raw.chapters === 'number' ? raw.chapters : null,
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    coverImage: raw.coverImage || raw.coverUrl || raw.cover || '',
    coverClass: raw.coverClass || `cover-${primaryGenre}`,
    coverIcon: raw.coverIcon || (ICONS[primaryGenre] ? primaryGenre : 'literary'),
  };
}

// ===== INITIALIZATION =====
function init() {
  renderGenres();
  bindEvents();
  loadState();
}

function loadState() {
  try {
    const saved = localStorage.getItem('novelswipe_shortlist');
    if (saved) {
      state.shortlist = JSON.parse(saved);
      updateBadge();
    }
  } catch (_) {}
}

function saveState() {
  try {
    localStorage.setItem('novelswipe_shortlist', JSON.stringify(state.shortlist));
  } catch (_) {}
}

// ===== GENRE SELECTION =====
function renderGenres() {
  dom.genreGrid.innerHTML = GENRES.map(g =>
    `<button class="genre-chip" data-genre="${g.id}" id="genre-${g.id}"><span class="genre-icon">${ICONS[g.id]}</span>${g.label}</button>`
  ).join('');
}

function toggleGenre(genreId) {
  if (state.selectedGenres.has(genreId)) {
    state.selectedGenres.delete(genreId);
  } else {
    state.selectedGenres.add(genreId);
  }
  // Update UI
  $$('.genre-chip').forEach(chip => {
    chip.classList.toggle('selected', state.selectedGenres.has(chip.dataset.genre));
  });
  dom.btnStart.disabled = state.selectedGenres.size === 0;
}

// ===== SCREEN MANAGEMENT =====
function showScreen(screenId) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  $(`#screen-${screenId}`).classList.add('active');
}

// ===== DECK BUILDING =====
function buildDeck() {
  const normalized = NOVELS.map(normalizeNovel).filter(Boolean);
  const filtered = normalized.filter(n =>
    n.genres.some(g => state.selectedGenres.has(g))
  );
  // Shuffle
  state.deck = [...filtered].sort(() => Math.random() - 0.5);
  state.currentIndex = 0;
  state.history = [];
  dom.btnUndo.disabled = true;
}

// ===== START SWIPING =====
function startSwiping() {
  buildDeck();
  showScreen('swipe');
  renderCards();
}

// ===== CARD RENDERING =====
function renderCards() {
  // Clear existing cards
  dom.swipeArea.querySelectorAll('.novel-card').forEach(c => c.remove());

  if (state.currentIndex >= state.deck.length) {
    showEmptyState();
    return;
  }

  hideEmptyState();
  dom.swipeControls.style.display = '';
  dom.swipeHint.style.display = '';

  // Render up to 3 cards (stacked)
  const cardsToShow = Math.min(3, state.deck.length - state.currentIndex);
  for (let i = cardsToShow - 1; i >= 0; i--) {
    const novel = state.deck[state.currentIndex + i];
    const card = createCardElement(novel);
    if (i === 0) {
      card.classList.add('top-card');
      setupSwipeGesture(card, novel);
    } else if (i === 1) {
      card.classList.add('stack-1');
    } else {
      card.classList.add('stack-2');
    }
    dom.swipeArea.prepend(card);
  }
}

function createCardElement(rawNovel) {
  const novel = normalizeNovel(rawNovel);
  const card = document.createElement('div');
  card.className = 'novel-card';
  card.id = `card-${novel.id}`;

  // Cover: image if available, else clothbound emblem
  const coverHtml = novel.coverImage
    ? `<img src="${novel.coverImage}" alt="${novel.title}" class="card-cover-img" loading="lazy" />`
    : `<div class="card-cover-bg ${novel.coverClass || 'cover-default'}"><span class="cover-icon">${ICONS[novel.coverIcon] || ICONS.literary}</span></div>`;

  // Optional status badge
  const statusHtml = novel.status
    ? `<div class="card-status status-${novel.status.toLowerCase()}">${novel.status}</div>`
    : '';

  // Optional author
  const authorHtml = novel.author
    ? `<p class="card-author">by ${novel.author}</p>`
    : '';

  // Optional tags
  const tagsHtml = novel.tags && novel.tags.length > 0
    ? `<div class="card-tags">${novel.tags.map(t => `<span class="card-tag">${t}</span>`).join('')}</div>`
    : '';

  // Optional meta items (chapters, rating, genres)
  const metaItems = [];
  if (novel.chapters !== null) {
    metaItems.push(`<span class="card-meta-item">${ICONS.chapters} ${novel.chapters} chapters</span>`);
  }
  if (novel.rating !== null) {
    metaItems.push(`<span class="card-meta-item">${ICONS.rating} ${novel.rating}</span>`);
  }
  if (novel.genres && novel.genres.length > 0) {
    const genreLabels = novel.genres.map(g => GENRES.find(x => x.id === g)?.label || g).join(', ');
    metaItems.push(`<span class="card-meta-item">${genreLabels}</span>`);
  }
  const metaHtml = metaItems.length > 0
    ? `<div class="card-meta">${metaItems.join('')}</div>`
    : '';

  card.innerHTML = `
    <div class="card-cover">
      ${coverHtml}
      <div class="card-cover-overlay"></div>
      <div class="card-stamp like-stamp">SAVE</div>
      <div class="card-stamp skip-stamp">SKIP</div>
      ${statusHtml}
    </div>
    <div class="card-body">
      <h2 class="card-title">${novel.title}</h2>
      ${authorHtml}
      ${tagsHtml}
      <p class="card-synopsis" title="Click or press Enter to expand/collapse synopsis" tabindex="0" role="button" aria-expanded="false">${novel.synopsis}</p>
      ${metaHtml}
    </div>
  `;

  // Click / Enter on synopsis to expand long descriptions
  const synopsisEl = card.querySelector('.card-synopsis');
  if (synopsisEl) {
    const toggleExpand = (e) => {
      e.stopPropagation();
      const isExpanded = synopsisEl.classList.toggle('expanded');
      synopsisEl.setAttribute('aria-expanded', isExpanded);
    };
    synopsisEl.addEventListener('click', toggleExpand);
    synopsisEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleExpand(e);
      }
    });
  }

  return card;
}

// ===== SWIPE GESTURE =====
function setupSwipeGesture(card, novel) {
  let startX = 0, startY = 0, currentX = 0, isDragging = false;
  const THRESHOLD = 100;  // px to trigger action

  function onPointerDown(e) {
    if (card.classList.contains('animating')) return;
    isDragging = true;
    startX = e.clientX || e.touches?.[0]?.clientX || 0;
    startY = e.clientY || e.touches?.[0]?.clientY || 0;
    card.classList.add('dragging');
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    const clientX = e.clientX || e.touches?.[0]?.clientX || 0;
    currentX = clientX - startX;
    const rotation = currentX * 0.08;
    const opacity = Math.max(0, 1 - Math.abs(currentX) / 400);
    card.style.transform = `translateX(${currentX}px) rotate(${rotation}deg)`;

    // Show stamp
    const likeStamp = card.querySelector('.like-stamp');
    const skipStamp = card.querySelector('.skip-stamp');
    if (currentX > 50) {
      likeStamp.style.opacity = Math.min(1, (currentX - 50) / 80);
      skipStamp.style.opacity = 0;
    } else if (currentX < -50) {
      skipStamp.style.opacity = Math.min(1, (Math.abs(currentX) - 50) / 80);
      likeStamp.style.opacity = 0;
    } else {
      likeStamp.style.opacity = 0;
      skipStamp.style.opacity = 0;
    }
  }

  function onPointerUp() {
    if (!isDragging) return;
    isDragging = false;
    card.classList.remove('dragging');

    if (currentX > THRESHOLD) {
      animateCardOut(card, 'right', () => shortlistNovel(novel));
    } else if (currentX < -THRESHOLD) {
      animateCardOut(card, 'left', () => skipNovel(novel));
    } else {
      // Snap back
      card.style.transition = 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)';
      card.style.transform = '';
      card.querySelector('.like-stamp').style.opacity = 0;
      card.querySelector('.skip-stamp').style.opacity = 0;
      setTimeout(() => { card.style.transition = ''; }, 350);
    }
    currentX = 0;
  }

  // Mouse events
  card.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);

  // Touch events
  card.addEventListener('touchstart', (e) => onPointerDown(e.touches[0]), { passive: true });
  window.addEventListener('touchmove', (e) => onPointerMove(e.touches[0]), { passive: true });
  window.addEventListener('touchend', onPointerUp);

  // Cleanup on card removal
  card._cleanup = () => {
    window.removeEventListener('mousemove', onPointerMove);
    window.removeEventListener('mouseup', onPointerUp);
    window.removeEventListener('touchmove', onPointerMove);
    window.removeEventListener('touchend', onPointerUp);
  };
}

function animateCardOut(card, direction, callback) {
  card._cleanup?.();
  card.classList.add('animating');
  const x = direction === 'right' ? 600 : -600;
  const rot = direction === 'right' ? 30 : -30;
  card.style.transform = `translateX(${x}px) rotate(${rot}deg)`;
  card.style.opacity = '0';
  setTimeout(() => {
    card.remove();
    callback();
  }, 400);
}

// ===== ACTIONS =====
function shortlistNovel(novel) {
  if (!state.shortlist.find(n => n.id === novel.id)) {
    state.shortlist.push(novel);
    saveState();
    updateBadge();
    showToast(`"${novel.title}" added to shortlist`);
  }
  state.history.push({ novel, action: 'shortlist' });
  dom.btnUndo.disabled = false;
  advanceCard();
}

function skipNovel(novel) {
  state.history.push({ novel, action: 'skip' });
  dom.btnUndo.disabled = false;
  advanceCard();
}

function advanceCard() {
  state.currentIndex++;
  renderCards();
}

function undoAction() {
  if (state.history.length === 0) return;
  const last = state.history.pop();
  dom.btnUndo.disabled = state.history.length === 0;

  // Remove from shortlist if it was shortlisted
  if (last.action === 'shortlist') {
    state.shortlist = state.shortlist.filter(n => n.id !== last.novel.id);
    saveState();
    updateBadge();
  }

  state.currentIndex--;
  renderCards();
  showToast('Action undone');
}

// ===== BUTTON SWIPE =====
function handleButtonSkip() {
  const topCard = dom.swipeArea.querySelector('.top-card');
  if (!topCard || state.currentIndex >= state.deck.length) return;
  const novel = state.deck[state.currentIndex];
  animateCardOut(topCard, 'left', () => skipNovel(novel));
}

function handleButtonShortlist() {
  const topCard = dom.swipeArea.querySelector('.top-card');
  if (!topCard || state.currentIndex >= state.deck.length) return;
  const novel = state.deck[state.currentIndex];
  animateCardOut(topCard, 'right', () => shortlistNovel(novel));
}

// ===== SHORTLIST VIEW =====
function renderShortlist() {
  if (state.shortlist.length === 0) {
    dom.shortlistEmpty.style.display = '';
    dom.shortlistGrid.innerHTML = '';
    return;
  }
  dom.shortlistEmpty.style.display = 'none';
  dom.shortlistGrid.innerHTML = state.shortlist.map((rawNovel, idx) => {
    const novel = normalizeNovel(rawNovel);
    const coverHtml = novel.coverImage
      ? `<img src="${novel.coverImage}" alt="${novel.title}" class="card-cover-img" />`
      : `<div class="card-cover-bg ${novel.coverClass || 'cover-default'}"><span class="cover-icon cover-icon-sm">${ICONS[novel.coverIcon] || ICONS.literary}</span></div>`;

    const authorHtml = novel.author
      ? `<p class="card-author">by ${novel.author}</p>`
      : '';

    const tagsHtml = novel.tags && novel.tags.length > 0
      ? `<div class="card-tags">${novel.tags.slice(0, 3).map(t => `<span class="card-tag">${t}</span>`).join('')}</div>`
      : '';

    const metaItems = [];
    if (novel.chapters !== null) {
      metaItems.push(`<span class="card-meta-item">${ICONS.chapters} ${novel.chapters} ch</span>`);
    }
    if (novel.rating !== null) {
      metaItems.push(`<span class="card-meta-item">${ICONS.rating} ${novel.rating}</span>`);
    }
    if (novel.status) {
      metaItems.push(`<span class="card-meta-item status-${novel.status.toLowerCase()}">${novel.status}</span>`);
    }

    return `
      <div class="shortlist-item" style="animation-delay: ${idx * 0.05}s" id="shortlist-${novel.id}">
        <div class="shortlist-item-cover">
          ${coverHtml}
        </div>
        <div class="shortlist-item-info">
          <h4>${novel.title}</h4>
          ${authorHtml}
          ${tagsHtml}
          <div class="card-meta">
            ${metaItems.join('')}
          </div>
        </div>
        <div class="shortlist-item-actions">
          <button class="btn-remove" data-novel-id="${novel.id}" aria-label="Remove ${novel.title} from shortlist" title="Remove from shortlist">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Bind remove buttons
  dom.shortlistGrid.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.novelId;
      removeFromShortlist(id);
    });
  });
}

function removeFromShortlist(id) {
  state.shortlist = state.shortlist.filter(n => String(n.id) !== String(id));
  saveState();
  updateBadge();
  renderShortlist();
  showToast('Removed from shortlist');
}

function clearShortlist() {
  if (state.shortlist.length === 0) return;
  state.shortlist = [];
  saveState();
  updateBadge();
  renderShortlist();
  showToast('Shortlist cleared');
}

// ===== EMPTY / BADGE =====
function showEmptyState() {
  dom.emptyState.style.display = '';
  dom.swipeControls.style.display = 'none';
  dom.swipeHint.style.display = 'none';
}

function hideEmptyState() {
  dom.emptyState.style.display = 'none';
}

function updateBadge() {
  const count = state.shortlist.length;
  dom.shortlistBadge.textContent = count;
  dom.shortlistBadge.classList.toggle('visible', count > 0);
  dom.btnShortlistView.setAttribute('aria-label', `View shortlist, ${count} item${count === 1 ? '' : 's'} saved`);
}

// ===== TOAST =====
let toastTimer = null;
function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2200);
}

// ===== EVENT BINDINGS =====
function bindEvents() {
  // Genre selection
  dom.genreGrid.addEventListener('click', (e) => {
    const chip = e.target.closest('.genre-chip');
    if (chip) toggleGenre(chip.dataset.genre);
  });

  // Start
  dom.btnStart.addEventListener('click', startSwiping);

  // Swipe controls
  dom.btnSkip.addEventListener('click', handleButtonSkip);
  dom.btnShortlist.addEventListener('click', handleButtonShortlist);
  dom.btnUndo.addEventListener('click', undoAction);

  // Shortlist view
  dom.btnShortlistView.addEventListener('click', () => {
    state.previousScreen = document.querySelector('.screen.active')?.id.replace('screen-', '') || 'swipe';
    renderShortlist();
    showScreen('shortlist');
  });

  // Back from shortlist
  dom.btnBackSwipe.addEventListener('click', () => {
    showScreen(state.previousScreen);
  });

  // Clear shortlist
  dom.btnClear.addEventListener('click', clearShortlist);

  // Empty state buttons
  dom.btnNewGenres.addEventListener('click', () => {
    showScreen('welcome');
  });

  dom.btnViewShortlistEmpty.addEventListener('click', () => {
    state.previousScreen = 'swipe';
    renderShortlist();
    showScreen('shortlist');
  });

  // Logo → home
  dom.logoHome.addEventListener('click', () => {
    showScreen('welcome');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const activeScreen = document.querySelector('.screen.active');

    if (activeScreen?.id === 'screen-swipe') {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleButtonSkip();
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleButtonShortlist();
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        undoAction();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        dom.btnShortlistView.click();
      }
    } else if (activeScreen?.id === 'screen-shortlist') {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        dom.btnBackSwipe.click();
      }
    } else if (activeScreen?.id === 'screen-welcome') {
      if (e.key === 'Enter' && !dom.btnStart.disabled) {
        e.preventDefault();
        dom.btnStart.click();
      }
    }
  });
}

// ===== LAUNCH =====
document.addEventListener('DOMContentLoaded', init);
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
