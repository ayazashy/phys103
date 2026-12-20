import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Bookmark, ChevronLeft, ChevronRight, EyeOff, FileText, Lightbulb, RotateCcw, SlidersHorizontal, StickyNote } from 'lucide-react';
import { FigureLightbox } from '../components/FigureLightbox';
import { FormulaDrawer } from '../components/FormulaDrawer';
import { FoundationPanel } from '../components/FoundationPanel';
import { LatexBlock, MathText } from '../components/MathText';
import type {
  ChapterInfo,
  MistakeReason,
  OptionKey,
  PhysDataset,
  PracticeFilterState,
  ProgressState,
  QuestionItem,
  ScopeFilter,
  ScopeId,
  SkillInfo,
  SkillStudyStatus,
} from '../types';

interface PracticeViewProps {
  dataset: PhysDataset;
  progress: ProgressState;
  filters: PracticeFilterState;
  onFiltersChange: (next: PracticeFilterState) => void;
  onRecordAnswer: (qId: string, selected: OptionKey, correct: OptionKey, skillId?: string) => void;
  onSetMistakeReason?: (qId: string, reason: MistakeReason | undefined) => void;
  onClearAnswer: (qId: string) => void;
  onSetLastVisited: (qId: string) => void;
  onToggleBookmark: (qId: string) => void;
  onMarkFoundationRead: (key: string, read?: boolean) => void;
  onSetSkillStatus: (skillId: string, status: SkillStudyStatus) => void;
  onSetSkillNote: (skillId: string, note: string) => void;
  onSetQuestionNote: (qId: string, note: string) => void;
  onOpenLesson?: (chapterId: string, skillId?: string | null) => void;
  onOpenSettings: () => void;
}

const MISTAKE_REASONS: Array<{ id: MistakeReason; label: string }> = [
  { id: 'formula', label: 'قانون' },
  { id: 'units', label: 'وحدات' },
  { id: 'sign', label: 'إشارة/زاوية' },
  { id: 'reading', label: 'قراءة' },
];

const EXAM_TYPE_AR: Record<ScopeId, string> = {
  mid1: 'النصفي 1',
  mid2: 'النصفي 2',
  final: 'النهائي',
};

interface QuestionCardItemProps {
  q: QuestionItem;
  orderNumber: number;
  totalInList: number;
  chInfo?: ChapterInfo;
  skInfo?: SkillInfo;
  answer?: ProgressState['answers'][string];
  questionNote: string;
  isBookmarked: boolean;
  isRecentExam: boolean;
  blindMode: boolean;
  onRecordAnswer: (qId: string, selected: OptionKey, correct: OptionKey, skillId?: string) => void;
  onSetMistakeReason?: (qId: string, reason: MistakeReason | undefined) => void;
  onClearAnswer: (qId: string) => void;
  onToggleBookmark: (qId: string) => void;
  onSetQuestionNote: (qId: string, note: string) => void;
}

const QuestionCardItem: React.FC<QuestionCardItemProps> = ({
  q,
  orderNumber,
  totalInList,
  chInfo,
  skInfo,
  answer,
  questionNote,
  isBookmarked,
  isRecentExam,
  blindMode,
  onRecordAnswer,
  onSetMistakeReason,
  onClearAnswer,
  onToggleBookmark,
  onSetQuestionNote,
}) => {
  const [showConstants, setShowConstants] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);

  const sol = q.solution;
  const isAnswered = Boolean(answer);

  const examBadgeCls =
    q.isFinal && isRecentExam
      ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900'
      : q.isFinal
        ? 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900'
        : 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900';

  return (
    <article
      data-question-card={q.id}
      className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 sm:p-5 space-y-4"
    >
      {/* Question provenance & tools */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-slate-500 tabular-nums">
            {orderNumber}/{totalInList}
          </span>
          <span className={`px-2 py-0.5 rounded border text-xs font-bold ${examBadgeCls}`}>
            {q.term} · {EXAM_TYPE_AR[q.examType]} · س {q.qNumber}
          </span>
          {isRecentExam && (
            <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
              حديث
            </span>
          )}
          {!blindMode && chInfo && (
            <span dir="ltr" className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400">
              {chInfo.code} · {q.skillId}
            </span>
          )}
          {!blindMode && skInfo && (
            <span className="hidden sm:inline-block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {skInfo.titleAr}
            </span>
          )}
          {q.repeatCount > 1 && (
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
              {q.repeatCount}×
            </span>
          )}
          {q.isOfficialKey === false && (
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              حل مراجع
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 relative">
          {q.constants.length > 0 && (
            <button
              type="button"
              onClick={() => setShowConstants((v) => !v)}
              className="px-2.5 py-1 rounded text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
            >
              الثوابت
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(q.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
              isBookmarked
                ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isBookmarked ? 'محفوظ' : 'حفظ'}</span>
          </button>

          {showConstants && q.constants.length > 0 && (
            <div
              dir="ltr"
              className="absolute left-0 top-9 w-72 bg-white dark:bg-[#131920] border border-slate-300 dark:border-slate-700 rounded p-2.5 text-xs text-slate-800 dark:text-slate-200 z-20 space-y-1 shadow-sm"
            >
              {q.constants.map((c, idx) => (
                <div key={idx} className="font-mono text-[11px]">
                  {c}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stem (strictly LTR) */}
      <div dir="ltr" className="text-[15px] sm:text-base text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
        <MathText text={q.stem} />
      </div>

      {/* Stem figures */}
      <FigureLightbox paths={q.stemFigures} altPrefix={`Q${q.qNumber}`} />

      {/* MCQ Options (strictly LTR) */}
      <div dir="ltr" className="space-y-2 pt-1">
        {q.options.map((opt) => {
          const isSelected = answer?.selected === opt.key;
          const isCorrectKey = opt.key === q.correctOption;

          let cls =
            'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] hover:border-blue-700 dark:hover:border-blue-400 text-slate-900 dark:text-slate-100';
          if (isAnswered) {
            if (isCorrectKey) {
              cls =
                'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100';
            } else if (isSelected) {
              cls =
                'border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/35 text-red-950 dark:text-red-100';
            }
          }

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onRecordAnswer(q.id, opt.key, q.correctOption, q.skillId)}
              className={`w-full text-left flex items-start gap-3 px-3.5 py-2.5 rounded border text-sm cursor-pointer ${cls}`}
            >
              <span className="font-bold shrink-0 w-5">{opt.key})</span>
              <div className="min-w-0 flex-1">
                <MathText text={opt.text} />
                {opt.figure && <FigureLightbox paths={[opt.figure]} altPrefix={`Option ${opt.key}`} />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Mistake Reason Selector on Wrong Answers */}
      {answer && !answer.correct && onSetMistakeReason && (
        <div
          data-mistake-reason-bar={q.id}
          className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]"
        >
          <span className="font-bold text-slate-500 dark:text-slate-400">سبب الخطأ:</span>
          {MISTAKE_REASONS.map((r) => {
            const active = answer.mistakeReason === r.id;
            return (
              <button
                key={r.id}
                type="button"
                data-mistake-reason={r.id}
                onClick={() => onSetMistakeReason(q.id, r.id)}
                className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                  active
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-700 dark:text-slate-300 hover:border-red-400'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Action Strip: Hint / Written Solution / Retry / Note */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
        {sol && (
          <>
            <button
              type="button"
              data-hint-toggle={q.id}
              onClick={() => setShowHint((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-bold cursor-pointer ${
                showHint
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>تلميح</span>
            </button>

            <button
              type="button"
              data-solution-toggle={q.id}
              onClick={() => setShowSolution((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-bold cursor-pointer ${
                showSolution
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : isAnswered
                    ? 'border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 hover:border-blue-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>الحل</span>
            </button>
          </>
        )}

        <button
          type="button"
          data-qnote-toggle={q.id}
          onClick={() => setShowNoteBox((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-bold cursor-pointer ${
            questionNote.trim() || showNoteBox
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-700'
          }`}
        >
          <StickyNote className="w-3.5 h-3.5" />
          <span>ملاحظة</span>
        </button>

        {isAnswered && (
          <button
            type="button"
            data-clear-answer={q.id}
            onClick={() => {
              onClearAnswer(q.id);
              setShowSolution(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400 font-bold cursor-pointer mr-auto"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة</span>
          </button>
        )}
      </div>

      {/* Progressive Hint Box */}
      {sol && showHint && (
        <div
          data-hint-box={q.id}
          className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/70 rounded px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 leading-6 space-y-1.5"
        >
          <div>
            <span className="font-extrabold ml-1">تلميح:</span>
            <MathText dir="rtl" text={sol.hintAr} />
          </div>
          {sol.formula && !showSolution && (
            <div className="pt-1 border-t border-amber-200/70 dark:border-amber-900/50">
              <LatexBlock tex={sol.formula} displayMode={false} className="text-xs font-bold" />
            </div>
          )}
        </div>
      )}

      {/* Full Written Solution Box */}
      {sol && showSolution && (
        <div
          data-solution-box={q.id}
          className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-blue-200 dark:border-blue-900/70 rounded p-3.5 text-xs sm:text-[13px] space-y-2.5"
        >
          {(sol.rootFormula || sol.formula) && (
            <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded px-3 py-2 space-y-2">
              {sol.rootFormula && (
                <div>
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">القانون الأصلي</div>
                  <LatexBlock tex={sol.rootFormula} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />
                </div>
              )}
              {sol.formula && sol.formula !== sol.rootFormula && (
                <div className={sol.rootFormula ? 'pt-2 border-t border-slate-200 dark:border-slate-800' : ''}>
                  <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mb-0.5">صيغة الحل</div>
                  <LatexBlock tex={sol.formula} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />
                </div>
              )}
            </div>
          )}

          <ol className="space-y-1.5 pr-1">
            {sol.stepsAr.map((st, sIdx) => (
              <li key={sIdx} className="flex items-start gap-2 text-slate-800 dark:text-slate-200 leading-6">
                <span className="shrink-0 w-5 h-5 mt-0.5 rounded bg-blue-50 dark:bg-blue-950/50 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-400 flex items-center justify-center">
                  {sIdx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <MathText dir="rtl" text={st} />
                </div>
              </li>
            ))}
          </ol>

          <div className="px-3 py-2 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 font-bold">
            <MathText dir="rtl" text={sol.finalAr} />
          </div>
        </div>
      )}

      {/* Per-Question Note */}
      {showNoteBox && (
        <div className="pt-1">
          <textarea
            rows={2}
            value={questionNote}
            onChange={(e) => onSetQuestionNote(q.id, e.target.value)}
            placeholder="ملاحظتك على هذا السؤال..."
            className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-700"
          />
        </div>
      )}
    </article>
  );
};

export const PracticeView: React.FC<PracticeViewProps> = ({
  dataset,
  progress,
  filters,
  onFiltersChange,
  onRecordAnswer,
  onSetMistakeReason,
  onClearAnswer,
  onSetLastVisited,
  onToggleBookmark,
  onMarkFoundationRead,
  onSetSkillStatus,
  onSetSkillNote,
  onSetQuestionNote,
  onOpenLesson,
  onOpenSettings,
}) => {
  const [index, setIndex] = useState(0);
  const [showFoundation, setShowFoundation] = useState<boolean>(Boolean(filters.openFoundation));
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'single'>(
    filters.skillId !== 'all' || filters.examId !== 'all' ? 'list' : 'single'
  );
  const [visibleLimit, setVisibleLimit] = useState(30);

  const chapterMap = useMemo(
    () => Object.fromEntries(dataset.chapters.map((c) => [c.id, c])),
    [dataset.chapters]
  );

  const skillMap = useMemo(
    () => Object.fromEntries(dataset.skills.map((s) => [s.id, s])),
    [dataset.skills]
  );

  const finalExams = useMemo(
    () => dataset.exams.filter((e) => e.examType === 'final'),
    [dataset.exams]
  );
  const recentFinalsCount = Math.max(
    1,
    Math.min(Math.max(1, finalExams.length), progress.recentFinalsCount ?? 8)
  );
  const recentFinalIds = useMemo(
    () => new Set(finalExams.slice(0, recentFinalsCount).map((e) => e.id)),
    [finalExams, recentFinalsCount]
  );
  const recentMid1Ids = useMemo(
    () => new Set(dataset.exams.filter((e) => e.examType === 'mid1').slice(0, 8).map((e) => e.id)),
    [dataset.exams]
  );
  const recentMid2Ids = useMemo(
    () => new Set(dataset.exams.filter((e) => e.examType === 'mid2').slice(0, 8).map((e) => e.id)),
    [dataset.exams]
  );

  const isQuestionRecent = (q: QuestionItem): boolean => {
    if (q.examType === 'final') return recentFinalIds.has(q.examId);
    if (q.examType === 'mid1') return recentMid1Ids.has(q.examId);
    return recentMid2Ids.has(q.examId);
  };

  const availableSkills = useMemo(() => {
    if (filters.chapterId === 'all') return dataset.skills;
    return dataset.skills.filter((s) => s.chapterId === filters.chapterId);
  }, [dataset.skills, filters.chapterId]);

  const availableExams = useMemo(() => {
    if (filters.examType === 'all') return dataset.exams;
    return dataset.exams.filter((ex) => ex.examType === filters.examType);
  }, [dataset.exams, filters.examType]);

  const selectedExam = useMemo(
    () => (filters.examId === 'all' ? undefined : dataset.exams.find((e) => e.id === filters.examId)),
    [dataset.exams, filters.examId]
  );

  // Base scope before examType/recency quick pills (for live pill counts)
  const scopeBaseQuestions = useMemo(() => {
    const qText = searchQuery.trim().toLowerCase();
    return dataset.questions.filter((q) => {
      if (filters.focusIds && filters.focusIds.length > 0 && !filters.focusIds.includes(q.id)) {
        return false;
      }
      if (filters.chapterId !== 'all' && q.chapterId !== filters.chapterId) return false;
      if (filters.skillId !== 'all' && q.skillId !== filters.skillId) return false;
      if (filters.examId !== 'all' && q.examId !== filters.examId) return false;
      if (filters.repeatsOnly && q.repeatCount <= 1) return false;
      const ans = progress.answers[q.id];
      if (filters.status === 'unseen' && ans) return false;
      if (filters.status === 'wrong' && (!ans || ans.correct)) return false;
      if (filters.status === 'bookmarked' && !progress.bookmarks[q.id]) return false;
      if (qText) {
        const hit =
          q.stem.toLowerCase().includes(qText) ||
          q.term.toLowerCase().includes(qText) ||
          q.examId.toLowerCase().includes(qText) ||
          q.skillId.toLowerCase().includes(qText) ||
          q.options.some((o) => o.text.toLowerCase().includes(qText));
        if (!hit) return false;
      }
      return true;
    });
  }, [
    dataset.questions,
    searchQuery,
    filters.focusIds,
    filters.chapterId,
    filters.skillId,
    filters.examId,
    filters.repeatsOnly,
    filters.status,
    progress.answers,
    progress.bookmarks,
  ]);

  const quickCounts = useMemo(() => {
    let finals = 0;
    let recentFinals = 0;
    for (const q of scopeBaseQuestions) {
      if (q.examType === 'final') {
        finals++;
        if (recentFinalIds.has(q.examId)) recentFinals++;
      }
    }
    return { all: scopeBaseQuestions.length, finals, recentFinals };
  }, [scopeBaseQuestions, recentFinalIds]);

  const filteredQuestions = useMemo(() => {
    const base = scopeBaseQuestions.filter((q) => {
      if (filters.examType !== 'all' && q.examType !== filters.examType) return false;
      if (filters.recency === 'recent') {
        if (filters.examType === 'final') {
          if (!recentFinalIds.has(q.examId)) return false;
        } else if (!isQuestionRecent(q)) {
          return false;
        }
      }
      if (filters.withSolutionOnly && !q.solution) return false;
      return true;
    });

    if (filters.sortOrder === 'priority') {
      return [...base].sort((a, b) => {
        if (a.isFinal !== b.isFinal) return a.isFinal ? -1 : 1;
        return 0; // preserve dataset's recent-first order inside each exam-type bucket
      });
    }
    return base;
  }, [scopeBaseQuestions, filters.examType, filters.recency, filters.sortOrder, filters.withSolutionOnly, recentFinalIds, recentMid1Ids, recentMid2Ids]);

  const solvedInScopeCount = useMemo(
    () =>
      scopeBaseQuestions.filter((q) => {
        if (filters.examType !== 'all' && q.examType !== filters.examType) return false;
        return Boolean(q.solution);
      }).length,
    [scopeBaseQuestions, filters.examType]
  );

  // Switch automatically to full list view when selecting a skill or exam so all questions appear
  useEffect(() => {
    if (filters.skillId !== 'all' || filters.examId !== 'all') {
      setViewMode('list');
    }
    setVisibleLimit(30);
  }, [filters.skillId, filters.examId, filters.chapterId, filters.examType, filters.recency]);

  useEffect(() => {
    if (filters.focusIds && filters.focusIds.length > 0) {
      setIndex(0);
      return;
    }
    if (
      filters.chapterId === 'all' &&
      filters.skillId === 'all' &&
      filters.examType === 'all' &&
      filters.examId === 'all' &&
      filters.recency === 'all' &&
      filters.status === 'all' &&
      !filters.repeatsOnly &&
      progress.lastQuestionId
    ) {
      const idx = filteredQuestions.findIndex((q) => q.id === progress.lastQuestionId);
      if (idx >= 0) {
        setIndex(idx);
        return;
      }
    }
    setIndex(0);
  }, [
    filters.chapterId,
    filters.skillId,
    filters.examType,
    filters.examId,
    filters.recency,
    filters.sortOrder,
    filters.status,
    filters.repeatsOnly,
    filters.focusIds,
  ]);

  const safeIndex = Math.min(index, Math.max(0, filteredQuestions.length - 1));
  const current = filteredQuestions[safeIndex];

  // Auto-open Foundation before solving when requested or entering an unread skill
  useEffect(() => {
    if (filters.openFoundation) {
      setShowFoundation(true);
      return;
    }
    if (filters.skillId !== 'all') {
      const alreadyRead = Boolean(progress.foundationRead?.[filters.skillId]);
      setShowFoundation(!alreadyRead);
      return;
    }
    setShowFoundation(false);
  }, [filters.skillId, filters.chapterId, filters.openFoundation]);

  useEffect(() => {
    if (current && viewMode === 'single') {
      onSetLastVisited(current.id);
    }
  }, [current?.id, viewMode, onSetLastVisited]);

  useEffect(() => {
    if (!current || viewMode !== 'single') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const keyUpper = e.key.toUpperCase();
      const numIdx = ['1', '2', '3', '4', '5'].indexOf(e.key);
      if (numIdx >= 0 && numIdx < current.options.length) {
        e.preventDefault();
        onRecordAnswer(current.id, current.options[numIdx].key, current.correctOption, current.skillId);
        return;
      }
      if (['A', 'B', 'C', 'D', 'E'].includes(keyUpper)) {
        const opt = current.options.find((o) => o.key === keyUpper);
        if (opt && !e.ctrlKey && !e.metaKey && keyUpper !== 'B') {
          e.preventDefault();
          onRecordAnswer(current.id, opt.key, current.correctOption, current.skillId);
          return;
        }
      }
      if (keyUpper === 'N') {
        e.preventDefault();
        setIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
      } else if (keyUpper === 'P') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (keyUpper === 'B') {
        e.preventDefault();
        onToggleBookmark(current.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, viewMode, filteredQuestions.length, onRecordAnswer, onToggleBookmark]);

  // Determine which foundation (skill or chapter) should render in FoundationPanel
  const activeFoundationSkill =
    filters.skillId !== 'all'
      ? skillMap[filters.skillId]
      : filters.chapterId === 'all' && current
        ? skillMap[current.skillId]
        : undefined;
  const activeFoundationChapter =
    !activeFoundationSkill && filters.chapterId !== 'all' ? chapterMap[filters.chapterId] : undefined;
  const foundationKey = activeFoundationSkill?.id ?? activeFoundationChapter?.id ?? '';
  const foundationIsRead = Boolean(foundationKey && progress.foundationRead?.[foundationKey]);

  const isQuickAll = filters.examType === 'all' && filters.recency === 'all';
  const isQuickFinalsOnly = filters.examType === 'final' && filters.recency === 'all';
  const isQuickRecentFinals = filters.examType === 'final' && filters.recency === 'recent';

  // For a specified skill or exam, display ALL matching questions without truncation
  const showAllDirectly = filters.skillId !== 'all' || filters.examId !== 'all';
  const listQuestions = showAllDirectly ? filteredQuestions : filteredQuestions.slice(0, visibleLimit);

  return (
    <div className="space-y-4">
      {/* Compact filter strip */}
      <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="الفصل"
            value={filters.chapterId}
            onChange={(e) =>
              onFiltersChange({ ...filters, chapterId: e.target.value, skillId: 'all', focusIds: undefined })
            }
            className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[180px]"
          >
            <option value="all">كل الفصول</option>
            {dataset.chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.titleAr} ({c.questionCount})
              </option>
            ))}
          </select>

          <select
            aria-label="المهارة"
            value={filters.skillId}
            onChange={(e) => {
              const nextSkill = e.target.value;
              const sk = skillMap[nextSkill];
              onFiltersChange({
                ...filters,
                skillId: nextSkill,
                chapterId: sk ? sk.chapterId : filters.chapterId,
                examType: nextSkill !== 'all' ? 'all' : filters.examType,
                recency: nextSkill !== 'all' ? 'all' : filters.recency,
                focusIds: undefined,
              });
            }}
            className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[200px]"
          >
            <option value="all">كل المهارات</option>
            {availableSkills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.titleAr} ({s.allCount})
              </option>
            ))}
          </select>

          <select
            aria-label="نوع الاختبار"
            value={filters.examType}
            onChange={(e) => {
              const nextType = e.target.value as ScopeFilter;
              onFiltersChange({
                ...filters,
                examType: nextType,
                examId: 'all',
                focusIds: undefined,
              });
            }}
            className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="all">كل الأنواع</option>
            <option value="final">النهائي ({dataset.meta.totalFinalQuestions})</option>
            <option value="mid2">النصفي 2 ({dataset.meta.totalMid2Questions})</option>
            <option value="mid1">النصفي 1 ({dataset.meta.totalMid1Questions})</option>
          </select>

          <select
            aria-label="الاختبار"
            value={filters.examId}
            onChange={(e) => onFiltersChange({ ...filters, examId: e.target.value, focusIds: undefined })}
            className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[180px]"
          >
            <option value="all">كل الاختبارات</option>
            {availableExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.titleAr} ({ex.missingQuestions && ex.missingQuestions.length > 0 ? `${ex.questionCount}/${ex.expectedCount ?? ex.questionCount + ex.missingQuestions.length}` : ex.questionCount})
              </option>
            ))}
          </select>

          <select
            aria-label="الحالة"
            value={filters.status}
            onChange={(e) =>
              onFiltersChange({
                ...filters,
                status: e.target.value as PracticeFilterState['status'],
                focusIds: undefined,
              })
            }
            className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="all">الكل</option>
            <option value="unseen">غير محلول</option>
            <option value="wrong">الأخطاء</option>
            <option value="bookmarked">المحفوظ</option>
          </select>

          <input
            type="search"
            data-practice-search="true"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIndex(0);
            }}
            placeholder="بحث في الأسئلة..."
            aria-label="بحث في الأسئلة"
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs text-slate-900 dark:text-slate-100 w-36 sm:w-44 focus:outline-none focus:border-blue-700"
          />

          <span className="mr-auto text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredQuestions.length} سؤال
          </span>
        </div>

        {/* Second row: Quick Finals / Recent Finals pills + Tools */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="inline-flex flex-wrap items-center rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
            <button
              type="button"
              data-quick-filter="all"
              onClick={() => onFiltersChange({ ...filters, examType: 'all', recency: 'all', examId: 'all' })}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer tabular-nums ${
                isQuickAll
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الكل ({quickCounts.all})
            </button>
            <button
              type="button"
              data-quick-filter="finals"
              onClick={() => onFiltersChange({ ...filters, examType: 'final', recency: 'all', examId: 'all' })}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer tabular-nums ${
                isQuickFinalsOnly
                  ? 'bg-indigo-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              النهائي فقط ({quickCounts.finals})
            </button>
            <button
              type="button"
              data-quick-filter="recent_finals"
              onClick={() => onFiltersChange({ ...filters, examType: 'final', recency: 'recent', examId: 'all' })}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer tabular-nums ${
                isQuickRecentFinals
                  ? 'bg-rose-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              النهائي الحديث ({recentFinalsCount}) · {quickCounts.recentFinals}
            </button>
          </div>

          <button
            type="button"
            data-edit-recent="true"
            onClick={onOpenSettings}
            title="تعديل عدد النهائيات الحديثة"
            aria-label="تعديل عدد النهائيات الحديثة"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-sort-toggle="true"
            onClick={() =>
              onFiltersChange({
                ...filters,
                sortOrder: filters.sortOrder === 'recent' ? 'priority' : 'recent',
              })
            }
            className={`px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
              filters.sortOrder === 'priority'
                ? 'bg-rose-700 text-white border-rose-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {filters.sortOrder === 'priority' ? 'النهائي أولاً' : 'الأحدث'}
          </button>

          <button
            type="button"
            onClick={() => onFiltersChange({ ...filters, repeatsOnly: !filters.repeatsOnly, focusIds: undefined })}
            className={`px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
              filters.repeatsOnly
                ? 'bg-blue-700 text-white border-blue-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            متكرر
          </button>

          {solvedInScopeCount > 0 && (
            <button
              type="button"
              data-solution-filter="true"
              onClick={() => onFiltersChange({ ...filters, withSolutionOnly: !filters.withSolutionOnly })}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                filters.withSolutionOnly
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>محلول ({solvedInScopeCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onFiltersChange({ ...filters, blindMode: !filters.blindMode })}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
              filters.blindMode
                ? 'bg-blue-700 text-white border-blue-700'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>مخفي</span>
          </button>

          <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
            <button
              type="button"
              data-view-mode="list"
              onClick={() => setViewMode('list')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              قائمة
            </button>
            <button
              type="button"
              data-view-mode="single"
              onClick={() => setViewMode('single')}
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              سؤال واحد
            </button>
          </div>

          {(activeFoundationSkill || activeFoundationChapter) && (
            <button
              type="button"
              data-foundation-toggle="true"
              onClick={() => setShowFoundation((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
                showFoundation
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 hover:border-blue-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>التأسيس</span>
            </button>
          )}

          <button
            type="button"
            data-open-formula-drawer="true"
            onClick={() => setFormulaDrawerOpen(true)}
            className="px-2.5 py-1 rounded text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
          >
            القوانين
          </button>

          {filters.focusIds && filters.focusIds.length > 0 && (
            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, focusIds: undefined })}
              className="px-2.5 py-1 rounded text-xs font-bold text-red-700 dark:text-red-400 border border-red-300 dark:border-red-800 cursor-pointer"
            >
              إلغاء التصفية
            </button>
          )}
        </div>
      </div>

      {selectedExam && selectedExam.missingQuestions && selectedExam.missingQuestions.length > 0 && (
        <div
          data-exam-transparency="true"
          className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/70 rounded-md px-3.5 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 tabular-nums"
        >
          <span className="font-bold">
            متاح {selectedExam.questionCount} / {selectedExam.expectedCount ?? selectedExam.questionCount + selectedExam.missingQuestions.length} سؤال
          </span>
          <span>
            مستبعد: س {selectedExam.missingQuestions.map((m) => m.qNumber).join('، ')} (
            {Array.from(new Set(selectedExam.missingQuestions.map((m) => m.reasonAr))).join(' / ')})
          </span>
        </div>
      )}

      {showFoundation && (activeFoundationSkill || activeFoundationChapter) && (
        <FoundationPanel
          key={foundationKey}
          skill={activeFoundationSkill}
          chapter={activeFoundationChapter}
          chapterSkills={
            activeFoundationChapter
              ? dataset.skills.filter((s) => s.chapterId === activeFoundationChapter.id)
              : []
          }
          isRead={foundationIsRead}
          skillStatus={activeFoundationSkill ? progress.skillStatus?.[activeFoundationSkill.id] : undefined}
          skillNote={activeFoundationSkill ? progress.skillNotes?.[activeFoundationSkill.id] ?? '' : ''}
          foundationReadMap={progress.foundationRead}
          onMarkReadAndStart={(key) => {
            onMarkFoundationRead(key, true);
            setShowFoundation(false);
            if (filters.openFoundation) {
              onFiltersChange({ ...filters, openFoundation: false });
            }
          }}
          onSetSkillStatus={onSetSkillStatus}
          onSetSkillNote={onSetSkillNote}
          onOpenLesson={onOpenLesson}
          onSelectSkill={(sid) => {
            const sk = skillMap[sid];
            onFiltersChange({
              ...filters,
              chapterId: sk?.chapterId ?? filters.chapterId,
              skillId: sid,
              examType: 'all',
              recency: 'all',
              openFoundation: true,
              focusIds: undefined,
            });
            setShowFoundation(true);
          }}
          onClose={() => {
            setShowFoundation(false);
            if (filters.openFoundation) {
              onFiltersChange({ ...filters, openFoundation: false });
            }
          }}
        />
      )}

      {filteredQuestions.length === 0 ? (
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-8 text-center">
          <p className="text-sm font-bold text-slate-600 dark:text-slate-400">لا توجد أسئلة مطابقة</p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-4" data-questions-list="true">
          {listQuestions.map((q, idx) => (
            <QuestionCardItem
              key={q.id}
              q={q}
              orderNumber={idx + 1}
              totalInList={filteredQuestions.length}
              chInfo={chapterMap[q.chapterId]}
              skInfo={skillMap[q.skillId]}
              answer={progress.answers[q.id]}
              questionNote={progress.questionNotes?.[q.id] ?? ''}
              isBookmarked={Boolean(progress.bookmarks[q.id])}
              isRecentExam={isQuestionRecent(q)}
              blindMode={filters.blindMode}
              onRecordAnswer={onRecordAnswer}
              onSetMistakeReason={onSetMistakeReason}
              onClearAnswer={onClearAnswer}
              onToggleBookmark={onToggleBookmark}
              onSetQuestionNote={onSetQuestionNote}
            />
          ))}
          {!showAllDirectly && listQuestions.length < filteredQuestions.length && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 30)}
                className="px-4 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131920] text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-blue-700 cursor-pointer"
              >
                عرض المزيد ({filteredQuestions.length - listQuestions.length} متبقي)
              </button>
            </div>
          )}
        </div>
      ) : (
        current && (
          <div className="space-y-3">
            <QuestionCardItem
              q={current}
              orderNumber={safeIndex + 1}
              totalInList={filteredQuestions.length}
              chInfo={chapterMap[current.chapterId]}
              skInfo={skillMap[current.skillId]}
              answer={progress.answers[current.id]}
              questionNote={progress.questionNotes?.[current.id] ?? ''}
              isBookmarked={Boolean(progress.bookmarks[current.id])}
              isRecentExam={isQuestionRecent(current)}
              blindMode={filters.blindMode}
              onRecordAnswer={onRecordAnswer}
              onSetMistakeReason={onSetMistakeReason}
              onClearAnswer={onClearAnswer}
              onToggleBookmark={onToggleBookmark}
              onSetQuestionNote={onSetQuestionNote}
            />

            {/* Compact bottom navigation */}
            <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-2.5 flex items-center justify-between">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>

              <span className="text-xs font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                {safeIndex + 1} / {filteredQuestions.length}
              </span>

              <button
                type="button"
                disabled={safeIndex >= filteredQuestions.length - 1}
                onClick={() => setIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )
      )}
      <FormulaDrawer
        open={formulaDrawerOpen}
        dataset={dataset}
        defaultChapterId={filters.chapterId !== 'all' ? filters.chapterId : current?.chapterId}
        onClose={() => setFormulaDrawerOpen(false)}
      />
    </div>
  );
};
