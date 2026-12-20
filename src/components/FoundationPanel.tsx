import React, { useState } from 'react';
import { BookOpen, Check, ChevronUp } from 'lucide-react';
import { LatexBlock, MathText } from './MathText';
import type { ChapterInfo, SkillInfo, SkillStudyStatus } from '../types';

interface FoundationPanelProps {
  skill?: SkillInfo;
  chapter?: ChapterInfo;
  chapterSkills?: SkillInfo[];
  isRead: boolean;
  skillStatus?: SkillStudyStatus;
  skillNote?: string;
  foundationReadMap?: Record<string, boolean>;
  onMarkReadAndStart: (key: string) => void;
  onSetSkillStatus?: (skillId: string, status: SkillStudyStatus) => void;
  onSetSkillNote?: (skillId: string, note: string) => void;
  onSelectSkill?: (skillId: string) => void;
  onOpenLesson?: (chapterId: string, skillId?: string | null) => void;
  onClose: () => void;
}

const STATUS_OPTS: Array<{ id: SkillStudyStatus; label: string }> = [
  { id: 'not_started', label: 'لم يبدأ' },
  { id: 'in_progress', label: 'قيد الدراسة' },
  { id: 'mastered', label: 'متقن' },
];

export const FoundationPanel: React.FC<FoundationPanelProps> = ({
  skill,
  chapter,
  chapterSkills = [],
  isRead,
  skillStatus = 'not_started',
  skillNote = '',
  foundationReadMap = {},
  onMarkReadAndStart,
  onSetSkillStatus,
  onSetSkillNote,
  onSelectSkill,
  onOpenLesson,
  onClose,
}) => {
  const [tab, setTab] = useState<'concept' | 'example' | 'notes'>('concept');

  if (skill && skill.foundation) {
    const f = skill.foundation;
    const formulaCards = f.formulaCards ?? [];
    const terms = f.terms ?? [];

    return (
      <section
        id="foundation-panel"
        data-foundation-panel={skill.id}
        className="bg-white dark:bg-[#131920] border border-blue-200 dark:border-blue-900/70 rounded-md overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-2.5 bg-blue-50/60 dark:bg-blue-950/25 border-b border-blue-200/70 dark:border-blue-900/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-700 text-white text-[11px] font-bold">
              <BookOpen className="w-3 h-3" />
              <span>التأسيس</span>
            </span>
            <span dir="ltr" className="font-mono text-xs font-extrabold text-blue-800 dark:text-blue-300">
              {skill.id}
            </span>
            <span dir="ltr" className="px-1.5 py-0.5 rounded bg-white dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-600 dark:text-slate-400">
              Sec. {skill.section}
            </span>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {skill.titleAr}
            </h3>
            {isRead && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 text-[10px] font-bold">
                <Check className="w-3 h-3" />
                <span>تم</span>
              </span>
            )}
            {skill.finalProbabilityPct !== undefined && (
              <span
                data-skill-final-prob="true"
                className={`inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold tabular-nums ${
                  skill.finalProbabilityPct >= 50
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-300'
                    : skill.finalProbabilityPct >= 25
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F14] text-slate-600 dark:text-slate-300'
                }`}
              >
                <span>
                  احتمال النهائي {skill.finalProbabilityPct}% ({skill.distinctFinals}/{skill.chapterFinals})
                </span>
                {skill.allExamsRatePct !== undefined && (
                  <span className="opacity-80">
                    · {skill.allCount} سؤال ({skill.allExamsRatePct}%)
                  </span>
                )}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إخفاء التأسيس"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>إخفاء</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 px-3 pt-2 border-b border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14]">
          {(
            [
              ['concept', 'الشرح والخطوات'],
              ['example', 'مثال محلول'],
              ['notes', 'الحالة والملاحظات'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-foundation-tab={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                tab === id
                  ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400 bg-white dark:bg-[#131920]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 text-xs sm:text-[13px]">
          {tab === 'concept' && (
            <>
              <div className="space-y-1">
                <div className="text-slate-800 dark:text-slate-200 leading-7">
                  <MathText dir="rtl" text={f.conceptAr} />
                </div>
                {f.conceptEn && (
                  <p dir="ltr" className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                    {f.conceptEn}
                  </p>
                )}
              </div>

              {/* Bilingual Variables & Exam Terms */}
              {terms.length > 0 && (
                <div className="space-y-1.5" data-skill-terms="true">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    المصطلحات والمتغيرات (AR / EN)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {terms.map((t, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{t.ar}</div>
                          <div dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {t.en}
                          </div>
                        </div>
                        <div dir="ltr" className="text-right shrink-0 space-y-0.5">
                          {t.symbol && (
                            <div className="font-bold text-blue-700 dark:text-blue-400">
                              <MathText text={`$${t.symbol}$`} />
                            </div>
                          )}
                          {t.unit && t.unit !== '—' && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              <MathText text={t.unit.includes('\\') || t.unit.includes('^') ? `$${t.unit}$` : t.unit} />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Rich Formulas + Variable/Unit Legends */}
              {formulaCards.length > 0 ? (
                <div className="space-y-2" data-skill-formula-cards="true">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    القوانين الأساسية والمتغيرات
                  </div>
                  {formulaCards.map((fc, i) => (
                    <div
                      key={i}
                      className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3 py-2.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold text-slate-800 dark:text-slate-200">{fc.labelAr}</span>
                        <span dir="ltr" className="font-semibold text-slate-500 dark:text-slate-400">
                          {fc.labelEn}
                        </span>
                      </div>
                      <LatexBlock tex={fc.tex} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />
                      {fc.variables.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
                          {fc.variables.map((v, vidx) => (
                            <span
                              key={vidx}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-700 text-[11px]"
                            >
                              <span dir="ltr" className="font-bold text-blue-700 dark:text-blue-400">
                                <MathText text={`$${v.symbol}$`} />
                              </span>
                              <span className="text-slate-800 dark:text-slate-200 font-semibold">{v.nameAr}</span>
                              <span dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400">
                                ({v.nameEn} · <MathText text={v.unit.includes('\\') || v.unit.includes('^') ? `$${v.unit}$` : v.unit} />)
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                skill.formulas.length > 0 && (
                  <div className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3 py-2.5 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">القوانين الأساسية</div>
                    {skill.formulas.map((tex, i) => (
                      <LatexBlock key={i} tex={tex} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />
                    ))}
                  </div>
                )
              )}

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">خطوات الحل</div>
                <ol className="space-y-1.5 pr-1">
                  {f.stepsAr.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-slate-800 dark:text-slate-200 leading-6">
                      <span className="shrink-0 w-5 h-5 mt-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-400 flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MathText dir="rtl" text={st} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/70 rounded px-3 py-2 text-amber-950 dark:text-amber-200 leading-6">
                <span className="font-extrabold ml-1">تنبيه:</span>
                <MathText dir="rtl" text={f.pitfallAr} />
              </div>
            </>
          )}

          {tab === 'example' && (
            <div className="space-y-3">
              <div className="bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 rounded px-3.5 py-2.5 leading-7 text-slate-900 dark:text-slate-100 font-semibold">
                <span className="text-[11px] font-extrabold text-blue-700 dark:text-blue-400 ml-1.5">المثال:</span>
                <MathText dir="rtl" text={f.example.problemAr} />
              </div>

              <div className="space-y-2">
                {f.example.stepsAr.map((st, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 px-3 py-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] leading-6 text-slate-800 dark:text-slate-200"
                  >
                    <span className="shrink-0 w-5 h-5 mt-0.5 rounded bg-blue-50 dark:bg-blue-950/50 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-400 flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <MathText dir="rtl" text={st} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-3.5 py-2 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 font-bold flex items-center gap-2">
                <span>الناتج:</span>
                <MathText dir="rtl" text={f.example.answerAr} />
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-3">
              {onSetSkillStatus && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">حالة المهارة</div>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_OPTS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-skill-status-btn={opt.id}
                        onClick={() => onSetSkillStatus(skill.id, opt.id)}
                        className={`px-3 py-1.5 rounded border text-xs font-bold cursor-pointer ${
                          skillStatus === opt.id
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onSetSkillNote && (
                <div className="space-y-1.5">
                  <label htmlFor="skill-note-area" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    ملاحظاتك الخاصة
                  </label>
                  <textarea
                    id="skill-note-area"
                    rows={3}
                    value={skillNote}
                    onChange={(e) => onSetSkillNote(skill.id, e.target.value)}
                    placeholder="سجّل فكرة أو خطأ تريد تذكره في هذه المهارة..."
                    className="w-full px-3 py-2 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-700"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer CTA */}
          <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {tab === 'concept' && (
                <button
                  type="button"
                  onClick={() => setTab('example')}
                  className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-blue-700 cursor-pointer"
                >
                  عرض المثال
                </button>
              )}
              {onOpenLesson && (
                <button
                  type="button"
                  data-open-interactive-lesson="true"
                  onClick={() => onOpenLesson(skill.chapterId, skill.id)}
                  className="px-3 py-1.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-xs font-bold hover:border-blue-700 cursor-pointer"
                >
                  افتح الدرس التفاعلي
                </button>
              )}
            </div>
            <button
              type="button"
              data-complete-foundation="true"
              onClick={() => onMarkReadAndStart(skill.id)}
              className="px-3.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              {isRead ? 'ابدأ الحل' : 'فهمت التأسيس ← ابدأ الحل'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (chapter && chapter.foundation) {
    const cf = chapter.foundation;
    const glossary = chapter.glossary ?? [];
    return (
      <section
        id="foundation-panel"
        data-foundation-panel={chapter.id}
        className="bg-white dark:bg-[#131920] border border-blue-200 dark:border-blue-900/70 rounded-md overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-blue-50/60 dark:bg-blue-950/25 border-b border-blue-200/70 dark:border-blue-900/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-700 text-white text-[11px] font-bold">
              <BookOpen className="w-3 h-3" />
              <span>تأسيس الفصل</span>
            </span>
            <span dir="ltr" className="font-mono text-xs font-extrabold text-blue-800 dark:text-blue-300">
              {chapter.code}
            </span>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {chapter.titleAr}
            </h3>
            <span dir="ltr" className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
              ({chapter.titleEn})
            </span>
            <span dir="ltr" className="px-1.5 py-0.5 rounded bg-white dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              {chapter.sections}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>إخفاء</span>
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs sm:text-[13px]">
          <div className="text-slate-800 dark:text-slate-200 leading-7">
            <MathText dir="rtl" text={cf.summaryAr} />
          </div>

          {glossary.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                المتغيرات والوحدات الجديدة (AR / EN)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {glossary.map((g, i) => (
                  <div
                    key={i}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{g.nameAr}</div>
                      <div dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {g.nameEn}
                      </div>
                    </div>
                    <div dir="ltr" className="text-right shrink-0">
                      <div className="font-bold text-blue-700 dark:text-blue-400">
                        <MathText text={`$${g.symbol}$`} />
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        <MathText text={g.unit.includes('\\') || g.unit.includes('^') ? `$${g.unit}$` : g.unit} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <ul className="space-y-1.5 pr-1">
            {cf.keyPointsAr.map((kp, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-800 dark:text-slate-200 leading-6">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-700 dark:bg-blue-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <MathText dir="rtl" text={kp} />
                </div>
              </li>
            ))}
          </ul>

          <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/70 rounded px-3 py-2 text-amber-950 dark:text-amber-200 leading-6">
            <span className="font-extrabold ml-1">تركيز الاختبار:</span>
            <MathText dir="rtl" text={cf.examFocusAr} />
          </div>

          {chapterSkills.length > 0 && onSelectSkill && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">مهارات الفصل (اضغط لتأسيس المهارة)</div>
              <div className="flex flex-wrap gap-1.5">
                {chapterSkills.map((sk) => {
                  const read = Boolean(foundationReadMap[sk.id]);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => onSelectSkill(sk.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${
                        read
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-slate-800 dark:text-slate-200 hover:border-blue-700'
                      }`}
                    >
                      <span dir="ltr" className="font-mono text-blue-700 dark:text-blue-400">
                        {sk.id}
                      </span>
                      <span>{sk.titleAr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              {onOpenLesson && (
                <button
                  type="button"
                  data-open-interactive-lesson="true"
                  onClick={() => onOpenLesson(chapter.id, null)}
                  className="px-3 py-1.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-xs font-bold hover:border-blue-700 cursor-pointer"
                >
                  افتح الدرس التفاعلي
                </button>
              )}
            </div>
            <button
              type="button"
              data-complete-foundation="true"
              onClick={() => onMarkReadAndStart(chapter.id)}
              className="px-3.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              {isRead ? 'ابدأ الحل' : 'فهمت التأسيس ← ابدأ الحل'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return null;
};
