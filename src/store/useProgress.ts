import { useCallback, useEffect, useState } from 'react';
import { addDaysLocalIso, todayLocalIso } from '../utils/planGenerator';
import type {
  AnswerEntry,
  AutoStudyPlan,
  CustomSkillList,
  DashboardTargetMode,
  ExamAttemptRecord,
  LearnerGoalTarget,
  LearnerProfile,
  LessonProgressState,
  MistakeReason,
  OptionKey,
  ProgressState,
  QuickCheckAnswerEntry,
  ScopeId,
  SkillStudyStatus,
  ThemeMode,
} from '../types';

export { todayLocalIso };

const STORAGE_KEY = 'phys103_theo_progress_v1';
const THEME_KEY = 'phys103_theo_theme_v1';

const DEFAULT_PROFILE: LearnerProfile = {
  name: '',
  goalTarget: 'final',
  examDate: '',
  dailyGoal: 15,
  onboarded: false,
};

const DEFAULT_LESSON_PROGRESS: LessonProgressState = {
  completedSteps: {},
  quickCheckAnswers: {},
  lastChapterId: null,
  lastStepByChapter: {},
};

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
  recentFinalsCount: 8,
  profile: DEFAULT_PROFILE,
  foundationRead: {},
  skillStatus: {},
  skillNotes: {},
  questionNotes: {},
  dailyActivity: {},
  suggestedProblemsDone: {},
  lessonProgress: DEFAULT_LESSON_PROGRESS,
  studyPlan: {
    autoPlan: null,
    customLists: [],
  },
};

function sanitizeTargetMode(val: unknown): DashboardTargetMode {
  if (val === 'mid1' || val === 'mid2' || val === 'final' || val === 'last_x') return val;
  return 'all';
}

function sanitizeGoalTarget(val: unknown): LearnerGoalTarget {
  if (val === 'mid1' || val === 'mid2' || val === 'final' || val === 'all') return val;
  return 'final';
}

function sanitizeLastExamType(val: unknown): ScopeId {
  if (val === 'mid1' || val === 'mid2' || val === 'final') return val;
  return 'final';
}

function sanitizeProfile(raw: unknown): LearnerProfile {
  if (!raw || typeof raw !== 'object') return DEFAULT_PROFILE;
  const p = raw as Partial<LearnerProfile>;
  return {
    name: typeof p.name === 'string' ? p.name.slice(0, 40) : '',
    goalTarget: sanitizeGoalTarget(p.goalTarget),
    examDate: typeof p.examDate === 'string' ? p.examDate.slice(0, 10) : '',
    dailyGoal:
      typeof p.dailyGoal === 'number' && p.dailyGoal >= 1
        ? Math.min(100, Math.round(p.dailyGoal))
        : 15,
    onboarded: Boolean(p.onboarded),
  };
}

function sanitizeMistakeReason(val: unknown): MistakeReason | undefined {
  if (val === 'formula' || val === 'units' || val === 'sign' || val === 'reading') return val;
  return undefined;
}

function sanitizeAnswers(raw: unknown): Record<string, AnswerEntry> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, AnswerEntry> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const e = v as Partial<AnswerEntry>;
    if (e.selected !== 'A' && e.selected !== 'B' && e.selected !== 'C' && e.selected !== 'D' && e.selected !== 'E') {
      continue;
    }
    const clean: AnswerEntry = {
      selected: e.selected,
      correct: Boolean(e.correct),
      attempts: typeof e.attempts === 'number' && Number.isFinite(e.attempts) && e.attempts >= 1 ? Math.round(e.attempts) : 1,
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : '',
    };
    const reason = sanitizeMistakeReason(e.mistakeReason);
    if (reason) clean.mistakeReason = reason;
    if (typeof e.nextReviewAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.nextReviewAt)) {
      clean.nextReviewAt = e.nextReviewAt;
    }
    if (typeof e.intervalDays === 'number' && Number.isFinite(e.intervalDays) && e.intervalDays >= 1) {
      clean.intervalDays = Math.round(e.intervalDays);
    }
    out[k] = clean;
  }
  return out;
}

function sanitizeSuggestedProblemsDone(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === true) out[k] = true;
  }
  return out;
}

function nextSpacedInterval(prevInterval?: number): number {
  if (!prevInterval || prevInterval < 1) return 1;
  if (prevInterval < 3) return 3;
  if (prevInterval < 7) return 7;
  return 14;
}

function buildNextAnswerEntry(
  old: AnswerEntry | undefined,
  selected: OptionKey,
  correctOption: OptionKey,
  now: string,
  today: string
): AnswerEntry {
  const isCorrect = selected === correctOption;
  const entry: AnswerEntry = {
    selected,
    correct: isCorrect,
    attempts: (old?.attempts ?? 0) + 1,
    updatedAt: now,
  };
  if (!isCorrect) {
    entry.intervalDays = 1;
    entry.nextReviewAt = addDaysLocalIso(today, 1);
    if (old?.mistakeReason) {
      entry.mistakeReason = old.mistakeReason;
    }
  } else if (old && (!old.correct || old.nextReviewAt || old.intervalDays)) {
    const nextDays = nextSpacedInterval(old.intervalDays);
    entry.intervalDays = nextDays;
    entry.nextReviewAt = addDaysLocalIso(today, nextDays);
  }
  return entry;
}

function sanitizeLessonProgress(raw: unknown): LessonProgressState {
  if (!raw || typeof raw !== 'object') return DEFAULT_LESSON_PROGRESS;
  const lp = raw as Partial<LessonProgressState>;
  const completedSteps: Record<string, boolean> = {};
  if (lp.completedSteps && typeof lp.completedSteps === 'object') {
    for (const [k, v] of Object.entries(lp.completedSteps)) {
      if (v === true) completedSteps[k] = true;
    }
  }
  const quickCheckAnswers: Record<string, QuickCheckAnswerEntry> = {};
  if (lp.quickCheckAnswers && typeof lp.quickCheckAnswers === 'object') {
    for (const [k, v] of Object.entries(lp.quickCheckAnswers)) {
      if (v && typeof v === 'object' && typeof v.selected === 'string') {
        quickCheckAnswers[k] = {
          selected: v.selected,
          correct: Boolean(v.correct),
          attempts: typeof v.attempts === 'number' && v.attempts >= 1 ? Math.round(v.attempts) : 1,
          updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : '',
        };
      }
    }
  }
  const lastStepByChapter: Record<string, number> = {};
  if (lp.lastStepByChapter && typeof lp.lastStepByChapter === 'object') {
    for (const [k, v] of Object.entries(lp.lastStepByChapter)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        lastStepByChapter[k] = Math.floor(v);
      }
    }
  }
  return {
    completedSteps,
    quickCheckAnswers,
    lastChapterId: typeof lp.lastChapterId === 'string' ? lp.lastChapterId : null,
    lastStepByChapter,
  };
}

function sanitizeStudyPlan(raw: unknown): { autoPlan: AutoStudyPlan | null; customLists: CustomSkillList[] } {
  if (!raw || typeof raw !== 'object') return { autoPlan: null, customLists: [] };
  const s = raw as { autoPlan?: unknown; customLists?: unknown };
  const autoPlan =
    s.autoPlan && typeof s.autoPlan === 'object' && Array.isArray((s.autoPlan as AutoStudyPlan).days)
      ? (s.autoPlan as AutoStudyPlan)
      : null;
  const customLists = Array.isArray(s.customLists)
    ? (s.customLists as CustomSkillList[]).filter((l) => l && typeof l.id === 'string' && Array.isArray(l.skillIds))
    : [];
  return { autoPlan, customLists };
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
      answers: sanitizeAnswers(parsed.answers),
      bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      lastQuestionId: typeof parsed.lastQuestionId === 'string' ? parsed.lastQuestionId : null,
      dashboardTargetMode: sanitizeTargetMode(parsed.dashboardTargetMode),
      dashboardLastExamType: sanitizeLastExamType(parsed.dashboardLastExamType),
      dashboardLastCount:
        typeof parsed.dashboardLastCount === 'number' && parsed.dashboardLastCount >= 1
          ? Math.round(parsed.dashboardLastCount)
          : 8,
      recentFinalsCount:
        typeof parsed.recentFinalsCount === 'number' && parsed.recentFinalsCount >= 1
          ? Math.min(30, Math.round(parsed.recentFinalsCount))
          : 8,
      profile: sanitizeProfile(parsed.profile),
      foundationRead:
        parsed.foundationRead && typeof parsed.foundationRead === 'object' ? parsed.foundationRead : {},
      skillStatus:
        parsed.skillStatus && typeof parsed.skillStatus === 'object' ? parsed.skillStatus : {},
      skillNotes:
        parsed.skillNotes && typeof parsed.skillNotes === 'object' ? parsed.skillNotes : {},
      questionNotes:
        parsed.questionNotes && typeof parsed.questionNotes === 'object' ? parsed.questionNotes : {},
      dailyActivity:
        parsed.dailyActivity && typeof parsed.dailyActivity === 'object' ? parsed.dailyActivity : {},
      suggestedProblemsDone: sanitizeSuggestedProblemsDone(parsed.suggestedProblemsDone),
      lessonProgress: sanitizeLessonProgress(parsed.lessonProgress),
      studyPlan: sanitizeStudyPlan(parsed.studyPlan),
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

  const saveProfile = useCallback(
    (nextProfile: LearnerProfile, recentFinalsCount?: number, generatedPlan?: AutoStudyPlan | null) => {
      const clean = sanitizeProfile({ ...nextProfile, onboarded: true });
      setState((prev) => ({
        ...prev,
        profile: clean,
        dashboardTargetMode: clean.goalTarget,
        recentFinalsCount:
          typeof recentFinalsCount === 'number' && recentFinalsCount >= 1
            ? Math.min(30, Math.round(recentFinalsCount))
            : prev.recentFinalsCount ?? 8,
        studyPlan:
          generatedPlan !== undefined
            ? { ...(prev.studyPlan ?? { autoPlan: null, customLists: [] }), autoPlan: generatedPlan }
            : prev.studyPlan,
      }));
    },
    []
  );

  const setRecentFinalsCount = useCallback((count: number) => {
    const clean = Math.max(1, Math.min(30, Math.round(count) || 8));
    setState((prev) => ({
      ...prev,
      recentFinalsCount: clean,
    }));
  }, []);

  const dismissOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...(prev.profile ?? DEFAULT_PROFILE),
        onboarded: true,
      },
    }));
  }, []);

  const recordAnswer = useCallback(
    (questionId: string, selected: OptionKey, correctOption: OptionKey, skillId?: string) => {
      const now = new Date().toISOString();
      const today = todayLocalIso();
      setState((prev) => {
        const old = prev.answers[questionId];
        const entry = buildNextAnswerEntry(old, selected, correctOption, now, today);
        const prevDaily = prev.dailyActivity ?? {};
        const nextDaily = old
          ? prevDaily
          : { ...prevDaily, [today]: (prevDaily[today] ?? 0) + 1 };

        const prevSkillStatus = prev.skillStatus ?? {};
        const nextSkillStatus =
          skillId && (!prevSkillStatus[skillId] || prevSkillStatus[skillId] === 'not_started')
            ? { ...prevSkillStatus, [skillId]: 'in_progress' as SkillStudyStatus }
            : prevSkillStatus;

        return {
          ...prev,
          lastQuestionId: questionId,
          answers: { ...prev.answers, [questionId]: entry },
          dailyActivity: nextDaily,
          skillStatus: nextSkillStatus,
        };
      });
    },
    []
  );

  const recordExamAnswers = useCallback(
    (entries: Array<{ qId: string; selected: OptionKey; correct: OptionKey; skillId?: string }>) => {
      if (!entries.length) return;
      const now = new Date().toISOString();
      const today = todayLocalIso();
      setState((prev) => {
        const nextAnswers = { ...prev.answers };
        const nextSkillStatus = { ...(prev.skillStatus ?? {}) };
        let newCount = 0;

        for (const item of entries) {
          const old = nextAnswers[item.qId];
          if (!old) newCount += 1;
          nextAnswers[item.qId] = buildNextAnswerEntry(old, item.selected, item.correct, now, today);
          if (item.skillId && (!nextSkillStatus[item.skillId] || nextSkillStatus[item.skillId] === 'not_started')) {
            nextSkillStatus[item.skillId] = 'in_progress';
          }
        }

        const prevDaily = prev.dailyActivity ?? {};
        const nextDaily =
          newCount > 0
            ? { ...prevDaily, [today]: (prevDaily[today] ?? 0) + newCount }
            : prevDaily;

        return {
          ...prev,
          answers: nextAnswers,
          dailyActivity: nextDaily,
          skillStatus: nextSkillStatus,
        };
      });
    },
    []
  );

  const setMistakeReason = useCallback((questionId: string, reason: MistakeReason | undefined) => {
    setState((prev) => {
      const old = prev.answers[questionId];
      if (!old) return prev;
      const nextEntry: AnswerEntry = { ...old };
      if (!reason || old.mistakeReason === reason) {
        delete nextEntry.mistakeReason;
      } else {
        nextEntry.mistakeReason = reason;
      }
      return {
        ...prev,
        answers: { ...prev.answers, [questionId]: nextEntry },
      };
    });
  }, []);

  const toggleSuggestedProblem = useCallback((key: string) => {
    if (!key) return;
    setState((prev) => {
      const next = { ...(prev.suggestedProblemsDone ?? {}) };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = true;
      }
      return {
        ...prev,
        suggestedProblemsDone: next,
      };
    });
  }, []);

  const clearAnswer = useCallback((questionId: string) => {
    setState((prev) => {
      if (!prev.answers[questionId]) return prev;
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[questionId];
      return { ...prev, answers: nextAnswers };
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

  const markFoundationRead = useCallback((key: string, read = true) => {
    setState((prev) => {
      const nextRead = { ...(prev.foundationRead ?? {}) };
      if (read) {
        nextRead[key] = true;
      } else {
        delete nextRead[key];
      }
      const prevSt = prev.skillStatus ?? {};
      const nextSt =
        read && key.startsWith('S') && (!prevSt[key] || prevSt[key] === 'not_started')
          ? { ...prevSt, [key]: 'in_progress' as SkillStudyStatus }
          : prevSt;
      return {
        ...prev,
        foundationRead: nextRead,
        skillStatus: nextSt,
      };
    });
  }, []);

  const setSkillStatus = useCallback((skillId: string, status: SkillStudyStatus) => {
    setState((prev) => ({
      ...prev,
      skillStatus: { ...(prev.skillStatus ?? {}), [skillId]: status },
    }));
  }, []);

  const setSkillNote = useCallback((skillId: string, note: string) => {
    setState((prev) => {
      const next = { ...(prev.skillNotes ?? {}) };
      if (note.trim()) {
        next[skillId] = note;
      } else {
        delete next[skillId];
      }
      return { ...prev, skillNotes: next };
    });
  }, []);

  const setQuestionNote = useCallback((questionId: string, note: string) => {
    setState((prev) => {
      const next = { ...(prev.questionNotes ?? {}) };
      if (note.trim()) {
        next[questionId] = note;
      } else {
        delete next[questionId];
      }
      return { ...prev, questionNotes: next };
    });
  }, []);

  const setAutoPlan = useCallback((plan: AutoStudyPlan | null) => {
    setState((prev) => ({
      ...prev,
      studyPlan: {
        ...(prev.studyPlan ?? { autoPlan: null, customLists: [] }),
        autoPlan: plan,
      },
    }));
  }, []);

  const togglePlanDaySkill = useCallback((dayIndex: number, skillId: string) => {
    setState((prev) => {
      const sp = prev.studyPlan;
      if (!sp?.autoPlan) return prev;
      const days = sp.autoPlan.days.map((d) => {
        if (d.dayIndex !== dayIndex) return d;
        const done = new Set(d.completedSkillIds);
        if (done.has(skillId)) done.delete(skillId);
        else done.add(skillId);
        return { ...d, completedSkillIds: Array.from(done) };
      });
      return {
        ...prev,
        studyPlan: {
          ...sp,
          autoPlan: { ...sp.autoPlan, days },
        },
      };
    });
  }, []);

  const createCustomList = useCallback((name: string, skillIds: string[]) => {
    const cleanName = name.trim();
    if (!cleanName || skillIds.length === 0) return;
    setState((prev) => {
      const sp = prev.studyPlan ?? { autoPlan: null, customLists: [] };
      const item: CustomSkillList = {
        id: `list_${Date.now()}`,
        name: cleanName,
        skillIds: Array.from(new Set(skillIds)),
        completedSkillIds: [],
      };
      return {
        ...prev,
        studyPlan: {
          ...sp,
          customLists: [item, ...sp.customLists],
        },
      };
    });
  }, []);

  const toggleCustomListSkill = useCallback((listId: string, skillId: string) => {
    setState((prev) => {
      const sp = prev.studyPlan;
      if (!sp) return prev;
      const customLists = sp.customLists.map((l) => {
        if (l.id !== listId) return l;
        const done = new Set(l.completedSkillIds);
        if (done.has(skillId)) done.delete(skillId);
        else done.add(skillId);
        return { ...l, completedSkillIds: Array.from(done) };
      });
      return { ...prev, studyPlan: { ...sp, customLists } };
    });
  }, []);

  const deleteCustomList = useCallback((listId: string) => {
    setState((prev) => {
      const sp = prev.studyPlan;
      if (!sp) return prev;
      return {
        ...prev,
        studyPlan: {
          ...sp,
          customLists: sp.customLists.filter((l) => l.id !== listId),
        },
      };
    });
  }, []);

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

  const markLessonStepDone = useCallback((stepId: string) => {
    if (!stepId) return;
    setState((prev) => {
      const lp = prev.lessonProgress ?? DEFAULT_LESSON_PROGRESS;
      if (lp.completedSteps[stepId]) return prev;
      return {
        ...prev,
        lessonProgress: {
          ...lp,
          completedSteps: { ...lp.completedSteps, [stepId]: true },
        },
      };
    });
  }, []);

  const recordQuickCheckAnswer = useCallback((qqId: string, selected: string, correct: boolean) => {
    const now = new Date().toISOString();
    const today = todayLocalIso();
    setState((prev) => {
      const lp = prev.lessonProgress ?? DEFAULT_LESSON_PROGRESS;
      const old = lp.quickCheckAnswers[qqId];
      const entry: QuickCheckAnswerEntry = {
        selected,
        correct,
        attempts: (old?.attempts ?? 0) + 1,
        updatedAt: now,
      };
      const prevDaily = prev.dailyActivity ?? {};
      const nextDaily = old
        ? prevDaily
        : { ...prevDaily, [today]: (prevDaily[today] ?? 0) + 1 };
      return {
        ...prev,
        dailyActivity: nextDaily,
        lessonProgress: {
          ...lp,
          quickCheckAnswers: { ...lp.quickCheckAnswers, [qqId]: entry },
        },
      };
    });
  }, []);

  const clearQuickCheckAnswer = useCallback((qqId: string) => {
    setState((prev) => {
      const lp = prev.lessonProgress ?? DEFAULT_LESSON_PROGRESS;
      if (!lp.quickCheckAnswers[qqId]) return prev;
      const nextAnswers = { ...lp.quickCheckAnswers };
      delete nextAnswers[qqId];
      return {
        ...prev,
        lessonProgress: {
          ...lp,
          quickCheckAnswers: nextAnswers,
        },
      };
    });
  }, []);

  const setLessonCursor = useCallback((chapterId: string, stepIndex: number) => {
    const cleanIdx = Math.max(0, Math.floor(stepIndex));
    setState((prev) => {
      const lp = prev.lessonProgress ?? DEFAULT_LESSON_PROGRESS;
      if (lp.lastChapterId === chapterId && lp.lastStepByChapter[chapterId] === cleanIdx) {
        return prev;
      }
      return {
        ...prev,
        lessonProgress: {
          ...lp,
          lastChapterId: chapterId,
          lastStepByChapter: { ...lp.lastStepByChapter, [chapterId]: cleanIdx },
        },
      };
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
            answers: sanitizeAnswers(parsed.answers),
            bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
            examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
            lastQuestionId: typeof parsed.lastQuestionId === 'string' ? parsed.lastQuestionId : null,
            dashboardTargetMode: sanitizeTargetMode(parsed.dashboardTargetMode),
            dashboardLastExamType: sanitizeLastExamType(parsed.dashboardLastExamType),
            dashboardLastCount:
              typeof parsed.dashboardLastCount === 'number' && parsed.dashboardLastCount >= 1
                ? Math.round(parsed.dashboardLastCount)
                : 8,
            recentFinalsCount:
              typeof parsed.recentFinalsCount === 'number' && parsed.recentFinalsCount >= 1
                ? Math.min(30, Math.round(parsed.recentFinalsCount))
                : 8,
            profile: sanitizeProfile(parsed.profile),
            foundationRead:
              parsed.foundationRead && typeof parsed.foundationRead === 'object' ? parsed.foundationRead : {},
            skillStatus:
              parsed.skillStatus && typeof parsed.skillStatus === 'object' ? parsed.skillStatus : {},
            skillNotes:
              parsed.skillNotes && typeof parsed.skillNotes === 'object' ? parsed.skillNotes : {},
            questionNotes:
              parsed.questionNotes && typeof parsed.questionNotes === 'object' ? parsed.questionNotes : {},
            dailyActivity:
              parsed.dailyActivity && typeof parsed.dailyActivity === 'object' ? parsed.dailyActivity : {},
            suggestedProblemsDone: sanitizeSuggestedProblemsDone(parsed.suggestedProblemsDone),
            lessonProgress: sanitizeLessonProgress(parsed.lessonProgress),
            studyPlan: sanitizeStudyPlan(parsed.studyPlan),
          };
        }
        const prevLp = prev.lessonProgress ?? DEFAULT_LESSON_PROGRESS;
        const incomingLp = parsed.lessonProgress ? sanitizeLessonProgress(parsed.lessonProgress) : null;
        return {
          ...prev,
          profile: parsed.profile ? sanitizeProfile(parsed.profile) : prev.profile,
          recentFinalsCount:
            typeof parsed.recentFinalsCount === 'number' && parsed.recentFinalsCount >= 1
              ? Math.min(30, Math.round(parsed.recentFinalsCount))
              : prev.recentFinalsCount ?? 8,
          answers: { ...prev.answers, ...sanitizeAnswers(parsed.answers) },
          bookmarks: { ...prev.bookmarks, ...(parsed.bookmarks || {}) },
          foundationRead: { ...(prev.foundationRead || {}), ...(parsed.foundationRead || {}) },
          skillStatus: { ...(prev.skillStatus || {}), ...(parsed.skillStatus || {}) },
          skillNotes: { ...(prev.skillNotes || {}), ...(parsed.skillNotes || {}) },
          questionNotes: { ...(prev.questionNotes || {}), ...(parsed.questionNotes || {}) },
          dailyActivity: { ...(prev.dailyActivity || {}), ...(parsed.dailyActivity || {}) },
          suggestedProblemsDone: {
            ...(prev.suggestedProblemsDone || {}),
            ...sanitizeSuggestedProblemsDone(parsed.suggestedProblemsDone),
          },
          lessonProgress: incomingLp
            ? {
                completedSteps: { ...prevLp.completedSteps, ...incomingLp.completedSteps },
                quickCheckAnswers: { ...prevLp.quickCheckAnswers, ...incomingLp.quickCheckAnswers },
                lastChapterId: incomingLp.lastChapterId ?? prevLp.lastChapterId,
                lastStepByChapter: { ...prevLp.lastStepByChapter, ...incomingLp.lastStepByChapter },
              }
            : prevLp,
          studyPlan: parsed.studyPlan ? sanitizeStudyPlan(parsed.studyPlan) : prev.studyPlan,
          examHistory: [...(parsed.examHistory || []), ...prev.examHistory].slice(0, 30),
        };
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
      profile: prev.profile,
    }));
  }, []);

  return {
    state,
    toggleTheme,
    saveProfile,
    setRecentFinalsCount,
    dismissOnboarding,
    recordAnswer,
    recordExamAnswers,
    setMistakeReason,
    toggleSuggestedProblem,
    clearAnswer,
    setLastQuestionId,
    setDashboardTarget,
    markFoundationRead,
    setSkillStatus,
    setSkillNote,
    setQuestionNote,
    setAutoPlan,
    togglePlanDaySkill,
    createCustomList,
    toggleCustomListSkill,
    deleteCustomList,
    toggleBookmark,
    markLessonStepDone,
    recordQuickCheckAnswer,
    clearQuickCheckAnswer,
    setLessonCursor,
    recordExamAttempt,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
