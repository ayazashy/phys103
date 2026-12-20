import React, { useEffect, useMemo, useState } from 'react';
import { FigureLightbox } from '../components/FigureLightbox';
import { LatexBlock, MathText } from '../components/MathText';
import type {
  AnswerEntry,
  ExamAttemptRecord,
  LessonsDataset,
  OptionKey,
  PhysDataset,
  QuestionItem,
  QuestionOption,
  ScopeFilter,
  ScopeId,
} from '../types';

interface ExamsViewProps {
  dataset: PhysDataset;
  lessonsDataset?: LessonsDataset | null;
  answers?: Record<string, AnswerEntry>;
  examHistory: ExamAttemptRecord[];
  onRecordAttempt: (attempt: ExamAttemptRecord) => void;
  onRecordExamAnswers?: (
    entries: Array<{ qId: string; selected: OptionKey; correct: OptionKey; skillId?: string }>
  ) => void;
  onRecordQuickCheck?: (qqId: string, selected: string, correct: boolean) => void;
  onReviewQuestions: (ids: string[]) => void;
}

interface SessionQuestion {
  id: string;
  isQuickCheck?: boolean;
  qqLabel?: string;
  chapterId: string;
  term: string;
  qNumber: number;
  stem: string;
  stemFigures: string[];
  options: Array<{ key: string; text: string; figure?: string }>;
  correctOption: string;
  constants: string[];
  skillId?: string;
  explanationAr?: string;
  solution?: QuestionItem['solution'];
}

interface ActiveSession {
  title: string;
  mode: 'past' | 'mock';
  questions: SessionQuestion[];
  durationSec: number;
  answers: Record<string, string>;
  flagged: Record<string, boolean>;
  startedAtMs: number;
  submitted: boolean;
}

function fisherYates<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function toSessionQ(q: QuestionItem): SessionQuestion {
  return {
    id: q.id,
    chapterId: q.chapterId,
    term: q.term,
    qNumber: q.qNumber,
    stem: q.stem,
    stemFigures: q.stemFigures,
    options: q.options as QuestionOption[],
    correctOption: q.correctOption,
    constants: q.constants,
    skillId: q.skillId,
    solution: q.solution,
  };
}

export const ExamsView: React.FC<ExamsViewProps> = ({
  dataset,
  lessonsDataset = null,
  answers: progressAnswers = {},
  examHistory,
  onRecordAttempt,
  onRecordExamAnswers,
  onRecordQuickCheck,
  onReviewQuestions,
}) => {
  const [subTab, setSubTab] = useState<'past' | 'mock'>('past');
  const [pastTypeFilter, setPastTypeFilter] = useState<ScopeFilter>('all');
  const [includeQuickChecks, setIncludeQuickChecks] = useState<boolean>(true);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [curIdx, setCurIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showPostSolutions, setShowPostSolutions] = useState(false);
  const [showConstants, setShowConstants] = useState(false);

  const visiblePastExams = useMemo(
    () => (pastTypeFilter === 'all' ? dataset.exams : dataset.exams.filter((ex) => ex.examType === pastTypeFilter)),
    [dataset.exams, pastTypeFilter]
  );

  const qMap = useMemo(() => Object.fromEntries(dataset.questions.map((q) => [q.id, q])), [dataset.questions]);
  const chMap = useMemo(() => Object.fromEntries(dataset.chapters.map((c) => [c.id, c])), [dataset.chapters]);

  useEffect(() => {
    if (!session || session.submitted) return;
    const t = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - session.startedAtMs) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [session?.startedAtMs, session?.submitted]);

  const startPastExam = (examId: string) => {
    const ex = dataset.exams.find((e) => e.id === examId);
    if (!ex) return;
    const qs = ex.questionIds.map((id) => qMap[id]).filter(Boolean).map(toSessionQ);
    if (!qs.length) return;
    setCurIdx(0);
    setElapsedSec(0);
    setShowConstants(false);
    setShowPostSolutions(false);
    setSession({
      title: ex.titleAr,
      mode: 'past',
      questions: qs,
      durationSec: ex.examType === 'final' ? 7200 : 5400,
      answers: {},
      flagged: {},
      startedAtMs: Date.now(),
      submitted: false,
    });
  };

  const startMockExam = (scopeId: ScopeId) => {
    const scope = dataset.scopes.find((s) => s.id === scopeId);
    if (!scope) return;
    const allowed = new Set(scope.chapters);

    // Optional coordinator Quick Checks (up to 3) from scope chapters
    const qqPool: SessionQuestion[] = [];
    if (includeQuickChecks && lessonsDataset?.chapters?.length) {
      for (const ch of lessonsDataset.chapters) {
        if (!allowed.has(ch.chapterId)) continue;
        for (const st of ch.steps) {
          for (const qq of st.quickChecks) {
            if (!qq.inCoordinatorSlides) continue;
            qqPool.push({
              id: `qq:${qq.id}`,
              isQuickCheck: true,
              qqLabel: qq.label,
              chapterId: ch.chapterId,
              term: qq.label,
              qNumber: 0,
              stem: qq.stem,
              stemFigures: qq.figure ? [qq.figure] : [],
              options: qq.options,
              correctOption: qq.correctOption,
              constants: [],
              explanationAr: qq.explanationAr,
            });
          }
        }
      }
    }
    const pickedQqs = fisherYates(qqPool).slice(0, Math.min(3, qqPool.length, Math.max(0, scope.mockCount - 1)));
    const pastTarget = Math.max(1, scope.mockCount - pickedQqs.length);

    // Stratified sampling proportional to chapter exam weights
    const poolByCh: Record<string, QuestionItem[]> = {};
    for (const q of dataset.questions) {
      if (!allowed.has(q.chapterId)) continue;
      if (!poolByCh[q.chapterId]) poolByCh[q.chapterId] = [];
      poolByCh[q.chapterId].push(q);
    }

    const scopeChapters = dataset.chapters.filter(
      (c) => allowed.has(c.id) && (poolByCh[c.id]?.length ?? 0) > 0
    );
    const rawWeights = scopeChapters.map((c) => {
      if (scopeId === 'mid1') return c.mid1Count || c.questionCount || 1;
      if (scopeId === 'mid2') return c.mid2Count || c.questionCount || 1;
      return c.finalCount || c.questionCount || 1;
    });
    const sumWeights = rawWeights.reduce((a, b) => a + b, 0) || 1;

    // Largest-remainder quota allocation
    const quotas = scopeChapters.map((c, idx) => {
      const exact = (rawWeights[idx] / sumWeights) * pastTarget;
      const base = Math.min(poolByCh[c.id].length, Math.floor(exact));
      return { cid: c.id, count: base, rem: exact - Math.floor(exact), max: poolByCh[c.id].length };
    });
    let allocated = quotas.reduce((sum, q) => sum + q.count, 0);
    const byRem = [...quotas].sort((a, b) => b.rem - a.rem || Math.random() - 0.5);
    while (allocated < pastTarget) {
      let added = false;
      for (const item of byRem) {
        if (allocated >= pastTarget) break;
        if (item.count < item.max) {
          item.count += 1;
          allocated += 1;
          added = true;
        }
      }
      if (!added) break;
    }

    // Inside each chapter, bias wrong -> unseen -> correct, freshly shuffled inside each tier
    const pickedPast: SessionQuestion[] = [];
    for (const qInfo of quotas) {
      if (qInfo.count <= 0) continue;
      const list = poolByCh[qInfo.cid] ?? [];
      const wrong = fisherYates(list.filter((q) => progressAnswers[q.id] && !progressAnswers[q.id].correct));
      const unseen = fisherYates(list.filter((q) => !progressAnswers[q.id]));
      const correct = fisherYates(list.filter((q) => progressAnswers[q.id]?.correct));
      const ordered = [...wrong, ...unseen, ...correct];
      pickedPast.push(...ordered.slice(0, qInfo.count).map(toSessionQ));
    }

    const picked = fisherYates([...pickedPast, ...pickedQqs]);
    if (!picked.length) return;
    setCurIdx(0);
    setElapsedSec(0);
    setShowConstants(false);
    setShowPostSolutions(false);
    setSession({
      title: `محاكي · ${scope.titleAr}`,
      mode: 'mock',
      questions: picked,
      durationSec: scope.durationMin * 60,
      answers: {},
      flagged: {},
      startedAtMs: Date.now(),
      submitted: false,
    });
  };

  const submitSession = () => {
    if (!session || session.submitted) return;
    const duration = Math.max(1, Math.floor((Date.now() - session.startedAtMs) / 1000));
    const correct = session.questions.filter((q) => session.answers[q.id] === q.correctOption).length;
    onRecordAttempt({
      id: `ex_${Date.now()}`,
      title: session.title,
      mode: session.mode,
      total: session.questions.length,
      correct,
      durationSec: duration,
      completedAt: new Date().toISOString(),
    });

    const pastEntries: Array<{ qId: string; selected: OptionKey; correct: OptionKey; skillId?: string }> = [];
    for (const q of session.questions) {
      const picked = session.answers[q.id];
      if (!picked) continue;
      if (q.isQuickCheck) {
        const qqId = q.id.replace(/^qq:/, '');
        onRecordQuickCheck?.(qqId, picked, picked === q.correctOption);
      } else {
        pastEntries.push({
          qId: q.id,
          selected: picked as OptionKey,
          correct: q.correctOption as OptionKey,
          skillId: q.skillId,
        });
      }
    }
    if (pastEntries.length > 0) {
      onRecordExamAnswers?.(pastEntries);
    }

    setElapsedSec(duration);
    setSession({ ...session, submitted: true });
  };

  if (session) {
    const curQ = session.questions[curIdx];
    const remaining = Math.max(0, session.durationSec - elapsedSec);
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;

    if (session.submitted) {
      const correctCount = session.questions.filter((q) => session.answers[q.id] === q.correctOption).length;
      const wrongIds = session.questions
        .filter((q) => !q.isQuickCheck && session.answers[q.id] !== q.correctOption)
        .map((q) => q.id);
      const pct = Math.round((correctCount / session.questions.length) * 100);

      const byChapter: Record<string, { total: number; correct: number }> = {};
      for (const q of session.questions) {
        if (!byChapter[q.chapterId]) byChapter[q.chapterId] = { total: 0, correct: 0 };
        byChapter[q.chapterId].total++;
        if (session.answers[q.id] === q.correctOption) byChapter[q.chapterId].correct++;
      }

      return (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">{session.title}</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {correctCount} / {session.questions.length} ({pct}%)
              </div>
            </div>
            <div className="flex items-center gap-2">
              {wrongIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    onReviewQuestions(wrongIds);
                  }}
                  className="px-3.5 py-2 rounded bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  مراجعة الأخطاء ({wrongIds.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setSession(null)}
                className="px-3.5 py-2 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                رجوع
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800">
            {Object.entries(byChapter).map(([cid, s]) => {
              const ch = chMap[cid];
              return (
                <div key={cid} className="px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800 dark:text-slate-200">
                    {ch ? `${ch.code} · ${ch.titleAr}` : cid}
                  </span>
                  <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                    {s.correct} / {s.total}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              data-exam-review-solutions="true"
              onClick={() => setShowPostSolutions((v) => !v)}
              className="px-3.5 py-1.5 rounded border border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300 text-xs font-bold cursor-pointer"
            >
              {showPostSolutions ? 'إخفاء الأسئلة والحلول' : `عرض الأسئلة والحلول (${session.questions.length})`}
            </button>
          </div>

          {showPostSolutions && (
            <div className="space-y-3" data-post-exam-solutions="true">
              {session.questions.map((q, idx) => {
                const picked = session.answers[q.id];
                const ok = picked === q.correctOption;
                return (
                  <div
                    key={q.id}
                    className={`bg-white dark:bg-[#131920] border rounded-md p-4 space-y-2.5 text-xs ${
                      ok ? 'border-emerald-300 dark:border-emerald-900' : 'border-red-300 dark:border-red-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-700 dark:text-slate-300">
                          {q.isQuickCheck ? `س ${idx + 1} · ${q.qqLabel}` : `س ${idx + 1} · ${q.term} (س ${q.qNumber})`}
                        </span>
                        {q.isQuickCheck && (
                          <span className="px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-[10px]">
                            تحقق سريع
                          </span>
                        )}
                      </div>
                      <span dir="ltr" className={ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>
                        إجابتك: {picked ?? '—'} · الصحيح: {q.correctOption}
                      </span>
                    </div>
                    <div dir="ltr" className="text-sm text-slate-900 dark:text-slate-100">
                      <MathText text={q.stem} />
                    </div>
                    {q.explanationAr && (
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2 text-slate-800 dark:text-slate-200 leading-6">
                        <MathText dir="rtl" text={q.explanationAr} />
                      </div>
                    )}
                    {q.solution && (
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2 space-y-1.5">
                        {(q.solution.rootFormula || q.solution.formula) && (
                          <div className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3 py-2 space-y-1.5">
                            {q.solution.rootFormula && (
                              <div>
                                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-0.5">القانون الأصلي</div>
                                <LatexBlock tex={q.solution.rootFormula} displayMode={true} className="text-xs" />
                              </div>
                            )}
                            {q.solution.formula && q.solution.formula !== q.solution.rootFormula && (
                              <div className={q.solution.rootFormula ? 'pt-1.5 border-t border-slate-200 dark:border-slate-800' : ''}>
                                <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 mb-0.5">صيغة الحل</div>
                                <LatexBlock tex={q.solution.formula} displayMode={true} className="text-xs" />
                              </div>
                            )}
                          </div>
                        )}
                        {q.solution.stepsAr.map((st, sIdx) => (
                          <div key={sIdx} className="text-slate-800 dark:text-slate-200 leading-6">
                            <MathText dir="rtl" text={st} />
                          </div>
                        ))}
                        <div className="font-bold text-emerald-800 dark:text-emerald-300">
                          <MathText dir="rtl" text={q.solution.finalAr} />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Timer + submit bar */}
        <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{session.title}</span>
          <div className="flex items-center gap-3">
            <span dir="ltr" className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={submitSession}
              className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              تسليم
            </button>
            <button
              type="button"
              onClick={() => setSession(null)}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
            >
              خروج
            </button>
          </div>
        </div>

        {/* Question number grid */}
        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
          {session.questions.map((q, idx) => {
            const answered = Boolean(session.answers[q.id]);
            const flagged = Boolean(session.flagged[q.id]);
            const active = idx === curIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurIdx(idx)}
                className={`w-8 h-8 rounded text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : flagged
                      ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                      : answered
                        ? 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active exam question */}
        {curQ && (
          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>سؤال {curIdx + 1} / {session.questions.length}</span>
                {curQ.isQuickCheck && (
                  <span className="px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-[10px]">
                    تحقق سريع
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowConstants((v) => !v)}
                  className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
                    showConstants
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  الثوابت
                </button>
                <button
                  type="button"
                  data-exam-flag="true"
                  onClick={() =>
                    setSession((s) =>
                      s ? { ...s, flagged: { ...s.flagged, [curQ.id]: !s.flagged[curQ.id] } } : s
                    )
                  }
                  className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
                    session.flagged[curQ.id]
                      ? 'border-amber-500 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  تعليم
                </button>
              </div>
            </div>

            {showConstants && (
              <div
                dir="ltr"
                className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3 py-2 text-[11px] font-mono text-slate-700 dark:text-slate-300 flex flex-wrap gap-x-4 gap-y-1"
              >
                {(curQ.constants.length > 0 ? curQ.constants : ['g = 9.8 m/s²']).map((c, idx) => (
                  <span key={idx}>{c}</span>
                ))}
              </div>
            )}
            <div dir="ltr" className="text-[15px] sm:text-base text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
              <MathText text={curQ.stem} />
            </div>
            <FigureLightbox paths={curQ.stemFigures} altPrefix={`Exam Q${curIdx + 1}`} />
            <div dir="ltr" className="space-y-2">
              {curQ.options.map((opt) => {
                const selected = session.answers[curQ.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      setSession((s) =>
                        s ? { ...s, answers: { ...s.answers, [curQ.id]: opt.key } } : s
                      )
                    }
                    className={`w-full text-left flex items-start gap-3 px-3.5 py-2.5 rounded border text-sm transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/35 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-900 dark:text-slate-100 hover:border-blue-700'
                    }`}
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
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={curIdx === 0}
                onClick={() => setCurIdx((i) => Math.max(0, i - 1))}
                className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <button
                type="button"
                disabled={curIdx >= session.questions.length - 1}
                onClick={() => setCurIdx((i) => Math.min(session.questions.length - 1, i + 1))}
                className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-0.5">
        <button
          type="button"
          onClick={() => setSubTab('past')}
          className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
            subTab === 'past' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          اختبارات سابقة
        </button>
        <button
          type="button"
          onClick={() => setSubTab('mock')}
          className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
            subTab === 'mock' ? 'bg-blue-700 text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          محاكي
        </button>
      </div>

      {subTab === 'past' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `الكل (${dataset.exams.length})`],
                ['final', `النهائي (${dataset.meta.totalFinalExams})`],
                ['mid2', `النصفي 2 (${dataset.meta.totalMid2Exams})`],
                ['mid1', `النصفي 1 (${dataset.meta.totalMid1Exams})`],
              ] as Array<[ScopeFilter, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                data-past-type={val}
                onClick={() => setPastTypeFilter(val)}
                className={`px-2.5 py-1 rounded text-xs font-bold border transition-colors cursor-pointer ${
                  pastTypeFilter === val
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-700 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800">
            {visiblePastExams.map((ex) => (
              <div key={ex.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{ex.titleAr}</span>
                    {ex.isRecent && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                        حديث
                      </span>
                    )}
                    {ex.isOfficialKey === false && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        حل مراجع
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    {ex.missingQuestions && ex.missingQuestions.length > 0 ? (
                      <>
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          {ex.questionCount} / {ex.expectedCount ?? ex.questionCount + ex.missingQuestions.length} سؤال
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          · ناقص: س {ex.missingQuestions.map((m) => m.qNumber).join('، ')} (
                          {Array.from(new Set(ex.missingQuestions.map((m) => m.reasonAr))).join(' / ')})
                        </span>
                      </>
                    ) : (
                      <span>{ex.questionCount} سؤال</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startPastExam(ex.id)}
                  className="px-3.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                >
                  ابدأ
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {lessonsDataset && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-mock-include-qq="true"
                onClick={() => setIncludeQuickChecks((v) => !v)}
                className={`px-3 py-1.5 rounded border text-xs font-bold cursor-pointer ${
                  includeQuickChecks
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-600 dark:text-slate-400'
                }`}
              >
                تضمين التحقق السريع {includeQuickChecks ? '✓' : ''}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {dataset.scopes.map((sc) => (
              <div
                key={sc.id}
                className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-base font-extrabold text-slate-900 dark:text-slate-100">{sc.titleAr}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {sc.mockCount} سؤال · {sc.durationMin} د
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startMockExam(sc.id)}
                  className="w-full py-2 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                >
                  ابدأ
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {examHistory.length > 0 && (
        <section
          data-exam-history="true"
          className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-900 dark:text-slate-100">
            سجل المحاولات ({examHistory.length})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {examHistory.slice(0, 8).map((h) => (
              <div key={h.id} className="px-4 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200">{h.title}</span>
                <div dir="ltr" className="font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  {h.correct}/{h.total} ({Math.round((h.correct / Math.max(1, h.total)) * 100)}%)
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
