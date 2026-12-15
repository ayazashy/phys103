import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Bookmark, ChevronLeft, ChevronRight, EyeOff } from 'lucide-react';
import { FigureLightbox } from '../components/FigureLightbox';
import { FoundationPanel } from '../components/FoundationPanel';
import { MathText } from '../components/MathText';
import type {
  OptionKey,
  PhysDataset,
  PracticeFilterState,
  ProgressState,
  ScopeFilter,
  ScopeId,
  SkillStudyStatus,
} from '../types';

interface PracticeViewProps {
  dataset: PhysDataset;
  progress: ProgressState;
  filters: PracticeFilterState;
  onFiltersChange: (next: PracticeFilterState) => void;
  onRecordAnswer: (qId: string, selected: OptionKey, correct: OptionKey, skillId?: string) => void;
  onSetLastVisited: (qId: string) => void;
  onToggleBookmark: (qId: string) => void;
  onMarkFoundationRead: (key: string, read?: boolean) => void;
  onSetSkillStatus: (skillId: string, status: SkillStudyStatus) => void;
  onSetSkillNote: (skillId: string, note: string) => void;
}

const EXAM_TYPE_AR: Record<ScopeId, string> = {
  mid1: 'النصفي 1',
  mid2: 'النصفي 2',
  final: 'النهائي',
};

export const PracticeView: React.FC<PracticeViewProps> = ({
  dataset,
  progress,
  filters,
  onFiltersChange,
  onRecordAnswer,
  onSetLastVisited,
  onToggleBookmark,
  onMarkFoundationRead,
  onSetSkillStatus,
  onSetSkillNote,
}) => {
  const [index, setIndex] = useState(0);
  const [showConstants, setShowConstants] = useState(false);
  const [showFoundation, setShowFoundation] = useState<boolean>(Boolean(filters.openFoundation));

  const chapterMap = useMemo(
    () => Object.fromEntries(dataset.chapters.map((c) => [c.id, c])),
    [dataset.chapters]
  );

  const skillMap = useMemo(
    () => Object.fromEntries(dataset.skills.map((s) => [s.id, s])),
    [dataset.skills]
  );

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

  const filteredQuestions = useMemo(() => {
    const base = dataset.questions.filter((q) => {
      if (filters.focusIds && filters.focusIds.length > 0 && !filters.focusIds.includes(q.id)) {
        return false;
      }
      if (filters.chapterId !== 'all' && q.chapterId !== filters.chapterId) return false;
      if (filters.skillId !== 'all' && q.skillId !== filters.skillId) return false;
      if (filters.examType !== 'all' && q.examType !== filters.examType) return false;
      if (filters.examId !== 'all' && q.examId !== filters.examId) return false;
      if (filters.recency === 'recent' && !q.isRecent) return false;
      if (filters.repeatsOnly && q.repeatCount <= 1) return false;

      const ans = progress.answers[q.id];
      if (filters.status === 'unseen' && ans) return false;
      if (filters.status === 'wrong' && (!ans || ans.correct)) return false;
      if (filters.status === 'bookmarked' && !progress.bookmarks[q.id]) return false;
      return true;
    });

    if (filters.sortOrder === 'priority') {
      return [...base].sort((a, b) => {
        if (a.isFinal !== b.isFinal) return a.isFinal ? -1 : 1;
        return 0; // preserve dataset's recent-first order inside each exam-type bucket
      });
    }
    return base;
  }, [dataset.questions, filters, progress.answers, progress.bookmarks]);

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
    if (current) {
      onSetLastVisited(current.id);
    }
  }, [current?.id, onSetLastVisited]);

  useEffect(() => {
    if (!current) return;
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
  }, [current, filteredQuestions.length, onRecordAnswer, onToggleBookmark]);

  const currentAnswer = current ? progress.answers[current.id] : undefined;
  const isBookmarked = current ? Boolean(progress.bookmarks[current.id]) : false;
  const chInfo = current ? chapterMap[current.chapterId] : undefined;
  const skInfo = current ? skillMap[current.skillId] : undefined;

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

  const examBadgeCls = current
    ? current.isFinal && current.isRecent
      ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900'
      : current.isFinal
        ? 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900'
        : 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900'
    : '';

  return (
    <div className="space-y-4">
      {/* Compact filter strip */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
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

        <button
          type="button"
          data-sort-toggle="true"
          onClick={() =>
            onFiltersChange({
              ...filters,
              sortOrder: filters.sortOrder === 'recent' ? 'priority' : 'recent',
            })
          }
          className={`px-2.5 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
            filters.sortOrder === 'priority'
              ? 'bg-rose-700 text-white border-rose-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          {filters.sortOrder === 'priority' ? 'النهائي أولاً' : 'الأحدث'}
        </button>

        <button
          type="button"
          data-recency-toggle="true"
          onClick={() =>
            onFiltersChange({
              ...filters,
              recency: filters.recency === 'recent' ? 'all' : 'recent',
              focusIds: undefined,
            })
          }
          className={`px-2.5 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
            filters.recency === 'recent'
              ? 'bg-blue-700 text-white border-blue-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          حديث
        </button>

        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, repeatsOnly: !filters.repeatsOnly, focusIds: undefined })}
          className={`px-2.5 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
            filters.repeatsOnly
              ? 'bg-blue-700 text-white border-blue-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          متكرر
        </button>

        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, blindMode: !filters.blindMode })}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
            filters.blindMode
              ? 'bg-blue-700 text-white border-blue-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>مخفي</span>
        </button>

        {(activeFoundationSkill || activeFoundationChapter) && (
          <button
            type="button"
            data-foundation-toggle="true"
            onClick={() => setShowFoundation((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-bold border transition-colors cursor-pointer ${
              showFoundation
                ? 'bg-blue-700 text-white border-blue-700'
                : 'border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 hover:border-blue-700'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>التأسيس</span>
          </button>
        )}

        {filters.focusIds && filters.focusIds.length > 0 && (
          <button
            type="button"
            onClick={() => onFiltersChange({ ...filters, focusIds: undefined })}
            className="px-2.5 py-1.5 rounded text-xs font-bold text-red-700 dark:text-red-400 border border-red-300 dark:border-red-800 cursor-pointer"
          >
            إلغاء التصفية
          </button>
        )}

        <span className="mr-auto text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
          {filteredQuestions.length} سؤال
        </span>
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
          onSelectSkill={(sid) => {
            const sk = skillMap[sid];
            onFiltersChange({
              ...filters,
              chapterId: sk?.chapterId ?? filters.chapterId,
              skillId: sid,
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

      {!current ? (
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-8 text-center">
          <p className="text-sm font-bold text-slate-600 dark:text-slate-400">لا توجد أسئلة مطابقة</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 sm:p-6 space-y-4">
          {/* Question provenance & tools */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded border text-xs font-bold ${examBadgeCls}`}>
                {current.term} · {EXAM_TYPE_AR[current.examType]} · س {current.qNumber}
              </span>
              {current.isRecent && (
                <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                  حديث
                </span>
              )}
              {!filters.blindMode && chInfo && (
                <span dir="ltr" className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400">
                  {chInfo.code} · {current.skillId}
                </span>
              )}
              {!filters.blindMode && skInfo && (
                <span className="hidden sm:inline-block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {skInfo.titleAr}
                </span>
              )}
              {current.repeatCount > 1 && (
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
                  {current.repeatCount}×
                </span>
              )}
              {current.isOfficialKey === false && (
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  حل مراجع
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 relative">
              {current.constants.length > 0 && (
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
                onClick={() => onToggleBookmark(current.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                  isBookmarked
                    ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{isBookmarked ? 'محفوظ' : 'حفظ'}</span>
              </button>

              {showConstants && current.constants.length > 0 && (
                <div
                  dir="ltr"
                  className="absolute left-0 top-9 w-72 bg-white dark:bg-[#131920] border border-slate-300 dark:border-slate-700 rounded p-2.5 text-xs text-slate-800 dark:text-slate-200 z-20 space-y-1 shadow-sm"
                >
                  {current.constants.map((c, idx) => (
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
            <MathText text={current.stem} />
          </div>

          {/* Stem figures */}
          <FigureLightbox paths={current.stemFigures} altPrefix={`Q${current.qNumber}`} />

          {/* MCQ Options (strictly LTR) */}
          <div dir="ltr" className="space-y-2 pt-1">
            {current.options.map((opt) => {
              const isSelected = currentAnswer?.selected === opt.key;
              const isCorrectKey = opt.key === current.correctOption;
              const isAnswered = Boolean(currentAnswer);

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
                  onClick={() => onRecordAnswer(current.id, opt.key, current.correctOption, current.skillId)}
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

          {/* Compact bottom navigation */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => {
                setShowConstants(false);
                setIndex((i) => Math.max(0, i - 1));
              }}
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
              onClick={() => {
                setShowConstants(false);
                setIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-40 cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
