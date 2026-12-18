import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LatexBlock, MathText } from '../components/MathText';
import type { PhysDataset } from '../types';

interface FormulasViewProps {
  dataset: PhysDataset;
  onOpenChapter?: (chapterId: string) => void;
}

const KIND_AR: Record<string, string> = {
  vector: 'متجهة',
  scalar: 'قياسية',
  constant: 'ثابت',
};

export const FormulasView: React.FC<FormulasViewProps> = ({ dataset, onOpenChapter }) => {
  const [query, setQuery] = useState('');
  const [chapterId, setChapterId] = useState('all');
  const [showConstants, setShowConstants] = useState(true);

  const constants = dataset.constants ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dataset.chapters
      .filter((ch) => chapterId === 'all' || ch.id === chapterId)
      .map((ch) => {
        const chMatch =
          !q ||
          ch.titleAr.toLowerCase().includes(q) ||
          ch.titleEn.toLowerCase().includes(q) ||
          ch.code.toLowerCase().includes(q);
        const matchingGlossary = (ch.glossary ?? []).filter(
          (g) =>
            chMatch ||
            g.nameAr.toLowerCase().includes(q) ||
            g.nameEn.toLowerCase().includes(q) ||
            g.symbol.toLowerCase().includes(q) ||
            g.unit.toLowerCase().includes(q)
        );
        const matchingFormulas = ch.formulas.filter((f) => {
          if (chMatch) return true;
          const hay = [
            f.label,
            f.labelAr ?? '',
            f.labelEn ?? '',
            f.whenAr ?? '',
            f.whenEn ?? '',
            f.tex,
            ...(f.variables ?? []).flatMap((v) => [v.symbol, v.nameAr, v.nameEn, v.unit]),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        });
        return {
          ...ch,
          glossary: matchingGlossary,
          formulas: matchingFormulas,
        };
      })
      .filter((ch) => ch.formulas.length > 0 || (ch.glossary?.length ?? 0) > 0);
  }, [dataset.chapters, chapterId, query]);

  return (
    <div className="space-y-4">
      {/* Constants & Unit Conversions Strip */}
      {constants.length > 0 && (
        <section
          data-constants-strip="true"
          className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setShowConstants((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
          >
            <span>الثوابت والتحويلات الأساسية (Constants & Conversions)</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showConstants ? 'rotate-180' : ''}`} />
          </button>
          {showConstants && (
            <div className="px-4 pb-3 pt-1 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {constants.map((c, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{c.nameAr}</span>
                    <span dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400">
                      {c.nameEn}
                    </span>
                  </div>
                  <LatexBlock tex={c.valueTex} displayMode={false} className="text-xs font-bold text-blue-800 dark:text-blue-300" />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Search + Chapter Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
        <input
          type="search"
          aria-label="بحث القوانين والمتغيرات"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="بحث عربي / English / وحدة..."
          className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-medium text-slate-900 dark:text-slate-100 w-52 sm:w-64"
        />

        <div className="flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setChapterId('all')}
            className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer whitespace-nowrap ${
              chapterId === 'all'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            الكل
          </button>
          {dataset.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              dir="ltr"
              onClick={() => setChapterId(ch.id)}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer whitespace-nowrap ${
                chapterId === ch.id
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {ch.code}
            </button>
          ))}
        </div>
      </div>

      {/* Chapters: Variables/Units + Formulas */}
      <div className="space-y-4">
        {filtered.map((ch) => (
          <section
            key={ch.id}
            data-formula-chapter={ch.id}
            className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-[#FAFAF9] dark:bg-[#0B0F14]">
              <div className="flex flex-wrap items-center gap-2">
                <span dir="ltr" className="text-xs font-bold text-blue-700 dark:text-blue-400">
                  {ch.code}
                </span>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{ch.titleAr}</h2>
                <span dir="ltr" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  · {ch.titleEn}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {ch.sections && (
                  <span dir="ltr" className="px-1.5 py-0.5 rounded bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Sec. {ch.sections}
                  </span>
                )}
                {onOpenChapter && (
                  <button
                    type="button"
                    onClick={() => onOpenChapter(ch.id)}
                    className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
                  >
                    تدرب
                  </button>
                )}
              </div>
            </div>

            {/* New Variables & Units Glossary */}
            {ch.glossary && ch.glossary.length > 0 && (
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2" data-chapter-glossary={ch.id}>
                <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                  المتغيرات والوحدات الجديدة (Variables & SI Units)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ch.glossary.map((g, gidx) => (
                    <div
                      key={gidx}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{g.nameAr}</div>
                        <div dir="ltr" className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {g.nameEn}
                        </div>
                      </div>
                      <div dir="ltr" className="text-right shrink-0 space-y-0.5">
                        <div className="font-bold text-blue-700 dark:text-blue-400">
                          <MathText text={`$${g.symbol}$`} />
                        </div>
                        <div className="flex items-center justify-end gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                          <MathText text={g.unit.includes('\\') || g.unit.includes('^') ? `$${g.unit}$` : g.unit} />
                          {g.kind && (
                            <span className="px-1 rounded bg-slate-200/70 dark:bg-slate-800 text-[9px] font-bold">
                              {KIND_AR[g.kind] ?? g.kind}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Formulas with Bilingual Usage & Variables Legend */}
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {ch.formulas.map((f, idx) => (
                <div key={idx} className="px-4 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                      {f.labelAr || f.label}
                    </span>
                    <span dir="ltr" className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {f.labelEn || f.label}
                    </span>
                  </div>

                  <LatexBlock tex={f.tex} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />

                  {(f.whenAr || f.whenEn) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] leading-5">
                      {f.whenAr && (
                        <div className="text-slate-700 dark:text-slate-300">
                          <MathText dir="rtl" text={f.whenAr} />
                        </div>
                      )}
                      {f.whenEn && (
                        <div dir="ltr" className="text-slate-500 dark:text-slate-400">
                          {f.whenEn}
                        </div>
                      )}
                    </div>
                  )}

                  {f.variables && f.variables.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {f.variables.map((v, vidx) => (
                        <span
                          key={vidx}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#FAFAF9] dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 text-[11px]"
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
          </section>
        ))}
      </div>
    </div>
  );
};
