import type {
  AutoStudyPlan,
  LearnerGoalTarget,
  QuestionItem,
  SkillInfo,
  StudyPlanDay,
} from '../types';

export function todayLocalIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysLocalIso(isoDate: string, offset: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offset);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffDaysInclusive(startIso: string, endIso: string): number {
  const [y1, m1, d1] = startIso.split('-').map(Number);
  const [y2, m2, d2] = endIso.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 14;
  const diff = Math.round((t2 - t1) / 86400000) + 1;
  return Math.max(1, Math.min(60, diff));
}

function skillQuestionLoad(sk: SkillInfo, target: LearnerGoalTarget, questionsBySkill: Record<string, number>): number {
  if (target === 'mid1') return Math.max(1, sk.mid1Count || sk.allCount);
  if (target === 'mid2') return Math.max(1, sk.mid2Count || sk.allCount);
  if (target === 'final') return Math.max(1, sk.finalCount || sk.allCount);
  return Math.max(1, questionsBySkill[sk.id] ?? sk.allCount);
}

export function generateDailySkillPlan(
  target: LearnerGoalTarget,
  dailyGoal: number,
  examDate: string,
  skills: SkillInfo[],
  questions?: QuestionItem[]
): AutoStudyPlan {
  const safeDaily = Math.max(1, Math.min(100, Math.round(dailyGoal) || 15));
  const startDate = todayLocalIso();

  const qBySkill: Record<string, number> = {};
  if (questions) {
    for (const q of questions) {
      qBySkill[q.skillId] = (qBySkill[q.skillId] ?? 0) + 1;
    }
  }

  let orderedSkills: SkillInfo[];
  if (target === 'mid1') {
    orderedSkills = skills.filter((s) => s.scope === 'mid1');
  } else if (target === 'mid2') {
    orderedSkills = skills.filter((s) => s.scope === 'mid2');
  } else if (target === 'final') {
    orderedSkills = [...skills]
      .filter((s) => s.finalCount > 0)
      .sort((a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999));
  } else {
    orderedSkills = [...skills];
  }

  if (orderedSkills.length === 0) orderedSkills = [...skills];

  const totalTargetQuestions = orderedSkills.reduce(
    (sum, s) => sum + skillQuestionLoad(s, target, qBySkill),
    0
  );

  const hasValidFutureDate = Boolean(examDate && examDate >= startDate);
  const totalDays = hasValidFutureDate
    ? diffDaysInclusive(startDate, examDate)
    : Math.max(3, Math.min(45, Math.ceil(totalTargetQuestions / safeDaily)));

  const reserveReview = totalDays >= 10 ? 2 : totalDays >= 4 ? 1 : 0;
  const studyDays = Math.max(1, totalDays - reserveReview);

  // Distribute skills across studyDays balanced by question weight so daily workload aligns with dailyGoal
  const buckets: string[][] = Array.from({ length: studyDays }, () => []);
  const bucketLoads: number[] = Array.from({ length: studyDays }, () => 0);

  let runningLoad = 0;
  for (let i = 0; i < orderedSkills.length; i++) {
    const sk = orderedSkills[i];
    const w = skillQuestionLoad(sk, target, qBySkill);
    const idealByWeight =
      totalTargetQuestions > 0
        ? Math.min(studyDays - 1, Math.floor((runningLoad * studyDays) / totalTargetQuestions))
        : Math.min(studyDays - 1, Math.floor((i * studyDays) / orderedSkills.length));

    // Prevent leaving empty intermediate days if total skills >= studyDays
    let dayIdx = idealByWeight;
    if (orderedSkills.length >= studyDays) {
      const firstEmpty = buckets.findIndex((b) => b.length === 0);
      if (firstEmpty !== -1 && orderedSkills.length - i <= studyDays - firstEmpty) {
        dayIdx = firstEmpty;
      }
    }
    buckets[dayIdx].push(sk.id);
    bucketLoads[dayIdx] += w;
    runningLoad += w;
  }

  const finalEndDate = hasValidFutureDate
    ? examDate
    : addDaysLocalIso(startDate, totalDays - 1);

  const days: StudyPlanDay[] = buckets
    .map((skillIds, idx) => ({
      dayIndex: idx + 1,
      date: addDaysLocalIso(startDate, idx),
      isReviewDay: false,
      skillIds,
      completedSkillIds: [] as string[],
      targetQuestions: bucketLoads[idx] > 0 ? Math.min(bucketLoads[idx], safeDaily) : safeDaily,
    }))
    .filter((d) => d.skillIds.length > 0);

  // Re-index consecutively after removing any empty day buckets (e.g., if skills < days)
  days.forEach((d, idx) => {
    d.dayIndex = idx + 1;
    d.date = addDaysLocalIso(startDate, idx);
  });

  const studyCount = days.length;
  for (let r = 0; r < reserveReview; r++) {
    const topReviewSkills = [...orderedSkills]
      .sort((a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999))
      .slice(0, Math.min(5, orderedSkills.length))
      .map((s) => s.id);
    days.push({
      dayIndex: studyCount + r + 1,
      date: addDaysLocalIso(startDate, studyCount + r),
      isReviewDay: true,
      skillIds: topReviewSkills,
      completedSkillIds: [],
      targetQuestions: safeDaily,
    });
  }

  return {
    id: `plan_${Date.now()}`,
    target,
    dailyGoal: safeDaily,
    startDate,
    examDate: finalEndDate,
    days,
    createdAt: new Date().toISOString(),
  };
}

export function getTodayPlanDay(plan: AutoStudyPlan | null | undefined): StudyPlanDay | null {
  if (!plan || !plan.days.length) return null;
  const today = todayLocalIso();
  const exact = plan.days.find((d) => d.date === today);
  if (exact) return exact;
  const firstPending = plan.days.find((d) => d.completedSkillIds.length < d.skillIds.length);
  return firstPending ?? plan.days[plan.days.length - 1];
}

export function shiftUnfinishedDays(plan: AutoStudyPlan): AutoStudyPlan {
  const today = todayLocalIso();
  const carriedSkills: string[] = [];
  const nextDays: StudyPlanDay[] = [];

  for (const day of plan.days) {
    if (day.date < today) {
      const doneSet = new Set(day.completedSkillIds);
      const pending = day.skillIds.filter((id) => !doneSet.has(id));
      carriedSkills.push(...pending);
      nextDays.push({ ...day, skillIds: day.skillIds.filter((id) => doneSet.has(id)) });
    } else {
      nextDays.push({ ...day });
    }
  }

  // Also carry from first unfinished day if today had overdue items, or redistribute pending skills
  const upcomingStudy = nextDays.filter((d) => d.date >= today && !d.isReviewDay);
  if (carriedSkills.length > 0 && upcomingStudy.length > 0) {
    const existingAll = new Set(upcomingStudy.flatMap((d) => d.skillIds));
    const toPlace = carriedSkills.filter((id) => !existingAll.has(id));
    toPlace.forEach((sid, idx) => {
      upcomingStudy[idx % upcomingStudy.length].skillIds.push(sid);
    });
  } else if (upcomingStudy.length > 1) {
    // Even if all dates are >= today, shift today's pending skills forward 1 day on explicit user shift
    const firstPendingIdx = nextDays.findIndex(
      (d) => !d.isReviewDay && d.completedSkillIds.length < d.skillIds.length
    );
    if (firstPendingIdx !== -1 && firstPendingIdx + 1 < nextDays.length) {
      const src = nextDays[firstPendingIdx];
      const doneSet = new Set(src.completedSkillIds);
      const pending = src.skillIds.filter((id) => !doneSet.has(id));
      if (pending.length > 0) {
        src.skillIds = src.skillIds.filter((id) => doneSet.has(id));
        const dest = nextDays[firstPendingIdx + 1];
        const destSet = new Set(dest.skillIds);
        for (const sid of pending) {
          if (!destSet.has(sid)) dest.skillIds.push(sid);
        }
      }
    }
  }

  return {
    ...plan,
    days: nextDays.filter((d) => d.skillIds.length > 0 || d.completedSkillIds.length > 0),
  };
}
