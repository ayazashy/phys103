import React, { useMemo, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { todayLocalIso } from '../store/useProgress';
import { getTodayPlanDay } from '../utils/planGenerator';
import { computeReadiness } from '../utils/readiness';
import type {
  DashboardTargetMode,
  LearnerGoalTarget,
  PhysDataset,
  ProgressState,
  RecencyFilter,
  ScopeFilter,
  ScopeId,
} from '../types';

export interface OpenPracticeOptions {
  examType?: ScopeFilter;
  recency?: RecencyFilter;
  focusIds?: string[];
  openFoundation?: boolean;
}

interface RoadmapViewProps {
  dataset: PhysDataset;
  progress: ProgressState;
  onOpenGoalModal: () => void;
  onOpenPlanTab: () => void;
  onTogglePlanDaySkill: (dayIndex: number, skillId: string) => void;
  onGenerateQuickPlan: () => void;
  onSetDashboardTarget: (mode: DashboardTargetMode, lastExamType?: ScopeId, lastCount?: number) => void;
  onOpenSkill: (skillId: string, opts?: OpenPracticeOptions) => void;
  onOpenChapter: (chapterId: string, opts?: OpenPracticeOptions) => void;
  onOpenLesson: (chapterId: string, skillId?: string | null) => void;
  onResumeLast: () => void;
  onOpenWrongQueue: () => void;
  onOpenBookmarkedQueue: () => void;
  onOpenDueReview?: (dueIds: string[]) => void;
}

const TARGET_MODES: Array<{ id: DashboardTargetMode; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'mid1', label: 'النصفي 1' },
  { id: 'mid2', label: 'النصفي 2' },
  { id: 'final', label: 'النهائي' },
  { id: 'last_x', label: 'آخر X' },
];

const SCOPE_LABEL: Record<ScopeId, string> = {
  mid1: 'النصفي 1',
  mid2: 'النصفي 2',
  final: 'النهائي',
};

type TierFilter = 'all' | 1 | 2 | 3 | 4 | 0;

function tierBadgeClass(tier: number): string {
  if (tier === 1) return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900';
  if (tier === 2) return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900';
  if (tier === 3) return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900';
  if (tier === 4) return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  return 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800';
}

function tierLabel(tier: number): string {
  if (tier >= 1 && tier <= 4) return `T${tier}`;
  return 'نصفي';
}

const GOAL_LABEL: Record<LearnerGoalTarget, string> = {
  all: 'المقرر كامل',
  mid1: 'النصفي 1',
  mid2: 'النصفي 2',
  final: 'النهائي',
};

function computeDaysLeft(examDate?: string): number | null {
  if (!examDate) return null;
  const target = new Date(`${examDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date(`${todayLocalIso()}T00:00:00`);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  dataset,
  progress,
  onOpenGoalModal,
  onOpenPlanTab,
  onTogglePlanDaySkill,
  onGenerateQuickPlan,
  onSetDashboardTarget,
  onOpenSkill,
  onOpenChapter,
  onOpenLesson,
  onResumeLast,
  onOpenWrongQueue,
  onOpenBookmarkedQueue,
  onOpenDueReview,
}) => {
  const targetMode: DashboardTargetMode = progress.dashboardTargetMode ?? 'all';
  const lastExamType: ScopeId = progress.dashboardLastExamType ?? 'final';

  const examsOfLastType = useMemo(
    () => dataset.exams.filter((e) => e.examType === lastExamType),
    [dataset.exams, lastExamType]
  );
  const maxLastExams = Math.max(1, examsOfLastType.length);
  const lastX = Math.max(1, Math.min(maxLastExams, progress.dashboardLastCount ?? 8));

  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTransparency, setShowTransparency] = useState(false);
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

  const profile = progress.profile;
  const todayIso = todayLocalIso();
  const todaySolved = progress.dailyActivity?.[todayIso] ?? 0;
  const dailyGoal = profile?.dailyGoal ?? 15;
  const dailyPct = Math.min(100, Math.round((todaySolved / Math.max(1, dailyGoal)) * 100));
  const daysLeft = computeDaysLeft(profile?.examDate);

  const readinessScope: ScopeId =
    targetMode === 'mid1' || targetMode === 'mid2' || targetMode === 'final'
      ? targetMode
      : profile?.goalTarget === 'mid1' || profile?.goalTarget === 'mid2'
        ? profile.goalTarget
        : 'final';
  const readiness = useMemo(
    () => computeReadiness(dataset, progress.answers, readinessScope),
    [dataset, progress.answers, readinessScope]
  );

  const dueReviewIds = useMemo(() => {
    const validIds = new Set(dataset.questions.map((q) => q.id));
    return Object.entries(progress.answers)
      .filter(([qid, ans]) => validIds.has(qid) && Boolean(ans.nextReviewAt && ans.nextReviewAt <= todayIso))
      .map(([qid]) => qid);
  }, [dataset.questions, progress.answers, todayIso]);
  const foundationReadMap = progress.foundationRead ?? {};
  const skillStatusMap = progress.skillStatus ?? {};
  const finalExamsList = useMemo(
    () => dataset.exams.filter((e) => e.examType === 'final'),
    [dataset.exams]
  );
  const recentFinalsCount = Math.max(
    1,
    Math.min(Math.max(1, finalExamsList.length), progress.recentFinalsCount ?? 8)
  );
  const dynamicRecentBySkill = useMemo(() => {
    const recentIds = new Set(finalExamsList.slice(0, recentFinalsCount).map((e) => e.id));
    const qCounts: Record<string, number> = {};
    const examSets: Record<string, Set<string>> = {};
    for (const q of dataset.questions) {
      if (q.examType === 'final' && recentIds.has(q.examId)) {
        qCounts[q.skillId] = (qCounts[q.skillId] ?? 0) + 1;
        if (!examSets[q.skillId]) examSets[q.skillId] = new Set();
        examSets[q.skillId].add(q.examId);
      }
    }
    const distinct: Record<string, number> = {};
    for (const [sid, s] of Object.entries(examSets)) distinct[sid] = s.size;
    return { qCounts, distinct };
  }, [dataset.questions, finalExamsList, recentFinalsCount]);
  const readSkillsCount = useMemo(
    () => dataset.skills.filter((s) => foundationReadMap[s.id]).length,
    [dataset.skills, foundationReadMap]
  );
  const autoPlan = progress.studyPlan?.autoPlan ?? null;
  const todayPlanDay = useMemo(() => getTodayPlanDay(autoPlan), [autoPlan]);
  const skillMap = useMemo(
    () => Object.fromEntries(dataset.skills.map((s) => [s.id, s])),
    [dataset.skills]
  );
  const skillsByChapter = useMemo(() => {
    const map: Record<string, typeof dataset.skills> = {};
    for (const sk of dataset.skills) {
      if (!map[sk.chapterId]) map[sk.chapterId] = [];
      map[sk.chapterId].push(sk);
    }
    return map;
  }, [dataset.skills]);

  const partialExams = useMemo(
    () => dataset.exams.filter((e) => e.missingQuestions && e.missingQuestions.length > 0),
    [dataset.exams]
  );

  // Compute scoped target questions, exams range, per-skill & per-chapter mastery
  const stats = useMemo(() => {
    const selectedLastExams = targetMode === 'last_x' ? examsOfLastType.slice(0, lastX) : [];
    const selectedLastIds = new Set(selectedLastExams.map((e) => e.id));

    const targetQSet = new Set<string>();
    const targetExamsSet = new Set<string>();

    for (const q of dataset.questions) {
      let include = false;
      if (targetMode === 'all') {
        include = true;
      } else if (targetMode === 'mid1' || targetMode === 'mid2' || targetMode === 'final') {
        include = q.examType === targetMode;
      } else {
        include = selectedLastIds.has(q.examId);
      }
      if (include) {
        targetQSet.add(q.id);
        targetExamsSet.add(q.examId);
      }
    }

    const rangeLabel =
      selectedLastExams.length > 1
        ? `${selectedLastExams[selectedLastExams.length - 1].term} — ${selectedLastExams[0].term}`
        : selectedLastExams[0]?.term ?? '';

    let solved = 0;
    let correct = 0;
    let globalWrong = 0;
    let globalBookmarked = 0;

    const byTypeInTarget: Record<ScopeId, number> = { mid1: 0, mid2: 0, final: 0 };
    const byChapterSolved: Record<string, number> = {};
    const byChapterCorrect: Record<string, number> = {};
    const byChapterTotal: Record<string, number> = {};
    const bySkillSolved: Record<string, number> = {};
    const bySkillCorrect: Record<string, number> = {};
    const bySkillTotal: Record<string, number> = {};

    for (const q of dataset.questions) {
      const ans = progress.answers[q.id];
      if (ans && !ans.correct) globalWrong++;
      if (progress.bookmarks[q.id]) globalBookmarked++;

      if (!targetQSet.has(q.id)) continue;

      byTypeInTarget[q.examType]++;
      byChapterTotal[q.chapterId] = (byChapterTotal[q.chapterId] ?? 0) + 1;
      bySkillTotal[q.skillId] = (bySkillTotal[q.skillId] ?? 0) + 1;

      if (ans) {
        solved++;
        byChapterSolved[q.chapterId] = (byChapterSolved[q.chapterId] ?? 0) + 1;
        bySkillSolved[q.skillId] = (bySkillSolved[q.skillId] ?? 0) + 1;
        if (ans.correct) {
          correct++;
          byChapterCorrect[q.chapterId] = (byChapterCorrect[q.chapterId] ?? 0) + 1;
          bySkillCorrect[q.skillId] = (bySkillCorrect[q.skillId] ?? 0) + 1;
        }
      }
    }

    const total = targetQSet.size;
    const accuracy = solved > 0 ? Math.round((correct / solved) * 100) : 0;
    const masteryPct = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Top unmastered skill sorted by Final rank
    const rankedSkills = [...dataset.skills].sort(
      (a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999) || b.allCount - a.allCount
    );
    const recommendedSkill =
      rankedSkills.find((s) => (bySkillCorrect[s.id] ?? 0) < (bySkillTotal[s.id] ?? 0)) ??
      rankedSkills[0];

    const targetFocusIds = targetMode === 'last_x' ? Array.from(targetQSet) : undefined;
    const practiceExamType: ScopeFilter =
      targetMode === 'mid1' || targetMode === 'mid2' || targetMode === 'final'
        ? targetMode
        : targetMode === 'last_x'
          ? lastExamType
          : 'all';

    return {
      total,
      solved,
      correct,
      accuracy,
      masteryPct,
      globalWrong,
      globalBookmarked,
      examsCount: targetExamsSet.size,
      skillsCovered: Object.keys(bySkillTotal).length,
      byTypeInTarget,
      byChapterSolved,
      byChapterCorrect,
      byChapterTotal,
      bySkillSolved,
      bySkillCorrect,
      bySkillTotal,
      recommendedSkill,
      rangeLabel,
      targetFocusIds,
      practiceExamType,
    };
  }, [dataset.questions, dataset.skills, examsOfLastType, lastExamType, lastX, progress.answers, progress.bookmarks, targetMode]);

  const tierSummary = useMemo(() => {
    const counts: Record<number, { skills: number; finalQs: number }> = {
      1: { skills: 0, finalQs: 0 },
      2: { skills: 0, finalQs: 0 },
      3: { skills: 0, finalQs: 0 },
      4: { skills: 0, finalQs: 0 },
      0: { skills: 0, finalQs: 0 },
    };
    for (const sk of dataset.skills) {
      counts[sk.finalTier].skills++;
      counts[sk.finalTier].finalQs += sk.finalCount;
    }
    return counts;
  }, [dataset.skills]);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...dataset.skills]
      .filter((sk) => {
        if (tierFilter !== 'all' && sk.finalTier !== tierFilter) return false;
        if (scopeFilter !== 'all' && sk.scope !== scopeFilter) return false;
        if (chapterFilter !== 'all' && sk.chapterId !== chapterFilter) return false;
        if (q) {
          return (
            sk.id.toLowerCase().includes(q) ||
            sk.section.toLowerCase().includes(q) ||
            sk.titleAr.toLowerCase().includes(q) ||
            sk.titleEn.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort(
        (a, b) =>
          (a.finalRank ?? 999) - (b.finalRank ?? 999) ||
          b.allCount - a.allCount ||
          a.id.localeCompare(b.id)
      );
  }, [chapterFilter, dataset.skills, scopeFilter, searchQuery, tierFilter]);

  const visibleChapters = useMemo(() => {
    if (targetMode === 'mid1') return dataset.chapters.filter((ch) => (stats.byChapterTotal[ch.id] ?? 0) > 0 || ch.scope === 'mid1');
    if (targetMode === 'mid2') return dataset.chapters.filter((ch) => (stats.byChapterTotal[ch.id] ?? 0) > 0 || ch.scope === 'mid2');
    return dataset.chapters;
  }, [dataset.chapters, stats.byChapterTotal, targetMode]);

  const openOpts: OpenPracticeOptions = {
    examType: stats.practiceExamType,
    focusIds: stats.targetFocusIds,
  };

  return (
    <div className="space-y-5">
      {/* Personal Learner Goal & Daily Progress Strip */}
      <section
        id="learner-goal-strip"
        data-learner-strip="true"
        className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {profile?.name ? `أهلاً، ${profile.name}` : 'رحلتك في 103 فيز'}
          </span>
          <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900 font-bold">
            الهدف: {GOAL_LABEL[profile?.goalTarget ?? 'final']}
          </span>
          <span
            data-readiness-pill="true"
            dir="ltr"
            className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 font-mono font-bold tabular-nums"
          >
            الجاهزية: {readiness.estimatedScore}/{readiness.maxScore}
          </span>
          {onOpenDueReview && (
            <button
              type="button"
              data-due-review-pill="true"
              disabled={dueReviewIds.length === 0}
              onClick={() => onOpenDueReview(dueReviewIds)}
              className={`px-2 py-0.5 rounded border font-bold tabular-nums ${
                dueReviewIds.length > 0
                  ? 'border-amber-400 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-300 cursor-pointer'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-400 cursor-default'
              }`}
            >
              مراجعة اليوم ({dueReviewIds.length})
            </button>
          )}
          {daysLeft !== null && (
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
              {daysLeft > 0 ? `باقي ${daysLeft} يوم` : daysLeft === 0 ? 'اليوم الاختبار' : 'مضى الموعد'}
            </span>
          )}
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold tabular-nums">
            التأسيس {readSkillsCount}/{dataset.skills.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400">اليوم</span>
            <div className="w-20 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full ${dailyPct >= 100 ? 'bg-emerald-600' : 'bg-blue-700 dark:bg-blue-500'}`}
                style={{ width: `${dailyPct}%` }}
              />
            </div>
            <span dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
              {todaySolved}/{dailyGoal}
            </span>
          </div>

          <button
            type="button"
            data-open-goal="dashboard"
            onClick={onOpenGoalModal}
            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
          >
            {profile?.name ? 'تعديل الهدف' : 'حدد هدفك'}
          </button>
        </div>
      </section>

      {/* Today's Skills Checklist Strip (synced with Daily Goal Plan) */}
      <section
        id="today-checklist-strip"
        data-today-checklist="true"
        className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-900 dark:text-slate-100">مهام اليوم</span>
            {todayPlanDay && (
              <span dir="ltr" className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {todayPlanDay.completedSkillIds.length}/{todayPlanDay.skillIds.length} · اليوم {todayPlanDay.dayIndex}
              </span>
            )}
          </div>
          {todayPlanDay ? (
            <button
              type="button"
              onClick={onOpenPlanTab}
              className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              الخطة الكاملة ({autoPlan?.days.length ?? 0} يوم)
            </button>
          ) : (
            <button
              type="button"
              data-quick-generate-plan="true"
              onClick={onGenerateQuickPlan}
              className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
            >
              توليد خطة يومية
            </button>
          )}
        </div>

        {todayPlanDay && (
          <div className="flex flex-wrap gap-2">
            {todayPlanDay.skillIds.map((sid) => {
              const sk = skillMap[sid];
              if (!sk) return null;
              const done = todayPlanDay.completedSkillIds.includes(sid);
              return (
                <div
                  key={sid}
                  data-today-skill={sid}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded border text-xs ${
                    done
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14]'
                  }`}
                >
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => onTogglePlanDaySkill(todayPlanDay.dayIndex, sid)}
                      className="accent-blue-700 cursor-pointer"
                    />
                    <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                      {sk.id}
                    </span>
                    <span className={`font-bold max-w-[160px] truncate ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                      {sk.titleAr}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onOpenSkill(sk.id, { openFoundation: true })}
                    className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                  >
                    تأسيس
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSkill(sk.id)}
                    className="px-1.5 py-0.5 rounded bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                  >
                    تدرب
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Target Scope Bar */}
      <section
        id="dashboard-target-bar"
        className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-3 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
              {TARGET_MODES.map((m) => {
                const active = targetMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-dashboard-target={m.id}
                    onClick={() => onSetDashboardTarget(m.id)}
                    className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <span className="px-2 py-1 rounded text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 tabular-nums">
              {stats.total} سؤال
            </span>

            {targetMode === 'last_x' && stats.rangeLabel && (
              <span
                dir="ltr"
                className="px-2 py-1 rounded text-[11px] font-mono font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900"
              >
                {stats.rangeLabel}
              </span>
            )}
          </div>

          {/* Quick Actions (terse 1-3 word labels) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onResumeLast}
              className="px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {progress.lastQuestionId ? 'متابعة' : 'ابدأ الآن'}
            </button>
            {stats.recommendedSkill && (
              <button
                type="button"
                onClick={() => onOpenSkill(stats.recommendedSkill.id, openOpts)}
                className="px-3 py-1.5 rounded border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300 hover:border-rose-500 text-xs font-bold transition-colors cursor-pointer"
              >
                أولوية {stats.recommendedSkill.id}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenWrongQueue}
              disabled={stats.globalWrong === 0}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-45 hover:border-blue-700 cursor-pointer tabular-nums"
            >
              الأخطاء ({stats.globalWrong})
            </button>
            <button
              type="button"
              onClick={onOpenBookmarkedQueue}
              disabled={stats.globalBookmarked === 0}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-45 hover:border-blue-700 cursor-pointer tabular-nums"
            >
              المحفوظ ({stats.globalBookmarked})
            </button>
          </div>
        </div>

        {/* Last X Exams Controls */}
        {targetMode === 'last_x' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
              {(['final', 'mid2', 'mid1'] as ScopeId[]).map((et) => (
                <button
                  key={et}
                  type="button"
                  data-last-exam-type={et}
                  onClick={() => onSetDashboardTarget('last_x', et, lastX)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    lastExamType === et
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {SCOPE_LABEL[et]}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 p-0.5">
              {[3, 5, 8, 10, 15]
                .filter((n) => n <= maxLastExams)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    data-last-exams-preset={n}
                    onClick={() => onSetDashboardTarget('last_x', lastExamType, n)}
                    className={`px-2 py-0.5 rounded font-mono text-xs font-bold cursor-pointer ${
                      lastX === n
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
            </div>

            <div className="inline-flex items-center rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14]">
              <button
                type="button"
                aria-label="إنقاص العدد"
                onClick={() => onSetDashboardTarget('last_x', lastExamType, Math.max(1, lastX - 1))}
                className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="number"
                min={1}
                max={maxLastExams}
                data-last-exams-input="true"
                value={lastX}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onSetDashboardTarget('last_x', lastExamType, Math.max(1, Math.min(maxLastExams, val)));
                  }
                }}
                className="w-10 bg-transparent text-center font-mono text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                aria-label="زيادة العدد"
                onClick={() => onSetDashboardTarget('last_x', lastExamType, Math.min(maxLastExams, lastX + 1))}
                className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Compact 4-Card Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">الإتقان</div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.masteryPct}%
            </span>
            <span dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.correct}/{stats.total}
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-blue-700 dark:bg-blue-500" style={{ width: `${stats.masteryPct}%` }} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">الدقة</div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.accuracy}%
            </span>
            <span dir="ltr" className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.solved} محلول
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">توزيع الأسئلة</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
            <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300">
              نهائي {stats.byTypeInTarget.final}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300">
              ن2 {stats.byTypeInTarget.mid2}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              ن1 {stats.byTypeInTarget.mid1}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-3">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">التغطية</span>
            {partialExams.length > 0 && (
              <button
                type="button"
                data-transparency-toggle="true"
                onClick={() => setShowTransparency((v) => !v)}
                className="text-[10px] font-bold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer tabular-nums"
              >
                الشفافية ({dataset.meta.totalMissingQuestions ?? 0} ناقص)
              </button>
            )}
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {stats.examsCount} اختبار
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.skillsCovered} مهارة
            </span>
          </div>
        </div>
      </section>

      {/* Collapsible Archive Completeness Transparency Panel */}
      {showTransparency && partialExams.length > 0 && (
        <section
          id="transparency-panel"
          className="bg-white dark:bg-[#131920] border border-amber-200 dark:border-amber-900/70 rounded-md overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-amber-200/70 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-slate-900 dark:text-slate-100">
              اكتمال الاختبارات ({dataset.meta.completeExamsCount ?? dataset.exams.length - partialExams.length} / {dataset.exams.length} مكتمل)
            </span>
            <span className="font-mono text-[11px] text-amber-900 dark:text-amber-300 tabular-nums">
              {dataset.meta.totalQuestions} / {dataset.meta.totalExpectedQuestions ?? dataset.meta.totalQuestions} سؤال متاح
            </span>
          </div>
          <div className="max-h-60 overflow-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[#FAFAF9] dark:bg-[#0B0F14] border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-1.5 text-start">الاختبار</th>
                  <th className="px-2 py-1.5 text-center">المتاح</th>
                  <th className="px-2 py-1.5 text-start">الناقص</th>
                  <th className="px-3 py-1.5 text-start">السبب</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {partialExams.map((ex) => {
                  const miss = ex.missingQuestions ?? [];
                  return (
                    <tr key={ex.id} data-partial-exam-row={ex.id}>
                      <td className="px-3 py-1.5 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {ex.titleAr}
                      </td>
                      <td dir="ltr" className="px-2 py-1.5 text-center font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums whitespace-nowrap">
                        {ex.questionCount}/{ex.expectedCount ?? ex.questionCount + miss.length}
                      </td>
                      <td className="px-2 py-1.5 text-slate-700 dark:text-slate-300 tabular-nums">
                        س {miss.map((m) => m.qNumber).join('، ')}
                      </td>
                      <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">
                        {Array.from(new Set(miss.map((m) => m.reasonAr))).join(' / ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Skills Analysis & Final Priority Table */}
      <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              تحليل المهارات ({filteredSkills.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="تصفية الفصل"
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">كل الفصول</option>
                {dataset.chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.titleAr}
                  </option>
                ))}
              </select>

              <input
                type="search"
                aria-label="بحث المهارات"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث مهارة أو قسم..."
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs text-slate-900 dark:text-slate-100 w-40 sm:w-48 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {/* Tier & Scope filter pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['all', 'الكل'],
                [1, `T1 (${tierSummary[1].skills})`],
                [2, `T2 (${tierSummary[2].skills})`],
                [3, `T3 (${tierSummary[3].skills})`],
                [4, `T4 (${tierSummary[4].skills})`],
                [0, `نصفي (${tierSummary[0].skills})`],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={String(val)}
                type="button"
                data-tier-filter={String(val)}
                onClick={() => setTierFilter(val)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                  tierFilter === val
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}

            <span className="mx-1 text-slate-300 dark:text-slate-700">|</span>

            {(['all', 'mid1', 'mid2', 'final'] as ScopeFilter[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                  scopeFilter === sc
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {sc === 'all' ? 'الكل' : SCOPE_LABEL[sc]}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[460px] overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-[#FAFAF9] dark:bg-[#0B0F14] border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 text-center">#</th>
                <th className="px-2 py-2 text-center">الأولوية</th>
                <th className="px-3 py-2 text-start">المهارة</th>
                <th className="px-2 py-2 text-center hidden sm:table-cell">النصفي 1</th>
                <th className="px-2 py-2 text-center hidden sm:table-cell">النصفي 2</th>
                <th className="px-2 py-2 text-center">النهائي</th>
                <th className="px-2 py-2 text-center hidden md:table-cell">حديث ({recentFinalsCount})</th>
                <th className="px-2 py-2 text-center">الإتقان</th>
                <th className="px-3 py-2 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredSkills.map((sk) => {
                const targetTot = stats.bySkillTotal[sk.id] ?? 0;
                const solvedOk = stats.bySkillCorrect[sk.id] ?? 0;
                const st = skillStatusMap[sk.id];
                const isRead = Boolean(foundationReadMap[sk.id]);
                const dotCls =
                  st === 'mastered' || (targetTot > 0 && solvedOk >= targetTot)
                    ? 'bg-emerald-600'
                    : st === 'in_progress' || isRead || solvedOk > 0
                      ? 'bg-blue-600'
                      : 'bg-slate-300 dark:bg-slate-600';
                return (
                  <tr
                    key={sk.id}
                    data-skill-row={sk.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td dir="ltr" className="px-3 py-2 text-center font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {sk.finalRank ?? '—'}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-bold ${tierBadgeClass(sk.finalTier)}`}>
                        {tierLabel(sk.finalTier)}
                      </span>
                    </td>
                    <td className="px-3 py-2 min-w-[180px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dotCls}`} />
                        <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                          {sk.id}
                        </span>
                        <span dir="ltr" className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                          {sk.section}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {sk.titleAr}
                        </span>
                      </div>
                    </td>
                    <td dir="ltr" className="px-2 py-2 text-center font-mono text-slate-700 dark:text-slate-300 hidden sm:table-cell tabular-nums">
                      {sk.mid1Count || '—'}
                    </td>
                    <td dir="ltr" className="px-2 py-2 text-center font-mono text-slate-700 dark:text-slate-300 hidden sm:table-cell tabular-nums">
                      {sk.mid2Count || '—'}
                    </td>
                    <td dir="ltr" className="px-2 py-2 text-center whitespace-nowrap font-mono tabular-nums">
                      <strong className="text-rose-700 dark:text-rose-400">{sk.finalCount}</strong>
                      <span className="text-slate-400 text-[10px]"> ({sk.distinctFinals}/{dataset.meta.totalFinalExams})</span>
                    </td>
                    <td dir="ltr" className="px-2 py-2 text-center whitespace-nowrap font-mono hidden md:table-cell tabular-nums">
                      <strong>{dynamicRecentBySkill.qCounts[sk.id] ?? 0}</strong>
                      <span className="text-slate-400 text-[10px]"> ({dynamicRecentBySkill.distinct[sk.id] ?? 0}/{recentFinalsCount})</span>
                    </td>
                    <td dir="ltr" className="px-2 py-2 text-center font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                      {targetTot > 0 ? `${solvedOk}/${targetTot}` : '—'}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          data-skill-foundation={sk.id}
                          onClick={() => onOpenSkill(sk.id, { openFoundation: true })}
                          className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            isRead
                              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700'
                          }`}
                        >
                          تأسيس
                        </button>
                        <button
                          type="button"
                          disabled={sk.allCount === 0}
                          onClick={() => onOpenSkill(sk.id)}
                          className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          تدرب
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official 1448 Syllabus Chapters Table (Ch. 1 - Ch. 10) */}
      <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            الفصول الرسمية ({visibleChapters.length})
          </h2>
          <span dir="ltr" className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
            1448 · Ch. 1–10
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {visibleChapters.map((ch) => {
            const targetTot = stats.byChapterTotal[ch.id] ?? 0;
            const correctCnt = stats.byChapterCorrect[ch.id] ?? 0;
            const pct = targetTot > 0 ? Math.round((correctCnt / targetTot) * 100) : 0;
            const chSkills = skillsByChapter[ch.id] ?? [];
            const chReadCnt = chSkills.filter((s) => foundationReadMap[s.id]).length;
            const isExpanded = expandedChapterId === ch.id;
            return (
              <div key={ch.id} data-chapter-row={ch.id}>
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <button
                    type="button"
                    data-chapter-expand={ch.id}
                    onClick={() => setExpandedChapterId(isExpanded ? null : ch.id)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                    <span dir="ltr" className="text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">
                      {ch.code}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {ch.titleAr}
                    </span>
                    <span dir="ltr" className="hidden md:inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      {ch.sections}
                    </span>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                      {SCOPE_LABEL[ch.scope]}
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums hidden sm:inline">
                      تأسيس {chReadCnt}/{chSkills.length}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      {targetTot} سؤال
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-12 sm:w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-blue-700 dark:bg-blue-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 w-7 text-left tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <button
                      type="button"
                      data-chapter-lesson={ch.id}
                      onClick={() => onOpenLesson(ch.id)}
                      className="px-2 py-1 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-[11px] font-bold text-blue-700 dark:text-blue-300 hover:border-blue-700 cursor-pointer"
                    >
                      الدرس
                    </button>
                    <button
                      type="button"
                      data-chapter-foundation={ch.id}
                      onClick={() => onOpenChapter(ch.id, { ...openOpts, openFoundation: true })}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                    >
                      تأسيس
                    </button>
                    <button
                      type="button"
                      disabled={targetTot === 0}
                      onClick={() => onOpenChapter(ch.id, openOpts)}
                      className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                    >
                      تدرب
                    </button>
                  </div>
                </div>

                {isExpanded && chSkills.length > 0 && (
                  <div className="bg-[#FAFAF9] dark:bg-[#0B0F14] border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 space-y-1.5">
                    {chSkills.map((sk) => {
                      const skTot = stats.bySkillTotal[sk.id] ?? 0;
                      const skOk = stats.bySkillCorrect[sk.id] ?? 0;
                      const isRead = Boolean(foundationReadMap[sk.id]);
                      const st = skillStatusMap[sk.id];
                      const dotCls =
                        st === 'mastered' || (skTot > 0 && skOk >= skTot)
                          ? 'bg-emerald-600'
                          : st === 'in_progress' || isRead || skOk > 0
                            ? 'bg-blue-600'
                            : 'bg-slate-300 dark:bg-slate-600';
                      return (
                        <div
                          key={sk.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded px-3 py-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotCls}`} />
                            <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                              {sk.id}
                            </span>
                            <span dir="ltr" className="font-mono text-[10px] text-slate-500">
                              {sk.section}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">{sk.titleAr}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span dir="ltr" className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                              {skOk}/{skTot || sk.allCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenSkill(sk.id, { openFoundation: true })}
                              className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                                isRead
                                  ? 'border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-700'
                              }`}
                            >
                              تأسيس
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenSkill(sk.id)}
                              className="px-2.5 py-0.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
                            >
                              تدرب
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
