import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { FigureLightbox, resolvePublicUrl } from '../components/FigureLightbox';
import { FormulaDrawer } from '../components/FormulaDrawer';
import { LatexBlock, MathText } from '../components/MathText';
import { PhysicsMiniLab } from '../components/PhysicsMiniLab';
import { computeReadiness } from '../utils/readiness';
import type {
  ChapterLesson,
  LessonProgressState,
  LessonsDataset,
  LessonStep,
  OptionKey,
  PhysDataset,
  ProgressState,
  QuestionItem,
  QuickCheckItem,
  ScopeId,
} from '../types';

export interface LearnTarget {
  chapterId: string | null;
  skillId?: string | null;
  mode?: 'chapters' | 'qq' | 'examNight';
}

interface LearnViewProps {
  dataset: PhysDataset;
  lessonsDataset: LessonsDataset | null;
  lessonsLoading?: boolean;
  progress: ProgressState;
  initialTarget?: LearnTarget | null;
  onTargetConsumed?: () => void;
  onMarkStepDone: (stepId: string) => void;
  onRecordQuickCheck: (qqId: string, selected: string, correct: boolean) => void;
  onClearQuickCheck: (qqId: string) => void;
  onSetLessonCursor: (chapterId: string, stepIndex: number) => void;
  onRecordQuestionAnswer: (
    questionId: string,
    selected: OptionKey,
    correctOption: OptionKey,
    skillId?: string
  ) => void;
  onClearQuestionAnswer: (questionId: string) => void;
  onToggleSuggestedProblem?: (key: string) => void;
  onOpenChapterPractice: (chapterId: string) => void;
}

const EMPTY_LP: LessonProgressState = {
  completedSteps: {},
  quickCheckAnswers: {},
  lastChapterId: null,
  lastStepByChapter: {},
};

function shortChapterCode(chapterId: string): string {
  const m = /^ch(\d+)$/i.exec(chapterId);
  return m ? `Ch. ${m[1]}` : chapterId.toUpperCase();
}

interface QuickCheckCardProps {
  qq: QuickCheckItem;
  chapterCode?: string;
  stepTitle?: string;
  entry?: { selected: string; correct: boolean };
  onSelect: (qqId: string, key: string, correct: boolean) => void;
  onReset: (qqId: string) => void;
}

const QuickCheckCard: React.FC<QuickCheckCardProps> = ({
  qq,
  chapterCode,
  stepTitle,
  entry,
  onSelect,
  onReset,
}) => {
  const answered = Boolean(entry);

  return (
    <div
      data-qq-card={qq.id}
      className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-bold">
            تحقق سريع · {qq.label}
          </span>
          {qq.inCoordinatorSlides && (
            <span className="px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
              من السلايدات
            </span>
          )}
          {chapterCode && (
            <span
              dir="ltr"
              className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-400 font-mono text-[10px] font-bold"
            >
              {chapterCode}
            </span>
          )}
          {stepTitle && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              {stepTitle}
            </span>
          )}
        </div>

        {answered && (
          <button
            type="button"
            onClick={() => onReset(qq.id)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة</span>
          </button>
        )}
      </div>

      <div dir="ltr" className="text-left text-sm leading-relaxed text-slate-900 dark:text-slate-100 overflow-x-hidden">
        <MathText dir="ltr" text={qq.stem} />
      </div>

      {qq.figure && <FigureLightbox paths={[qq.figure]} altPrefix={qq.label} />}

      <div className="space-y-1.5" dir="ltr">
        {qq.options.map((opt) => {
          const isSelected = entry?.selected === opt.key;
          const isCorrect = opt.key === qq.correctOption;
          let cls =
            'border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] hover:border-blue-700 dark:hover:border-blue-500 text-slate-900 dark:text-slate-100';
          if (answered) {
            if (isCorrect) {
              cls =
                'border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200';
            } else if (isSelected) {
              cls =
                'border-rose-500 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200';
            } else {
              cls =
                'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] text-slate-500 dark:text-slate-400';
            }
          }

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelect(qq.id, opt.key, opt.key === qq.correctOption)}
              className={`w-full flex items-start gap-2.5 text-left px-3 py-2 rounded border text-xs sm:text-sm transition-colors cursor-pointer ${cls}`}
            >
              <span
                className={`inline-flex items-center justify-center w-6 h-6 rounded border text-[11px] font-mono font-bold shrink-0 ${
                  answered && isCorrect
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : answered && isSelected && !isCorrect
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-700 dark:text-slate-300'
                }`}
              >
                {opt.key}
              </span>
              <span className="min-w-0 flex-1 pt-0.5 break-words">
                {opt.text && <MathText dir="ltr" text={opt.text} />}
                {opt.figure && (
                  <img
                    src={resolvePublicUrl(opt.figure)}
                    alt={`${qq.label} option ${opt.key}`}
                    loading="lazy"
                    className="mt-1.5 max-h-28 max-w-full object-contain bg-white border border-slate-200 rounded p-1"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`rounded border px-3 py-2.5 text-xs sm:text-[13px] space-y-1 ${
            entry?.correct
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-200'
              : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/25 text-rose-950 dark:text-rose-200'
          }`}
        >
          <div className="font-extrabold">
            {entry?.correct ? 'إجابة صحيحة' : `إجابة خاطئة · الصحيح (${qq.correctOption})`}
          </div>
          <div className="leading-7 text-slate-800 dark:text-slate-200">
            <MathText dir="rtl" text={qq.explanationAr} />
          </div>
        </div>
      )}
    </div>
  );
};

interface LinkedQuestionCardProps {
  q: QuestionItem;
  entry?: { selected: OptionKey; correct: boolean };
  onSelect: (qId: string, selected: OptionKey, correctOption: OptionKey, skillId?: string) => void;
  onReset: (qId: string) => void;
}

const LinkedQuestionCard: React.FC<LinkedQuestionCardProps> = ({
  q,
  entry,
  onSelect,
  onReset,
}) => {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const answered = Boolean(entry);

  return (
    <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
            {q.term} · س {q.qNumber}
          </span>
          <span dir="ltr" className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300">
            {q.skillId}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {q.solution && (
            <>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-amber-500 cursor-pointer"
              >
                <Lightbulb className="w-3 h-3 text-amber-600" />
                <span>تلميح</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSolution((v) => !v)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
              >
                الحل
              </button>
            </>
          )}
          {answered && (
            <button
              type="button"
              onClick={() => onReset(q.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>إعادة</span>
            </button>
          )}
        </div>
      </div>

      <div dir="ltr" className="text-left text-sm leading-relaxed text-slate-900 dark:text-slate-100 overflow-x-hidden">
        <MathText dir="ltr" text={q.stem} />
      </div>

      {q.stemFigures && q.stemFigures.length > 0 && (
        <FigureLightbox paths={q.stemFigures} altPrefix={`${q.term} Q${q.qNumber}`} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" dir="ltr">
        {q.options.map((opt) => {
          const isSelected = entry?.selected === opt.key;
          const isCorrect = opt.key === q.correctOption;
          let cls =
            'border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] hover:border-blue-700 dark:hover:border-blue-500 text-slate-900 dark:text-slate-100';
          if (answered) {
            if (isCorrect) {
              cls =
                'border-emerald-500 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200';
            } else if (isSelected) {
              cls =
                'border-rose-500 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200';
            } else {
              cls =
                'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] text-slate-500 dark:text-slate-400';
            }
          }

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelect(q.id, opt.key, q.correctOption, q.skillId)}
              className={`flex items-start gap-2 text-left px-3 py-2 rounded border text-xs sm:text-sm transition-colors cursor-pointer ${cls}`}
            >
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded border text-[11px] font-mono font-bold shrink-0 ${
                  answered && isCorrect
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : answered && isSelected && !isCorrect
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-700 dark:text-slate-300'
                }`}
              >
                {opt.key}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {opt.text && <MathText dir="ltr" text={opt.text} />}
                {opt.figure && (
                  <img
                    src={resolvePublicUrl(opt.figure)}
                    alt={`Q${q.qNumber} ${opt.key}`}
                    loading="lazy"
                    className="mt-1 max-h-24 max-w-full object-contain bg-white border border-slate-200 rounded p-1"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {showHint && q.solution?.hintAr && (
        <div className="rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2 text-xs leading-6 text-slate-800 dark:text-slate-200">
          <span className="font-extrabold text-amber-900 dark:text-amber-300 ml-1">تلميح:</span>
          <MathText dir="rtl" text={q.solution.hintAr} />
        </div>
      )}

      {showSolution && q.solution && (
        <div className="rounded border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 px-3 py-2.5 text-xs space-y-2 text-slate-800 dark:text-slate-200">
          <div className="font-extrabold text-blue-800 dark:text-blue-300">خطوات الحل</div>
          {(q.solution.rootFormula || q.solution.formula) && (
            <div className="bg-white dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3 py-2 space-y-2">
              {q.solution.rootFormula && (
                <div>
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">القانون الأصلي</div>
                  <LatexBlock tex={q.solution.rootFormula} displayMode={true} />
                </div>
              )}
              {q.solution.formula && q.solution.formula !== q.solution.rootFormula && (
                <div className={q.solution.rootFormula ? 'pt-2 border-t border-slate-200 dark:border-slate-800' : ''}>
                  <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mb-0.5">صيغة الحل</div>
                  <LatexBlock tex={q.solution.formula} displayMode={true} />
                </div>
              )}
            </div>
          )}
          <ol className="list-decimal list-inside space-y-1 leading-6">
            {q.solution.stepsAr.map((st, idx) => (
              <li key={idx}>
                <MathText dir="rtl" text={st} />
              </li>
            ))}
          </ol>
          <div className="pt-1 border-t border-blue-200/70 dark:border-blue-900/60 font-bold text-slate-900 dark:text-slate-100">
            <MathText dir="rtl" text={q.solution.finalAr} />
          </div>
        </div>
      )}
    </div>
  );
};

export const LearnView: React.FC<LearnViewProps> = ({
  dataset,
  lessonsDataset,
  lessonsLoading = false,
  progress,
  initialTarget,
  onTargetConsumed,
  onMarkStepDone,
  onRecordQuickCheck,
  onClearQuickCheck,
  onSetLessonCursor,
  onRecordQuestionAnswer,
  onClearQuestionAnswer,
  onToggleSuggestedProblem,
  onOpenChapterPractice,
}) => {
  const lp = progress.lessonProgress ?? EMPTY_LP;
  const chapters = lessonsDataset?.chapters ?? [];

  const [mode, setMode] = useState<'chapters' | 'qq' | 'examNight' | 'step'>('chapters');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [showComplete, setShowComplete] = useState<boolean>(false);
  const [chapterQqOnly, setChapterQqOnly] = useState<boolean>(false);
  const [exampleOpen, setExampleOpen] = useState<boolean>(false);
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState<boolean>(false);

  // Quick checks bank filters
  const [qqChapterFilter, setQqChapterFilter] = useState<string>('all');
  const [qqSlidesOnly, setQqSlidesOnly] = useState<boolean>(false);
  const [qqUnansweredOnly, setQqUnansweredOnly] = useState<boolean>(false);
  const [qqSearchQuery, setQqSearchQuery] = useState<string>('');

  // Exam night scope
  const defaultEnScope: ScopeId =
    progress.profile?.goalTarget === 'mid1' || progress.profile?.goalTarget === 'mid2'
      ? progress.profile.goalTarget
      : 'final';
  const [enScope, setEnScope] = useState<ScopeId>(defaultEnScope);

  const questionsById = useMemo(
    () => Object.fromEntries(dataset.questions.map((q) => [q.id, q])),
    [dataset.questions]
  );

  const activeChapter: ChapterLesson | null = useMemo(() => {
    if (!selectedChapterId) return null;
    return chapters.find((c) => c.chapterId === selectedChapterId) ?? null;
  }, [chapters, selectedChapterId]);

  const activeStep: LessonStep | null = useMemo(() => {
    if (!activeChapter || showComplete) return null;
    return activeChapter.steps[stepIndex] ?? activeChapter.steps[0] ?? null;
  }, [activeChapter, showComplete, stepIndex]);

  // Apply deep-link target from RoadmapView / PlanView
  useEffect(() => {
    if (!initialTarget || chapters.length === 0) return;
    if (initialTarget.mode === 'qq') {
      setMode('qq');
      setSelectedChapterId(null);
      setShowComplete(false);
      setChapterQqOnly(false);
      onTargetConsumed?.();
      return;
    }
    if (initialTarget.mode === 'examNight') {
      setMode('examNight');
      setSelectedChapterId(null);
      setShowComplete(false);
      setChapterQqOnly(false);
      onTargetConsumed?.();
      return;
    }
    if (initialTarget.chapterId) {
      const ch = chapters.find((c) => c.chapterId === initialTarget.chapterId);
      if (ch) {
        let targetIdx = lp.lastStepByChapter[ch.chapterId] ?? 0;
        if (initialTarget.skillId) {
          const foundIdx = ch.steps.findIndex((s) => s.skillId === initialTarget.skillId);
          if (foundIdx >= 0) targetIdx = foundIdx;
        }
        const safeIdx = Math.max(0, Math.min(ch.steps.length - 1, targetIdx));
        setSelectedChapterId(ch.chapterId);
        setStepIndex(safeIdx);
        setShowComplete(false);
        setChapterQqOnly(false);
        setExampleOpen(false);
        setMode('step');
        onSetLessonCursor(ch.chapterId, safeIdx);
      }
      onTargetConsumed?.();
    }
  }, [chapters, initialTarget, lp.lastStepByChapter, onSetLessonCursor, onTargetConsumed]);

  const openChapter = (ch: ChapterLesson, startIdx?: number) => {
    const saved = lp.lastStepByChapter[ch.chapterId] ?? 0;
    const rawIdx = startIdx !== undefined ? startIdx : saved;
    const safeIdx = Math.max(0, Math.min(ch.steps.length - 1, rawIdx));
    setSelectedChapterId(ch.chapterId);
    setStepIndex(safeIdx);
    setShowComplete(false);
    setChapterQqOnly(false);
    setExampleOpen(false);
    setMode('step');
    onSetLessonCursor(ch.chapterId, safeIdx);
  };

  const goToStep = (idx: number) => {
    if (!activeChapter) return;
    const safeIdx = Math.max(0, Math.min(activeChapter.steps.length - 1, idx));
    setStepIndex(safeIdx);
    setShowComplete(false);
    setExampleOpen(false);
    onSetLessonCursor(activeChapter.chapterId, safeIdx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (!activeChapter || !activeStep) return;
    onMarkStepDone(activeStep.id);
    if (stepIndex < activeChapter.steps.length - 1) {
      const nextIdx = stepIndex + 1;
      setStepIndex(nextIdx);
      setExampleOpen(false);
      onSetLessonCursor(activeChapter.chapterId, nextIdx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowComplete(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (!activeChapter) return;
    if (showComplete) {
      setShowComplete(false);
      setStepIndex(activeChapter.steps.length - 1);
      setExampleOpen(false);
      return;
    }
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  };

  // Keyboard navigation: RTL-safe (ArrowLeft = next, ArrowRight = prev)
  useEffect(() => {
    if (mode !== 'step' || !activeChapter || chapterQqOnly) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'ArrowLeft' && !showComplete) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Flatten all quick checks for bank mode
  const allQuickChecks = useMemo(() => {
    const out: Array<{ qq: QuickCheckItem; chapterId: string; chapterCode: string; stepTitle: string }> = [];
    for (const ch of chapters) {
      const code = shortChapterCode(ch.chapterId);
      for (const st of ch.steps) {
        for (const qq of st.quickChecks) {
          out.push({ qq, chapterId: ch.chapterId, chapterCode: code, stepTitle: st.titleAr });
        }
      }
    }
    return out;
  }, [chapters]);

  const filteredBankQqs = useMemo(() => {
    const qText = qqSearchQuery.trim().toLowerCase();
    return allQuickChecks.filter((item) => {
      if (qqChapterFilter !== 'all' && item.chapterId !== qqChapterFilter) return false;
      if (qqSlidesOnly && !item.qq.inCoordinatorSlides) return false;
      if (qqUnansweredOnly && lp.quickCheckAnswers[item.qq.id]) return false;
      if (qText) {
        const hit =
          item.qq.stem.toLowerCase().includes(qText) ||
          item.qq.label.toLowerCase().includes(qText) ||
          item.stepTitle.toLowerCase().includes(qText) ||
          item.qq.explanationAr.toLowerCase().includes(qText) ||
          item.qq.options.some((o) => o.text.toLowerCase().includes(qText));
        if (!hit) return false;
      }
      return true;
    });
  }, [allQuickChecks, lp.quickCheckAnswers, qqChapterFilter, qqSlidesOnly, qqUnansweredOnly, qqSearchQuery]);

  const examNightReadiness = useMemo(
    () => computeReadiness(dataset, progress.answers, enScope),
    [dataset, progress.answers, enScope]
  );

  if (lessonsLoading) {
    return (
      <div
        data-learn-view="loading"
        className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-xs font-bold text-slate-500"
      >
        جاري التحميل...
      </div>
    );
  }

  if (!lessonsDataset || chapters.length === 0) {
    return (
      <div
        data-learn-view="empty"
        className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-center space-y-2"
      >
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">لا توجد دروس متاحة</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          ملف الدروس غير متوفر حالياً. يمكنك استخدام التدريب والقوانين.
        </p>
      </div>
    );
  }

  const totalStepsDone = chapters.reduce(
    (sum, ch) => sum + ch.steps.filter((s) => lp.completedSteps[s.id]).length,
    0
  );
  const totalQqsAnswered = allQuickChecks.filter((x) => lp.quickCheckAnswers[x.qq.id]).length;

  // --- Mode 1: Chapter Index ---
  if (mode === 'chapters') {
    return (
      <div data-learn-view="chapters" className="space-y-4">
        <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">التعلم</h1>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
              {totalStepsDone}/{lessonsDataset.meta.totalSteps} خطوة
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
              تحقق {totalQqsAnswered}/{lessonsDataset.meta.totalQuickChecks}
            </span>
          </div>

          <div className="inline-flex flex-wrap rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('chapters')}
              className="px-2.5 py-1 rounded font-bold bg-blue-700 text-white cursor-pointer"
            >
              رحلة الفصول
            </button>
            <button
              type="button"
              data-qq-bank-toggle="true"
              onClick={() => setMode('qq')}
              className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              بنك التحقق السريع
            </button>
            <button
              type="button"
              data-exam-night-toggle="true"
              onClick={() => setMode('examNight')}
              className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              ليلة الاختبار
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {chapters.map((ch) => {
            const doneSteps = ch.steps.filter((s) => lp.completedSteps[s.id]).length;
            const totalSteps = ch.steps.length;
            const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

            const chQqs = ch.steps.flatMap((s) => s.quickChecks);
            const qqDone = chQqs.filter((qq) => lp.quickCheckAnswers[qq.id]).length;
            const hasCursor = (lp.lastStepByChapter[ch.chapterId] ?? 0) > 0 || doneSteps > 0;
            const ctaLabel = doneSteps >= totalSteps && totalSteps > 0 ? 'مراجعة' : hasCursor ? 'متابعة' : 'ابدأ';

            return (
              <div
                key={ch.chapterId}
                data-chapter-card={ch.chapterId}
                className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono text-xs font-extrabold text-blue-700 dark:text-blue-400">
                      {shortChapterCode(ch.chapterId)}
                    </span>
                    <span
                      dir="ltr"
                      className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      {ch.sections}
                    </span>
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {ch.titleAr}
                  </h2>
                  <p dir="ltr" className="text-left text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {ch.titleEn}
                  </p>
                </div>

                <div className="space-y-2">
                  {ch.examStats && (
                    <div
                      data-chapter-exam-stats={ch.chapterId}
                      className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tabular-nums"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          ch.examStats.finalProbabilityPct >= 50
                            ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300'
                            : ch.examStats.finalProbabilityPct >= 25
                              ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        النهائي{' '}
                        <span dir="ltr" className="font-mono">
                          {ch.examStats.finalProbabilityPct}%
                        </span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-600 dark:text-slate-300">
                        {ch.examStats.avgFinalQuestions} س/نهائي
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {ch.examStats.totalQuestions} سؤال
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                    <span>
                      {doneSteps}/{totalSteps} خطوة
                    </span>
                    <span>
                      تحقق: {qqDone}/{chQqs.length}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${pct >= 100 ? 'bg-emerald-600' : 'bg-blue-700 dark:bg-blue-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openChapter(ch)}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                        pct >= 100
                          ? 'border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                          : 'bg-blue-700 hover:bg-blue-800 text-white'
                      }`}
                    >
                      {ctaLabel}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // --- Mode 2: Quick Checks Bank ---
  if (mode === 'qq') {
    const slidesCount = allQuickChecks.filter((x) => x.qq.inCoordinatorSlides).length;
    return (
      <div data-learn-view="qq" className="space-y-4">
        <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">بنك التحقق السريع</h1>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
                {filteredBankQqs.length} سؤال
              </span>
            </div>

            <div className="inline-flex flex-wrap rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('chapters')}
                className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                رحلة الفصول
              </button>
              <button
                type="button"
                data-qq-bank-toggle="true"
                onClick={() => setMode('qq')}
                className="px-2.5 py-1 rounded font-bold bg-blue-700 text-white cursor-pointer"
              >
                بنك التحقق السريع
              </button>
              <button
                type="button"
                data-exam-night-toggle="true"
                onClick={() => setMode('examNight')}
                className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                ليلة الاختبار
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            <input
              type="search"
              data-qq-search="true"
              value={qqSearchQuery}
              onChange={(e) => setQqSearchQuery(e.target.value)}
              placeholder="بحث في التحقق السريع..."
              aria-label="بحث في التحقق السريع"
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs text-slate-900 dark:text-slate-100 w-44 sm:w-52 focus:outline-none focus:border-blue-700"
            />
            <button
              type="button"
              onClick={() => setQqChapterFilter('all')}
              className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                qqChapterFilter === 'all'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              الكل
            </button>
            {chapters.map((ch) => (
              <button
                key={ch.chapterId}
                type="button"
                dir="ltr"
                onClick={() => setQqChapterFilter(ch.chapterId)}
                className={`px-2 py-1 rounded border font-mono text-[11px] font-bold cursor-pointer ${
                  qqChapterFilter === ch.chapterId
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {shortChapterCode(ch.chapterId)}
              </button>
            ))}

            <span className="mx-1 text-slate-300 dark:text-slate-700">|</span>

            <button
              type="button"
              onClick={() => setQqSlidesOnly((v) => !v)}
              className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                qqSlidesOnly
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
              }`}
            >
              من السلايدات فقط ({slidesCount})
            </button>

            <button
              type="button"
              onClick={() => setQqUnansweredOnly((v) => !v)}
              className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                qqUnansweredOnly
                  ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              غير محلول
            </button>
          </div>
        </section>

        {filteredBankQqs.length === 0 ? (
          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-center text-xs font-bold text-slate-500">
            لا توجد أسئلة مطابقة للتصفية
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBankQqs.map((item) => (
              <QuickCheckCard
                key={item.qq.id}
                qq={item.qq}
                chapterCode={item.chapterCode}
                stepTitle={item.stepTitle}
                entry={lp.quickCheckAnswers[item.qq.id]}
                onSelect={onRecordQuickCheck}
                onReset={onClearQuickCheck}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- Mode 2b: Exam Night Review ---
  if (mode === 'examNight') {
    const examNightMap = lessonsDataset.examNight ?? {};
    const coordCount = lessonsDataset.meta.coordinatorQuickChecks;
    const suggestedDone = progress.suggestedProblemsDone ?? {};
    const visibleEnChapters = chapters.filter((ch) => {
      const chNum = parseInt(ch.chapterId.replace(/\D+/g, ''), 10);
      if (enScope === 'mid1') return chNum >= 1 && chNum <= 4;
      if (enScope === 'mid2') return chNum >= 5 && chNum <= 8;
      return true;
    });

    return (
      <div data-learn-view="examNight" className="space-y-4">
        <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">ليلة الاختبار</h1>
              <span
                dir="ltr"
                className="px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/35 text-blue-800 dark:text-blue-300 font-mono font-bold tabular-nums"
              >
                {examNightReadiness.estimatedScore} / {examNightReadiness.maxScore}
              </span>
            </div>

            <div className="inline-flex flex-wrap rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('chapters')}
                className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                رحلة الفصول
              </button>
              <button
                type="button"
                data-qq-bank-toggle="true"
                onClick={() => setMode('qq')}
                className="px-2.5 py-1 rounded font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                بنك التحقق السريع
              </button>
              <button
                type="button"
                data-exam-night-toggle="true"
                onClick={() => setMode('examNight')}
                className="px-2.5 py-1 rounded font-bold bg-blue-700 text-white cursor-pointer"
              >
                ليلة الاختبار
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
              {(
                [
                  ['mid1', 'النصفي 1 (15)'],
                  ['mid2', 'النصفي 2 (15)'],
                  ['final', 'النهائي (40)'],
                ] as const
              ).map(([sc, lbl]) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setEnScope(sc)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    enScope === sc ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setQqChapterFilter('all');
                setQqSlidesOnly(true);
                setQqUnansweredOnly(false);
                setMode('qq');
              }}
              className="px-3 py-1.5 rounded border border-amber-400 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-300 text-xs font-bold hover:border-amber-600 cursor-pointer tabular-nums"
            >
              تدريب السلايدات ({coordCount})
            </button>
          </div>
        </section>

        <div className="space-y-3">
          {visibleEnChapters.map((ch) => {
            const en = examNightMap[ch.chapterId];
            const traps = en?.examTraps ?? [];
            const suggested = en?.suggestedProblems ?? [];
            const doneCnt = suggested.filter((num) => suggestedDone[`${ch.chapterId}:${num}`]).length;
            return (
              <section
                key={ch.chapterId}
                data-exam-night-chapter={ch.chapterId}
                className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span dir="ltr" className="font-mono text-xs font-extrabold text-blue-700 dark:text-blue-400">
                      {shortChapterCode(ch.chapterId)}
                    </span>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {ch.titleAr}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openChapter(ch)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                    >
                      الدرس
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChapterPractice(ch.chapterId)}
                      className="px-2.5 py-1 rounded bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      تدرب
                    </button>
                  </div>
                </div>

                {traps.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400">مصائد شائعة</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {traps.map((trap, idx) => (
                        <div
                          key={idx}
                          className="rounded border border-rose-200 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/20 px-3 py-2 text-xs space-y-0.5"
                        >
                          <div className="font-extrabold text-rose-900 dark:text-rose-200">
                            <MathText dir="rtl" text={trap.titleAr} />
                          </div>
                          <div className="text-slate-800 dark:text-slate-200 leading-6">
                            <MathText dir="rtl" text={trap.detailAr} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {suggested.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                      <span>مسائل الكتاب المقترحة</span>
                      <span dir="ltr" className="font-mono">
                        {doneCnt}/{suggested.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5" dir="ltr">
                      {suggested.map((num) => {
                        const key = `${ch.chapterId}:${num}`;
                        const checked = Boolean(suggestedDone[key]);
                        return (
                          <button
                            key={key}
                            type="button"
                            data-suggested-problem={key}
                            onClick={() => onToggleSuggestedProblem?.(key)}
                            className={`px-2 py-1 rounded border font-mono text-[11px] font-bold cursor-pointer tabular-nums ${
                              checked
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-700 dark:text-slate-300 hover:border-blue-700'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // --- Mode 3: Interactive Step-by-Step Runner ---
  if (!activeChapter) {
    return null;
  }

  const chIdx = chapters.findIndex((c) => c.chapterId === activeChapter.chapterId);
  const nextChapter = chIdx >= 0 && chIdx < chapters.length - 1 ? chapters[chIdx + 1] : null;
  const chapterQqs = activeChapter.steps.flatMap((st) =>
    st.quickChecks.map((qq) => ({ qq, stepTitle: st.titleAr }))
  );
  const chDoneSteps = activeChapter.steps.filter((s) => lp.completedSteps[s.id]).length;
  const chQqAnswered = chapterQqs.filter((x) => lp.quickCheckAnswers[x.qq.id]);
  const chQqCorrect = chQqAnswered.filter((x) => lp.quickCheckAnswers[x.qq.id]?.correct).length;
  const chAccuracy = chQqAnswered.length > 0 ? Math.round((chQqCorrect / chQqAnswered.length) * 100) : 0;

  const linkedQuestions: QuestionItem[] = activeStep
    ? activeStep.linkedQuestionIds
        .map((id) => questionsById[id])
        .filter((q): q is QuestionItem => Boolean(q))
    : [];

  const stepInteractiveAnswered = activeStep
    ? (activeStep.quickChecks.length > 0 || linkedQuestions.length > 0) &&
      activeStep.quickChecks.every((qq) => Boolean(lp.quickCheckAnswers[qq.id])) &&
      linkedQuestions.every((q) => Boolean(progress.answers[q.id]))
    : false;

  return (
    <div data-learn-view="step" className="space-y-4">
      {/* Compact Sticky Step Header */}
      <section className="sticky top-[95px] sm:top-14 z-20 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-3.5 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMode('chapters');
                setSelectedChapterId(null);
                setShowComplete(false);
                setChapterQqOnly(false);
              }}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer shrink-0"
            >
              الفصول
            </button>
            <span dir="ltr" className="font-mono text-xs font-extrabold text-blue-700 dark:text-blue-400 shrink-0">
              {shortChapterCode(activeChapter.chapterId)}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {activeChapter.titleAr}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-open-formula-drawer="true"
              onClick={() => setFormulaDrawerOpen(true)}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer whitespace-nowrap"
            >
              القوانين
            </button>
            <button
              type="button"
              onClick={() => setChapterQqOnly((v) => !v)}
              className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                chapterQqOnly
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-500'
              }`}
            >
              تحقق سريع فقط
            </button>
            <span
              dir="ltr"
              className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap"
            >
              {showComplete ? `${activeChapter.steps.length}/${activeChapter.steps.length}` : `فكرة ${stepIndex + 1} / ${activeChapter.steps.length}`}
            </span>
          </div>
        </div>

        {/* 2-Stage Anchors */}
        {!chapterQqOnly && !showComplete && activeStep && (activeStep.quickChecks.length > 0 || linkedQuestions.length > 0) && (
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => document.getElementById('learn-stage-idea')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
            >
              1 · الفكرة
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('learn-stage-practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
            >
              2 · التحقق والتطبيق
            </button>
          </div>
        )}

        {/* Clickable Segmented Progress Strip */}
        {!chapterQqOnly && (
          <div className="flex items-center gap-1">
            {activeChapter.steps.map((st, idx) => {
              const isCurrent = !showComplete && idx === stepIndex;
              const isDone = Boolean(lp.completedSteps[st.id]);
              return (
                <button
                  key={st.id}
                  type="button"
                  title={
                    st.examStats
                      ? `${idx + 1}. ${st.titleAr} · نهائي ${st.examStats.finalProbabilityPct}%`
                      : `${idx + 1}. ${st.titleAr}`
                  }
                  aria-label={`فكرة ${idx + 1}`}
                  onClick={() => goToStep(idx)}
                  className={`h-2 flex-1 rounded-sm transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-700 dark:bg-blue-500'
                      : isDone
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'
                  }`}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Chapter Quick Checks Only Toggle View */}
      {chapterQqOnly ? (
        <div className="space-y-3">
          {chapterQqs.length === 0 ? (
            <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-center text-xs font-bold text-slate-500">
              لا توجد أسئلة تحقق سريع في هذا الفصل
            </div>
          ) : (
            chapterQqs.map((item) => (
              <QuickCheckCard
                key={item.qq.id}
                qq={item.qq}
                stepTitle={item.stepTitle}
                entry={lp.quickCheckAnswers[item.qq.id]}
                onSelect={onRecordQuickCheck}
                onReset={onClearQuickCheck}
              />
            ))
          )}
        </div>
      ) : showComplete ? (
        /* Completion Card */
        <section className="bg-white dark:bg-[#131920] border border-emerald-300 dark:border-emerald-800 rounded-md p-6 space-y-5 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 mx-auto">
            <Check className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              اكتمل الفصل · {activeChapter.titleAr}
            </h2>
            <p dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {shortChapterCode(activeChapter.chapterId)} · {activeChapter.titleEn}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
            <div className="border border-slate-200 dark:border-slate-800 rounded-md p-3 bg-[#FAFAF9] dark:bg-[#0B0F14]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">خطوات</div>
              <div dir="ltr" className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {chDoneSteps}/{activeChapter.steps.length}
              </div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-md p-3 bg-[#FAFAF9] dark:bg-[#0B0F14]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">تحقق سريع</div>
              <div dir="ltr" className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {chQqCorrect}/{chapterQqs.length}
              </div>
            </div>
            <div className="border border-slate-200 dark:border-slate-800 rounded-md p-3 bg-[#FAFAF9] dark:bg-[#0B0F14]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">دقة</div>
              <div dir="ltr" className="text-base font-extrabold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {chAccuracy}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenChapterPractice(activeChapter.chapterId)}
              className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              تدرب على الفصل
            </button>
            {nextChapter && (
              <button
                type="button"
                onClick={() => openChapter(nextChapter, 0)}
                className="px-4 py-2 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
              >
                الفصل التالي
              </button>
            )}
            <button
              type="button"
              onClick={() => goToStep(0)}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
            >
              مراجعة الخطوات
            </button>
          </div>
        </section>
      ) : activeStep ? (
        <div data-learn-step={activeStep.id} className="space-y-4">
          {/* Card 1: Idea Card */}
          <section
            id="learn-stage-idea"
            className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 sm:p-5 space-y-4 scroll-mt-36"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-700 text-white text-[11px] font-bold">
                  <BookOpen className="w-3 h-3" />
                  <span>الفكرة</span>
                </span>
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-300"
                >
                  Sec. {activeStep.section} · {activeStep.skillId}
                </span>
              </div>
              {lp.completedSteps[activeStep.id] && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                  <Check className="w-3 h-3" />
                  <span>تم</span>
                </span>
              )}
            </div>

            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {activeStep.titleAr}
              </h2>
              <p dir="ltr" className="text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeStep.titleEn}
              </p>
            </div>

            {activeStep.examStats && (() => {
              const es = activeStep.examStats;
              const prob = es.finalProbabilityPct;
              const toneCls =
                prob >= 50
                  ? 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/25 text-rose-900 dark:text-rose-200'
                  : prob >= 25
                    ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-700 dark:text-slate-300';
              const barCls =
                prob >= 50
                  ? 'bg-rose-600 dark:bg-rose-500'
                  : prob >= 25
                    ? 'bg-amber-500 dark:bg-amber-400'
                    : 'bg-slate-400 dark:bg-slate-500';
              return (
                <div
                  data-step-exam-stats="true"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
                >
                  <div className={`rounded border px-3 py-2 space-y-1.5 ${toneCls}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">احتمال النهائي</span>
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <span dir="ltr" className="font-mono text-sm font-extrabold">
                          {prob}%
                        </span>
                        <span className="text-[11px] font-bold opacity-85">
                          ({es.distinctFinals}/{es.chapterFinals} نهائي)
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div className={`h-full ${barCls}`} style={{ width: `${prob}%` }} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tabular-nums opacity-90">
                      {es.recentChapterFinals > 0 && (
                        <span>
                          حديث {es.recentFinalsCount}/{es.recentChapterFinals}
                        </span>
                      )}
                      {prob === 0 && es.skillFinalProbabilityPct >= 30 && (
                        <span className="px-1.5 py-0.5 rounded border border-current/25">
                          المهارة {activeStep.skillId}: {es.skillFinalProbabilityPct}% نهائي
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] px-3 py-2 space-y-1.5 text-slate-700 dark:text-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">التكرار</span>
                      <span className="font-bold tabular-nums">
                        {es.totalQuestions} سؤال · {es.allExamsCount}/{es.totalExams} اختبار ({es.allExamsRatePct}%)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold tabular-nums">
                      {es.finalQuestions > 0 && (
                        <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920]">
                          نهائي {es.finalQuestions}
                        </span>
                      )}
                      {es.mid1Questions > 0 && (
                        <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920]">
                          نصفي1 {es.mid1Questions}
                        </span>
                      )}
                      {es.mid2Questions > 0 && (
                        <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920]">
                          نصفي2 {es.mid2Questions}
                        </span>
                      )}
                      {es.totalQuestions === 0 && (
                        <span className="text-slate-500 dark:text-slate-400">0 سؤال</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <ul className="space-y-2 text-sm leading-7 text-slate-800 dark:text-slate-200 list-disc list-inside">
              {activeStep.pointsAr.map((pt, idx) => (
                <li key={idx}>
                  <MathText dir="rtl" text={pt} />
                </li>
              ))}
            </ul>

            {activeStep.terms && activeStep.terms.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {activeStep.terms.map((term, idx) => (
                  <div
                    key={idx}
                    className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs max-w-full"
                  >
                    <span dir="ltr" className="font-bold text-blue-700 dark:text-blue-400">
                      <MathText dir="ltr" text={`$${term.symbol}$`} />
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{term.ar}</span>
                    <span dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({term.en})
                    </span>
                    {term.unit && (
                      <span
                        dir="ltr"
                        className="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        {term.unit}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeStep.formula && (
              <div className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 text-slate-900 dark:text-slate-100">
                <LatexBlock tex={activeStep.formula} displayMode={true} />
              </div>
            )}

            {activeStep.figure && (
              <FigureLightbox paths={[activeStep.figure]} altPrefix={activeStep.titleEn} />
            )}

            {activeStep.miniLab && <PhysicsMiniLab labId={activeStep.miniLab} />}

            {activeStep.miniExample && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExampleOpen((v) => !v)}
                  className="w-full px-3.5 py-2.5 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between text-xs font-extrabold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <span>مثال سريع</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${exampleOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {exampleOpen && (
                  <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs sm:text-sm leading-7 text-slate-800 dark:text-slate-200">
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      <MathText dir="rtl" text={activeStep.miniExample.problemAr} />
                    </p>
                    <ol className="list-decimal list-inside space-y-1">
                      {activeStep.miniExample.stepsAr.map((es, idx) => (
                        <li key={idx}>
                          <MathText dir="rtl" text={es} />
                        </li>
                      ))}
                    </ol>
                    <div className="rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25 px-3 py-2 font-bold text-emerald-950 dark:text-emerald-200">
                      <MathText dir="rtl" text={activeStep.miniExample.answerAr} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Card 2: Interactive Check */}
          {(activeStep.quickChecks.length > 0 || linkedQuestions.length > 0) && (
            <section id="learn-stage-practice" className="space-y-3 scroll-mt-36">
              <h3 className="text-xs font-extrabold text-slate-600 dark:text-slate-400 px-1">
                تحقق من فهمك
              </h3>

              {activeStep.quickChecks.map((qq) => (
                <QuickCheckCard
                  key={qq.id}
                  qq={qq}
                  entry={lp.quickCheckAnswers[qq.id]}
                  onSelect={onRecordQuickCheck}
                  onReset={onClearQuickCheck}
                />
              ))}

              {linkedQuestions.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 px-1">
                    تطبيق من الاختبارات السابقة
                  </div>
                  {linkedQuestions.map((q) => (
                    <LinkedQuestionCard
                      key={q.id}
                      q={q}
                      entry={progress.answers[q.id]}
                      onSelect={onRecordQuestionAnswer}
                      onReset={onClearQuestionAnswer}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Footer Step Navigation */}
          <footer className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              data-learn-prev="true"
              disabled={stepIndex === 0}
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-xs font-bold text-slate-800 dark:text-slate-200 disabled:opacity-40 hover:border-blue-700 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>السابق</span>
            </button>

            <button
              type="button"
              data-learn-next="true"
              onClick={handleNext}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded text-white text-xs font-bold cursor-pointer ${
                stepInteractiveAnswered
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              <span>{stepIndex === activeChapter.steps.length - 1 ? 'إنهاء الفصل' : 'التالي'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </footer>
        </div>
      ) : null}

      <FormulaDrawer
        open={formulaDrawerOpen}
        dataset={dataset}
        defaultChapterId={activeChapter.chapterId}
        onClose={() => setFormulaDrawerOpen(false)}
      />
    </div>
  );
};
