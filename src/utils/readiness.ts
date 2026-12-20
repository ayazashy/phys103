import type { AnswerEntry, PhysDataset, ScopeId } from '../types';

export interface WeakestChapterItem {
  chapterId: string;
  code: string;
  titleAr: string;
  weight: number;
  pct: number;
  answered: number;
  correct: number;
  total: number;
}

export interface ReadinessResult {
  scope: ScopeId;
  estimatedScore: number;
  maxScore: number;
  pct: number;
  weakestChapters: WeakestChapterItem[];
}

const SCOPE_META: Record<ScopeId, { maxScore: number; chapters: string[] }> = {
  mid1: { maxScore: 15, chapters: ['ch1', 'ch2', 'ch3', 'ch4'] },
  mid2: { maxScore: 15, chapters: ['ch5', 'ch6', 'ch7', 'ch8'] },
  final: {
    maxScore: 40,
    chapters: ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'ch10'],
  },
};

export function computeReadiness(
  dataset: PhysDataset,
  answers: Record<string, AnswerEntry>,
  scope: ScopeId = 'final'
): ReadinessResult {
  const cfg = SCOPE_META[scope];
  const allowed = new Set(cfg.chapters);
  const scopeChapters = dataset.chapters.filter((ch) => allowed.has(ch.id));

  const chWeights = scopeChapters.map((ch) => {
    if (scope === 'mid1') return ch.mid1Count;
    if (scope === 'mid2') return ch.mid2Count;
    return ch.finalCount;
  });
  let totalWeight = chWeights.reduce((sum, w) => sum + w, 0);
  const useFallbackWeight = totalWeight === 0;
  if (useFallbackWeight) {
    totalWeight = scopeChapters.reduce((sum, ch) => sum + Math.max(1, ch.questionCount), 0);
  }

  const byChapter: Record<string, { total: number; answered: number; correct: number }> = {};
  for (const ch of scopeChapters) {
    byChapter[ch.id] = { total: 0, answered: 0, correct: 0 };
  }

  for (const q of dataset.questions) {
    if (!allowed.has(q.chapterId)) continue;
    const bucket = byChapter[q.chapterId];
    if (!bucket) continue;
    bucket.total += 1;
    const ans = answers[q.id];
    if (ans) {
      bucket.answered += 1;
      if (ans.correct) bucket.correct += 1;
    }
  }

  let weightedMastery = 0;
  const chapterItems: WeakestChapterItem[] = scopeChapters.map((ch, idx) => {
    const rawWeight = useFallbackWeight ? Math.max(1, ch.questionCount) : chWeights[idx];
    const normWeight = totalWeight > 0 ? rawWeight / totalWeight : 0;
    const st = byChapter[ch.id] ?? { total: 0, answered: 0, correct: 0 };

    // Combine accuracy with gentle coverage ramp (reaches full weight by 12 questions in chapter)
    const accuracy = st.answered > 0 ? st.correct / st.answered : 0;
    const coverageThreshold = Math.max(1, Math.min(st.total, 12));
    const confidence = st.answered > 0 ? 0.35 + 0.65 * Math.min(1, st.answered / coverageThreshold) : 0;
    const mastery = accuracy * confidence;

    weightedMastery += normWeight * mastery;

    return {
      chapterId: ch.id,
      code: ch.code,
      titleAr: ch.titleAr,
      weight: rawWeight,
      pct: Math.round(mastery * 100),
      answered: st.answered,
      correct: st.correct,
      total: st.total,
    };
  });

  const rawScore = weightedMastery * cfg.maxScore;
  const estimatedScore = Math.round(rawScore * 10) / 10;
  const pct = Math.min(100, Math.max(0, Math.round(weightedMastery * 100)));

  const weakestChapters = [...chapterItems]
    .filter((item) => item.weight > 0)
    .sort((a, b) => a.pct - b.pct || b.weight - a.weight)
    .slice(0, 3);

  return {
    scope,
    estimatedScore,
    maxScore: cfg.maxScore,
    pct,
    weakestChapters,
  };
}
