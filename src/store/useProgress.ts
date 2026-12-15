import { useCallback, useEffect, useState } from 'react';
import type {
  AnswerEntry,
  DashboardTargetMode,
  ExamAttemptRecord,
  OptionKey,
  ProgressState,
  ScopeId,
  ThemeMode,
} from '../types';

const STORAGE_KEY = 'phys103_theo_progress_v1';
const THEME_KEY = 'phys103_theo_theme_v1';

const DEFAULT_STATE: ProgressState = {
  version: 1,
  theme: 'light',
  answers: {},
  bookmarks: {},
  examHistory: [],
  lastQuestionId: null,
  dashboardTargetMode: 'all',
  dashboardLastExamType: 'final',
  dashboardLastCount: 8,
};

function sanitizeTargetMode(val: unknown): DashboardTargetMode {
  if (val === 'mid1' || val === 'mid2' || val === 'final' || val === 'last_x') return val;
  return 'all';
}

function sanitizeLastExamType(val: unknown): ScopeId {
  if (val === 'mid1' || val === 'mid2' || val === 'final') return val;
  return 'final';
}

function readInitialState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const savedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        theme: savedTheme === 'dark' ? 'dark' : 'light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      version: 1,
      theme: savedTheme === 'dark' || parsed.theme === 'dark' ? 'dark' : 'light',
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      lastQuestionId: typeof parsed.lastQuestionId === 'string' ? parsed.lastQuestionId : null,
      dashboardTargetMode: sanitizeTargetMode(parsed.dashboardTargetMode),
      dashboardLastExamType: sanitizeLastExamType(parsed.dashboardLastExamType),
      dashboardLastCount:
        typeof parsed.dashboardLastCount === 'number' && parsed.dashboardLastCount >= 1
          ? Math.round(parsed.dashboardLastCount)
          : 8,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(readInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.setItem(THEME_KEY, state.theme);
    } catch {
      // Ignore storage quota errors
    }
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const recordAnswer = useCallback((questionId: string, selected: OptionKey, correctOption: OptionKey) => {
    const isCorrect = selected === correctOption;
    const now = new Date().toISOString();
    setState((prev) => {
      const old = prev.answers[questionId];
      const entry: AnswerEntry = {
        selected,
        correct: isCorrect,
        attempts: (old?.attempts ?? 0) + 1,
        updatedAt: now,
      };
      return {
        ...prev,
        lastQuestionId: questionId,
        answers: { ...prev.answers, [questionId]: entry },
      };
    });
  }, []);

  const setLastQuestionId = useCallback((questionId: string) => {
    setState((prev) => (prev.lastQuestionId === questionId ? prev : { ...prev, lastQuestionId: questionId }));
  }, []);

  const setDashboardTarget = useCallback(
    (mode: DashboardTargetMode, lastExamType?: ScopeId, lastCount?: number) => {
      setState((prev) => ({
        ...prev,
        dashboardTargetMode: mode,
        dashboardLastExamType: lastExamType ?? prev.dashboardLastExamType ?? 'final',
        dashboardLastCount:
          typeof lastCount === 'number' && lastCount >= 1
            ? Math.round(lastCount)
            : prev.dashboardLastCount ?? 8,
      }));
    },
    []
  );

  const toggleBookmark = useCallback((questionId: string) => {
    setState((prev) => {
      const next = { ...prev.bookmarks };
      if (next[questionId]) {
        delete next[questionId];
      } else {
        next[questionId] = true;
      }
      return { ...prev, bookmarks: next };
    });
  }, []);

  const recordExamAttempt = useCallback((attempt: ExamAttemptRecord) => {
    setState((prev) => ({
      ...prev,
      examHistory: [attempt, ...prev.examHistory].slice(0, 30),
    }));
  }, []);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importProgressJson = useCallback((rawJson: string, mode: 'merge' | 'replace'): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<ProgressState>;
      if (!parsed || typeof parsed !== 'object') return false;
      setState((prev) => {
        if (mode === 'replace') {
          return {
            version: 1,
            theme: parsed.theme === 'dark' ? 'dark' : 'light',
            answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
            bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
            examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
            lastQuestionId: typeof parsed.lastQuestionId === 'string' ? parsed.lastQuestionId : null,
            dashboardTargetMode: sanitizeTargetMode(parsed.dashboardTargetMode),
            dashboardLastExamType: sanitizeLastExamType(parsed.dashboardLastExamType),
            dashboardLastCount:
              typeof parsed.dashboardLastCount === 'number' && parsed.dashboardLastCount >= 1
                ? Math.round(parsed.dashboardLastCount)
                : 8,
          };
        }
        return {
          ...prev,
          answers: { ...prev.answers, ...(parsed.answers || {}) },
          bookmarks: { ...prev.bookmarks, ...(parsed.bookmarks || {}) },
          examHistory: [...(parsed.examHistory || []), ...prev.examHistory].slice(0, 30),
        };
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setState((prev) => ({ ...DEFAULT_STATE, theme: prev.theme }));
  }, []);

  return {
    state,
    toggleTheme,
    recordAnswer,
    setLastQuestionId,
    setDashboardTarget,
    toggleBookmark,
    recordExamAttempt,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
