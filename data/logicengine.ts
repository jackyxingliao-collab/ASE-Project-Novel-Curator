import { Novel, FilterPreferences, SessionState, UserAction, CandidateViewModel } from './types';

export class NovelCuratorEngine {
  private rawCatalogue: Novel[];
  private state: SessionState;

  constructor(catalogue: Novel[]) {
    this.rawCatalogue = this.validateCatalogue(catalogue);
    this.state = this.createInitialState([]);
  }

  /**
   * Sanitizes and validates dataset entries against missing/null fields
   */
  private validateCatalogue(data: any[]): Novel[] {
    if (!Array.isArray(data)) return [];
    return data.map((item, idx) => ({
      id: item.id || `novel-fallback-${idx}`,
      title: item.title || 'Untitled Novel',
      author: item.author || 'Unknown Author',
      synopsis: item.synopsis || 'No synopsis available.',
      genres: Array.isArray(item.genres) ? item.genres : [],
      tags: Array.isArray(item.tags) ? item.tags : [],
      status: item.status || 'unknown',
      coverUrl: item.coverUrl || '',
      sourceUrl: item.sourceUrl || '#',
      sourceName: item.sourceName || 'Unknown',
      retrievedAt: item.retrievedAt || new Date().toISOString(),
      reuseTerms: item.reuseTerms || '',
      isFictional: Boolean(item.isFictional)
    }));
  }

  private createInitialState(queue: Novel[]): SessionState {
    return {
      candidateQueue: queue,
      currentIndex: 0,
      shortlist: [],
      skippedIds: new Set<string>(),
      evaluatedCount: 0,
      startTime: Date.now(),
      isComplete: queue.length === 0
    };
  }

  /**
   * Filter catalogue based on user preferences and initialize session queue
   */
  public initializeSession(prefs: FilterPreferences): CandidateViewModel {
    let filtered = [...this.rawCatalogue];

    if (prefs.selectedGenres && prefs.selectedGenres.length > 0) {
      filtered = filtered.filter(novel =>
        prefs.selectedGenres.some(genre => 
          novel.genres.map(g => g.toLowerCase()).includes(genre.toLowerCase())
        )
      );
    }

    if (prefs.selectedTags && prefs.selectedTags.length > 0) {
      filtered = filtered.filter(novel =>
        prefs.selectedTags!.every(tag =>
          novel.tags.map(t => t.toLowerCase()).includes(tag.toLowerCase())
        )
      );
    }

    if (prefs.statusFilter && prefs.statusFilter !== 'all') {
      filtered = filtered.filter(novel => 
        novel.status.toLowerCase() === prefs.statusFilter!.toLowerCase()
      );
    }

    if (prefs.searchQuery && prefs.searchQuery.trim() !== '') {
      const q = prefs.searchQuery.toLowerCase();
      filtered = filtered.filter(novel =>
        novel.title.toLowerCase().includes(q) || novel.author.toLowerCase().includes(q)
      );
    }

    this.state = this.createInitialState(filtered);
    return this.getViewModel();
  }

  /**
   * Processes Skip or Shortlist actions and yields next candidate card
   */
  public submitDecision(action: UserAction): CandidateViewModel {
    if (this.state.isComplete || this.state.currentIndex >= this.state.candidateQueue.length) {
      this.state.isComplete = true;
      return this.getViewModel();
    }

    const currentNovel = this.state.candidateQueue[this.state.currentIndex];

    if (action === 'SHORTLIST') {
      this.state.shortlist.push(currentNovel);
    } else if (action === 'SKIP') {
      this.state.skippedIds.add(currentNovel.id);
    }

    this.state.evaluatedCount += 1;
    this.state.currentIndex += 1;

    if (this.state.currentIndex >= this.state.candidateQueue.length) {
      this.state.isComplete = true;
    }

    return this.getViewModel();
  }

  public getViewModel(): CandidateViewModel {
    const isEnd = this.state.currentIndex >= this.state.candidateQueue.length;
    return {
      currentNovel: isEnd ? null : this.state.candidateQueue[this.state.currentIndex],
      remainingCount: Math.max(0, this.state.candidateQueue.length - this.state.currentIndex),
      evaluatedCount: this.state.evaluatedCount,
      shortlistCount: this.state.shortlist.length,
      isComplete: isEnd || this.state.isComplete
    };
  }

  public getShortlist(): Novel[] {
    return [...this.state.shortlist];
  }
}