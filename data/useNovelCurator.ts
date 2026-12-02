import { useState, useCallback, useMemo } from 'react';
import { NovelCuratorEngine } from './LogicEngine';
import { Novel, FilterPreferences, CandidateViewModel } from './types';

export interface UseNovelCuratorReturn {
  currentNovel: Novel | null;
  remainingCount: number;
  evaluatedCount: number;
  shortlistCount: number;
  isComplete: boolean;
  shortlist: Novel[];
  
  applyFilters: (prefs: FilterPreferences) => void;
  handleSkip: () => void;
  handleShortlist: () => void;
  resetSession: () => void;
}

export const useNovelCurator = (rawCatalogue: Novel[]): UseNovelCuratorReturn => {
  const engine = useMemo(() => new NovelCuratorEngine(rawCatalogue), [rawCatalogue]);

  const [viewModel, setViewModel] = useState<CandidateViewModel>(() => engine.getViewModel());
  const [shortlist, setShortlist] = useState<Novel[]>([]);
  const [activeFilters, setActiveFilters] = useState<FilterPreferences>({ selectedGenres: [] });

  const applyFilters = useCallback((prefs: FilterPreferences) => {
    setActiveFilters(prefs);
    const initialVm = engine.initializeSession(prefs);
    setViewModel(initialVm);
    setShortlist(engine.getShortlist());
  }, [engine]);

  const handleSkip = useCallback(() => {
    const updatedVm = engine.submitDecision('SKIP');
    setViewModel(updatedVm);
    setShortlist(engine.getShortlist());
  }, [engine]);

  const handleShortlist = useCallback(() => {
    const updatedVm = engine.submitDecision('SHORTLIST');
    setViewModel(updatedVm);
    setShortlist(engine.getShortlist());
  }, [engine]);

  const resetSession = useCallback(() => {
    const freshVm = engine.initializeSession(activeFilters);
    setViewModel(freshVm);
    setShortlist(engine.getShortlist());
  }, [engine, activeFilters]);

  return {
    currentNovel: viewModel.currentNovel,
    remainingCount: viewModel.remainingCount,
    evaluatedCount: viewModel.evaluatedCount,
    shortlistCount: viewModel.shortlistCount,
    isComplete: viewModel.isComplete,
    shortlist,
    applyFilters,
    handleSkip,
    handleShortlist,
    resetSession
  };
};