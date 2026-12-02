/**
 * Raw novel metadata schema matching novels.json
 */
export interface Novel {
  id: string;
  title: string;
  author: string;
  synopsis: string;
  genres: string[];
  tags: string[];
  status: 'completed' | 'ongoing' | 'hiatus' | 'cancelled' | string;
  coverUrl: string;
  sourceUrl: string;
  sourceName: string;
  retrievedAt: string;
  reuseTerms: string;
  isFictional: boolean;
}

/**
 * Filter payload passed from UI selection
 */
export interface FilterPreferences {
  selectedGenres: string[];
  selectedTags?: string[];
  statusFilter?: 'all' | 'completed' | 'ongoing';
  searchQuery?: string;
}

/**
 * User decision actions for candidate cards
 */
export type UserAction = 'SKIP' | 'SHORTLIST';

/**
 * Session State Interface tracking discovery metrics
 */
export interface SessionState {
  candidateQueue: Novel[];
  currentIndex: number;
  shortlist: Novel[];
  skippedIds: Set<string>;
  evaluatedCount: number;
  startTime: number;
  isComplete: boolean;
}

/**
 * Contract between Logic Engine and UI Component
 */
export interface CandidateViewModel {
  currentNovel: Novel | null;
  remainingCount: number;
  evaluatedCount: number;
  shortlistCount: number;
  isComplete: boolean;
}