import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ExamInfo, LearnerGoalTarget, LearnerProfile } from '../types';
import { todayLocalIso } from '../store/useProgress';

interface GoalSetupModalProps {
  open: boolean;
  initialProfile?: LearnerProfile;
  recentFinalsCount: number;
  finalExams: ExamInfo[];
  isFirstRun: boolean;
  onSave: (profile: LearnerProfile, recentFinalsCount: number) => void;
  onClose: () => void;
}

const GOAL_OPTIONS: Array<{ id: LearnerGoalTarget; label: string; scope: string }> = [
  { id: 'mid1', label: 'النصفي 1', scope: 'Ch. 1–4' },
  { id: 'mid2', label: 'النصفي 2', scope: 'Ch. 5–8' },
  { id: 'final', label: 'النهائي', scope: 'Ch. 1–10' },
  { id: 'all', label: 'الكل', scope: '58 اختبار' },
];

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const GoalSetupModal: React.FC<GoalSetupModalProps> = ({
  open,
  initialProfile,
  recentFinalsCount,
  finalExams,
  isFirstRun,
  onSave,
  onClose,
}) => {
  const maxFinals = Math.max(1, finalExams.length);
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [goalTarget, setGoalTarget] = useState<LearnerGoalTarget>(
    initialProfile?.goalTarget ?? 'final'
  );
  const [dailyGoal, setDailyGoal] = useState<number>(initialProfile?.dailyGoal ?? 15);
  const [examDate, setExamDate] = useState<string>(initialProfile?.examDate ?? '');
  const [recentCount, setRecentCount] = useState<number>(
    Math.max(1, Math.min(maxFinals, recentFinalsCount || 8))
  );
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialProfile?.name ?? '');
      setGoalTarget(initialProfile?.goalTarget ?? 'final');
      setDailyGoal(initialProfile?.dailyGoal ?? 15);
      setExamDate(initialProfile?.examDate ?? '');
      setRecentCount(Math.max(1, Math.min(maxFinals, recentFinalsCount || 8)));
      setErr('');
    }
  }, [open, initialProfile, recentFinalsCount, maxFinals]);

  if (!open) return null;

  const selectedRecent = finalExams.slice(0, recentCount);
  const rangeLabel =
    selectedRecent.length > 1
      ? `${selectedRecent[selectedRecent.length - 1].term} — ${selectedRecent[0].term}`
      : selectedRecent[0]?.term ?? '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setErr('اكتب اسمك أولاً');
      return;
    }
    onSave(
      {
        name: cleanName,
        goalTarget,
        examDate: examDate.trim(),
        dailyGoal: Math.max(1, Math.min(100, Number(dailyGoal) || 15)),
        onboarded: true,
      },
      Math.max(1, Math.min(maxFinals, Number(recentCount) || 8))
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الإعدادات والهدف"
      data-goal-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-700 rounded-md">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {isFirstRun ? 'بداية رحلتك · 103 فيز' : 'الإعدادات والهدف'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-xs">
          {/* Name */}
          <div className="space-y-1.5">
            <label htmlFor="learner-name-input" className="block font-bold text-slate-700 dark:text-slate-200">
              الاسم
            </label>
            <input
              id="learner-name-input"
              data-profile-name="true"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (err) setErr('');
              }}
              placeholder="اكتب اسمك..."
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-700"
            />
            {err && <p className="text-[11px] font-bold text-red-600 dark:text-red-400">{err}</p>}
          </div>

          {/* Goal Exam Target */}
          <div className="space-y-1.5">
            <span className="block font-bold text-slate-700 dark:text-slate-200">الهدف الحالي</span>
            <div className="grid grid-cols-2 gap-2">
              {GOAL_OPTIONS.map((opt) => {
                const active = goalTarget === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-goal-option={opt.id}
                    onClick={() => setGoalTarget(opt.id)}
                    className={`px-3 py-2 rounded border text-right flex items-center justify-between cursor-pointer ${
                      active
                        ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 font-extrabold'
                        : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-700 dark:text-slate-300 font-semibold hover:border-slate-400'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span dir="ltr" className="font-mono text-[10px] opacity-75">
                      {opt.scope}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Goal */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="learner-daily-goal" className="font-bold text-slate-700 dark:text-slate-200">
                الهدف اليومي
              </label>
              <span className="font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                {dailyGoal} سؤال / يوم
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[10, 15, 20, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  data-daily-preset={n}
                  onClick={() => setDailyGoal(n)}
                  className={`flex-1 py-1.5 rounded border font-mono text-xs font-bold cursor-pointer ${
                    dailyGoal === n
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                id="learner-daily-goal"
                type="number"
                min={1}
                max={100}
                value={dailyGoal}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v)) setDailyGoal(Math.max(1, Math.min(100, v)));
                }}
                className="w-16 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-center font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Editable Recent Finals Count */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="learner-recent-finals" className="font-bold text-slate-700 dark:text-slate-200">
                النهائيات الحديثة
              </label>
              <div className="flex items-center gap-1.5">
                {rangeLabel && (
                  <span dir="ltr" className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {rangeLabel}
                  </span>
                )}
                <span className="font-mono font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                  آخر {recentCount}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {[3, 5, 8, 10, 12]
                .filter((n) => n <= maxFinals)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    data-recent-preset={n}
                    onClick={() => setRecentCount(n)}
                    className={`flex-1 py-1.5 rounded border font-mono text-xs font-bold cursor-pointer ${
                      recentCount === n
                        ? 'bg-rose-700 text-white border-rose-700'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              <input
                id="learner-recent-finals"
                data-recent-finals-input="true"
                type="number"
                min={1}
                max={maxFinals}
                value={recentCount}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v)) setRecentCount(Math.max(1, Math.min(maxFinals, v)));
                }}
                className="w-14 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-center font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Optional Exam Date */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="learner-exam-date" className="font-bold text-slate-700 dark:text-slate-200">
                موعد الاختبار (اختياري)
              </label>
              {examDate && (
                <button
                  type="button"
                  onClick={() => setExamDate('')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  مسح
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="learner-exam-date"
                type="date"
                min={todayLocalIso()}
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-mono text-slate-900 dark:text-slate-100"
              />
              <div className="inline-flex items-center gap-1">
                {[7, 14, 21].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setExamDate(addDaysIso(d))}
                    className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                  >
                    +{d}ي
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              data-goal-skip="true"
              onClick={onClose}
              className="px-3 py-2 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-slate-400 cursor-pointer"
            >
              {isFirstRun ? 'لاحقاً' : 'إلغاء'}
            </button>
            <button
              type="submit"
              data-goal-save="true"
              className="px-4 py-2 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              {isFirstRun ? 'ابدأ الرحلة' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
