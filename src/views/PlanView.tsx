import React, { useMemo, useState } from 'react';
import { Calendar, Check, ChevronDown, Plus, RefreshCw, SkipForward, StickyNote, Trash2 } from 'lucide-react';
import type { AutoStudyPlan, LearnerGoalTarget, MistakeReason, PhysDataset, ProgressState, SkillStudyStatus } from '../types';
import { generateDailySkillPlan, getTodayPlanDay, shiftUnfinishedDays, todayLocalIso } from '../utils/planGenerator';
import type { OpenPracticeOptions } from './RoadmapView';

interface PlanViewProps {
  dataset: PhysDataset;
  progress: ProgressState;
  onSetAutoPlan: (plan: AutoStudyPlan | null) => void;
  onTogglePlanDaySkill: (dayIndex: number, skillId: string) => void;
  onCreateCustomList: (name: string, skillIds: string[]) => void;
  onToggleCustomListSkill: (listId: string, skillId: string) => void;
  onDeleteCustomList: (listId: string) => void;
  onSetSkillStatus: (skillId: string, status: SkillStudyStatus) => void;
  onSetSkillNote: (skillId: string, note: string) => void;
  onSetQuestionNote: (qId: string, note: string) => void;
  onOpenSkill: (skillId: string, opts?: OpenPracticeOptions) => void;
  onOpenLesson: (chapterId: string, skillId?: string | null) => void;
  onOpenQuestion: (questionId: string) => void;
}

const TARGET_OPTS: Array<{ id: LearnerGoalTarget; label: string }> = [
  { id: 'final', label: 'النهائي' },
  { id: 'mid1', label: 'النصفي 1' },
  { id: 'mid2', label: 'النصفي 2' },
  { id: 'all', label: 'الكل' },
];

const STATUS_AR: Record<SkillStudyStatus, string> = {
  not_started: 'لم يبدأ',
  in_progress: 'قيد الدراسة',
  mastered: 'متقن',
};

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const PlanView: React.FC<PlanViewProps> = ({
  dataset,
  progress,
  onSetAutoPlan,
  onTogglePlanDaySkill,
  onCreateCustomList,
  onToggleCustomListSkill,
  onDeleteCustomList,
  onSetSkillStatus,
  onSetSkillNote,
  onSetQuestionNote,
  onOpenSkill,
  onOpenLesson,
  onOpenQuestion,
}) => {
  const [subTab, setSubTab] = useState<'daily' | 'checklist' | 'notes'>('daily');
  const [target, setTarget] = useState<LearnerGoalTarget>(
    progress.studyPlan?.autoPlan?.target ?? progress.profile?.goalTarget ?? 'final'
  );
  const [dailyGoal, setDailyGoal] = useState<number>(
    progress.studyPlan?.autoPlan?.dailyGoal ?? progress.profile?.dailyGoal ?? 15
  );
  const [examDate, setExamDate] = useState<string>(
    progress.studyPlan?.autoPlan?.examDate ?? progress.profile?.examDate ?? ''
  );

  // Master checklist grouping
  const [groupBy, setGroupBy] = useState<'chapter' | 'tier'>('chapter');
  const [chkScope, setChkScope] = useState<'all' | 'mid1' | 'mid2' | 'final'>('all');

  // Custom list & notes state
  const [newListName, setNewListName] = useState('');
  const [pickedSkills, setPickedSkills] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const skillMap = useMemo(
    () => Object.fromEntries(dataset.skills.map((s) => [s.id, s])),
    [dataset.skills]
  );
  const questionMap = useMemo(
    () => Object.fromEntries(dataset.questions.map((q) => [q.id, q])),
    [dataset.questions]
  );

  const skillStats = useMemo(() => {
    const solved: Record<string, number> = {};
    const total: Record<string, number> = {};
    for (const q of dataset.questions) {
      total[q.skillId] = (total[q.skillId] ?? 0) + 1;
      if (progress.answers[q.id]?.correct) {
        solved[q.skillId] = (solved[q.skillId] ?? 0) + 1;
      }
    }
    return { solved, total };
  }, [dataset.questions, progress.answers]);

  const autoPlan = progress.studyPlan?.autoPlan ?? null;
  const customLists = progress.studyPlan?.customLists ?? [];
  const todayIso = todayLocalIso();
  const todayDay = getTodayPlanDay(autoPlan);

  const planSummary = useMemo(() => {
    if (!autoPlan) return { total: 0, done: 0 };
    let total = 0;
    let done = 0;
    for (const d of autoPlan.days) {
      total += d.skillIds.length;
      done += d.completedSkillIds.length;
    }
    return { total, done };
  }, [autoPlan]);

  const handleGenerate = () => {
    const nextPlan = generateDailySkillPlan(
      target,
      dailyGoal,
      examDate,
      dataset.skills,
      dataset.questions
    );
    onSetAutoPlan(nextPlan);
  };

  const handleShift = () => {
    if (!autoPlan) return;
    onSetAutoPlan(shiftUnfinishedDays(autoPlan));
  };

  const skillNotesList = useMemo(() => {
    return Object.entries(progress.skillNotes ?? {})
      .filter(([, text]) => Boolean(text?.trim()))
      .map(([sid, text]) => ({ sid, text, skill: skillMap[sid] }));
  }, [progress.skillNotes, skillMap]);

  const questionNotesList = useMemo(() => {
    return Object.entries(progress.questionNotes ?? {})
      .filter(([, text]) => Boolean(text?.trim()))
      .map(([qid, text]) => ({ qid, text, q: questionMap[qid] }))
      .filter((x) => Boolean(x.q));
  }, [progress.questionNotes, questionMap]);

  const mistakeCounts = useMemo(() => {
    const counts: Record<MistakeReason, number> = {
      formula: 0,
      units: 0,
      sign: 0,
      reading: 0,
    };
    let total = 0;
    for (const ans of Object.values(progress.answers)) {
      if (!ans.correct && ans.mistakeReason && ans.mistakeReason in counts) {
        counts[ans.mistakeReason] += 1;
        total += 1;
      }
    }
    return { counts, total };
  }, [progress.answers]);

  const filteredMasterSkills = useMemo(() => {
    const base = dataset.skills.filter((s) => {
      if (chkScope === 'all') return true;
      if (chkScope === 'final') return s.finalCount > 0;
      return s.scope === chkScope;
    });
    if (groupBy === 'tier') {
      return [...base].sort((a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999));
    }
    return base;
  }, [dataset.skills, chkScope, groupBy]);

  return (
    <div className="space-y-4">
      {/* Top Plan Header & Sub-Tabs */}
      <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">خطة المهارات اليومية</h1>
            {autoPlan && (
              <span dir="ltr" className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900 font-mono text-[11px] font-bold tabular-nums">
                {planSummary.done}/{planSummary.total}
              </span>
            )}
          </div>

          <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5 text-xs">
            {(
              [
                ['daily', 'خطة الأيام'],
                ['checklist', `المهارات (${dataset.skills.length})`],
                ['notes', `قوائمي وملاحظاتي (${customLists.length + skillNotesList.length + questionNotesList.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-plan-subtab={id}
                onClick={() => setSubTab(id)}
                className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                  subTab === id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Daily Plan Generator Controls */}
        {subTab === 'daily' && (
          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-2.5 text-xs">
            <div className="space-y-1">
              <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">الهدف</span>
              <select
                aria-label="هدف الخطة"
                value={target}
                onChange={(e) => setTarget(e.target.value as LearnerGoalTarget)}
                className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-bold text-slate-900 dark:text-slate-100"
              >
                {TARGET_OPTS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="plan-daily-goal" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                الهدف اليومي (سؤال)
              </label>
              <input
                id="plan-daily-goal"
                data-plan-daily-input="true"
                type="number"
                min={5}
                max={100}
                value={dailyGoal}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v)) setDailyGoal(Math.max(1, Math.min(100, v)));
                }}
                className="w-20 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] font-mono text-xs font-bold text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="plan-exam-date" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                تاريخ الاختبار
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="plan-exam-date"
                  type="date"
                  min={todayIso}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] font-mono text-xs text-slate-900 dark:text-slate-100"
                />
                {[7, 14, 21].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setExamDate(addDays(d))}
                    className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                  >
                    +{d}ي
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 mr-auto">
              <button
                type="button"
                data-generate-plan="true"
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{autoPlan ? 'تحديث الخطة' : 'توليد الخطة'}</span>
              </button>

              {autoPlan && autoPlan.days.length > 1 && (
                <button
                  type="button"
                  data-shift-plan="true"
                  onClick={handleShift}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 text-xs font-bold hover:border-amber-500 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>ترحيل المتأخر</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Sub-tab 1: Daily Plan Cards */}
      {subTab === 'daily' && (
        !autoPlan ? (
          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-6 text-center space-y-3">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
              أنشئ خطتك اليومية الآن لتوزيع المهارات حسب هدفك اليومي ({dailyGoal} سؤال/يوم)
            </p>
            <button
              type="button"
              onClick={handleGenerate}
              className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              توليد الخطة اليومية
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-plan-days-grid="true">
            {autoPlan.days.map((day) => {
              const isToday = todayDay?.dayIndex === day.dayIndex;
              const doneCnt = day.completedSkillIds.length;
              const totCnt = day.skillIds.length;
              const isDayDone = totCnt > 0 && doneCnt >= totCnt;
              return (
                <section
                  key={day.dayIndex}
                  data-plan-day={day.dayIndex}
                  className={`bg-white dark:bg-[#131920] rounded-md border p-3.5 space-y-2.5 ${
                    isToday
                      ? 'border-blue-700 dark:border-blue-500'
                      : day.isReviewDay
                        ? 'border-amber-300 dark:border-amber-800'
                        : isDayDone
                          ? 'border-emerald-300 dark:border-emerald-800'
                          : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          isToday
                            ? 'bg-blue-700 text-white'
                            : day.isReviewDay
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {isToday ? `اليوم · ${day.dayIndex}` : `اليوم ${day.dayIndex}`}
                      </span>
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {day.date}
                      </span>
                      {day.isReviewDay && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                          مراجعة شاملة
                        </span>
                      )}
                    </div>
                    <span dir="ltr" className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      {doneCnt}/{totCnt}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {day.skillIds.map((sid) => {
                      const sk = skillMap[sid];
                      if (!sk) return null;
                      const checked = day.completedSkillIds.includes(sid);
                      const isRead = Boolean(progress.foundationRead?.[sid]);
                      const ok = skillStats.solved[sid] ?? 0;
                      const tot = skillStats.total[sid] ?? sk.allCount;
                      return (
                        <div
                          key={`${day.dayIndex}-${sid}`}
                          data-plan-skill-item={`${day.dayIndex}:${sid}`}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs"
                        >
                          <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onTogglePlanDaySkill(day.dayIndex, sid)}
                              className="w-4 h-4 shrink-0 accent-blue-700 cursor-pointer"
                            />
                            <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400 shrink-0">
                              {sk.id}
                            </span>
                            <span className={`font-bold truncate ${checked ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                              {sk.titleAr}
                            </span>
                          </label>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span dir="ltr" className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums hidden sm:inline">
                              {ok}/{tot}
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenLesson(sk.chapterId, sk.id)}
                              className="px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:border-blue-700 cursor-pointer"
                            >
                              الدرس
                            </button>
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
                              className="px-2 py-0.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
                            >
                              تدرب
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )
      )}

      {/* Sub-tab 2: Master 35-Skill Checklist */}
      {subTab === 'checklist' && (
        <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] p-0.5">
              <button
                type="button"
                onClick={() => setGroupBy('chapter')}
                className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                  groupBy === 'chapter' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                حسب الفصول
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('tier')}
                className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                  groupBy === 'tier' ? 'bg-rose-700 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                أولوية النهائي
              </button>
            </div>

            <div className="flex items-center gap-1">
              {(['all', 'mid1', 'mid2', 'final'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setChkScope(sc)}
                  className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                    chkScope === sc
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sc === 'all' ? 'الكل' : sc === 'mid1' ? 'ن1' : sc === 'mid2' ? 'ن2' : 'نهائي'}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredMasterSkills.map((sk) => {
              const st: SkillStudyStatus = progress.skillStatus?.[sk.id] ?? 'not_started';
              const isRead = Boolean(progress.foundationRead?.[sk.id]);
              const ok = skillStats.solved[sk.id] ?? 0;
              const tot = skillStats.total[sk.id] ?? sk.allCount;
              const nextSt: SkillStudyStatus =
                st === 'mastered' ? 'not_started' : st === 'in_progress' ? 'mastered' : 'in_progress';
              return (
                <div
                  key={sk.id}
                  data-checklist-skill={sk.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSetSkillStatus(sk.id, st === 'mastered' ? 'not_started' : 'mastered')}
                      aria-label={`تبديل حالة ${sk.id}`}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                        st === 'mastered'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : st === 'in_progress'
                            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-700 dark:text-blue-300'
                            : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {st === 'mastered' && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400 shrink-0">
                      {sk.id}
                    </span>
                    <span dir="ltr" className="font-mono text-[10px] text-slate-500 hidden sm:inline shrink-0">
                      {sk.section}
                    </span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 truncate">{sk.titleAr}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetSkillStatus(sk.id, nextSt)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                        st === 'mastered'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                          : st === 'in_progress'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {STATUS_AR[st]}
                    </button>
                    <span dir="ltr" className="font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums w-12 text-center">
                      {ok}/{tot}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenLesson(sk.chapterId, sk.id)}
                      className="px-2 py-1 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:border-blue-700 cursor-pointer"
                    >
                      الدرس
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSkill(sk.id, { openFoundation: true })}
                      className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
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
                      className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
                    >
                      تدرب
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sub-tab 3: Custom Lists + Unified Notes */}
      {subTab === 'notes' && (
        <div className="space-y-4">
          {mistakeCounts.total > 0 && (
            <section
              data-mistake-diagnosis="true"
              className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-extrabold text-slate-900 dark:text-slate-100">تشخيص الأخطاء</h2>
                <span dir="ltr" className="font-mono font-bold text-slate-500 tabular-nums">
                  {mistakeCounts.total}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    ['formula', 'قانون'],
                    ['units', 'وحدات'],
                    ['sign', 'إشارة/زاوية'],
                    ['reading', 'قراءة'],
                  ] as const
                ).map(([key, lbl]) => (
                  <div
                    key={key}
                    className="px-3 py-2 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between gap-2"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-300">{lbl}</span>
                    <span dir="ltr" className="font-mono font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">
                      {mistakeCounts.counts[key]}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Custom Revision List Creator */}
          <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
            <h2 className="font-extrabold text-slate-900 dark:text-slate-100">قائمة مراجعة مخصصة</h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="اسم القائمة (مثلاً: مراجعة ليلة النهائي)..."
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
              >
                <span>اختيار المهارات ({pickedSkills.length})</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                disabled={!newListName.trim() || pickedSkills.length === 0}
                onClick={() => {
                  onCreateCustomList(newListName, pickedSkills);
                  setNewListName('');
                  setPickedSkills([]);
                  setPickerOpen(false);
                }}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 disabled:opacity-45 text-white font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إنشاء</span>
              </button>
            </div>

            {pickerOpen && (
              <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                {dataset.skills.map((sk) => {
                  const selected = pickedSkills.includes(sk.id);
                  return (
                    <label
                      key={sk.id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded border cursor-pointer ${
                        selected
                          ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() =>
                          setPickedSkills((prev) =>
                            prev.includes(sk.id) ? prev.filter((x) => x !== sk.id) : [...prev, sk.id]
                          )
                        }
                        className="accent-blue-700"
                      />
                      <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                        {sk.id}
                      </span>
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">{sk.titleAr}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {customLists.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {customLists.map((lst) => (
                  <div
                    key={lst.id}
                    className="border border-slate-200 dark:border-slate-800 rounded p-3 space-y-2 bg-[#FAFAF9] dark:bg-[#0B0F14]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-slate-100">{lst.name}</span>
                      <div className="flex items-center gap-2">
                        <span dir="ltr" className="font-mono text-[11px] font-bold text-slate-500">
                          {lst.completedSkillIds.length}/{lst.skillIds.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomList(lst.id)}
                          aria-label="حذف القائمة"
                          className="p-1 text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {lst.skillIds.map((sid) => {
                        const sk = skillMap[sid];
                        if (!sk) return null;
                        const done = lst.completedSkillIds.includes(sid);
                        return (
                          <div key={sid} className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-[#131920] px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800">
                            <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => onToggleCustomListSkill(lst.id, sid)}
                                className="accent-blue-700"
                              />
                              <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                                {sk.id}
                              </span>
                              <span className={`truncate ${done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                {sk.titleAr}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => onOpenSkill(sk.id)}
                              className="px-2 py-0.5 rounded bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                            >
                              تدرب
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Unified Skill & Question Notes */}
          <section className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-slate-100">
              <StickyNote className="w-4 h-4 text-amber-600" />
              <span>ملاحظاتي ({skillNotesList.length + questionNotesList.length})</span>
            </div>

            {skillNotesList.length === 0 && questionNotesList.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400 py-2">
                لا توجد ملاحظات مسجلة بعد — يمكنك إضافة ملاحظة داخل تأسيس أي مهارة أو أسفل أي سؤال.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {skillNotesList.map(({ sid, text, skill }) => (
                  <div key={`sn-${sid}`} className="border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15 rounded p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span dir="ltr" className="font-mono font-bold text-blue-700 dark:text-blue-400">
                        {sid} · {skill?.titleAr}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSkill(sid, { openFoundation: true })}
                          className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          فتح
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetSkillNote(sid, '')}
                          aria-label="حذف الملاحظة"
                          className="text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{text}</p>
                  </div>
                ))}

                {questionNotesList.map(({ qid, text, q }) => (
                  <div key={`qn-${qid}`} className="border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15 rounded p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {q!.term} · س {q!.qNumber} ({q!.skillId})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenQuestion(qid)}
                          className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          فتح
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetQuestionNote(qid, '')}
                          aria-label="حذف الملاحظة"
                          className="text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
