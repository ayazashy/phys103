import React, { useMemo, useState } from 'react';
import { LatexBlock } from '../components/MathText';
import type { PhysDataset } from '../types';

interface FormulasViewProps {
  dataset: PhysDataset;
}

export const FormulasView: React.FC<FormulasViewProps> = ({ dataset }) => {
  const [query, setQuery] = useState('');
  const [chapterId, setChapterId] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dataset.chapters
      .filter((ch) => chapterId === 'all' || ch.id === chapterId)
      .map((ch) => {
        const chMatch =
          !q ||
          ch.titleAr.includes(q) ||
          ch.titleEn.toLowerCase().includes(q) ||
          ch.code.toLowerCase().includes(q);
        return {
          ...ch,
          formulas: chMatch
            ? ch.formulas
            : ch.formulas.filter((f) => f.label.toLowerCase().includes(q) || f.tex.toLowerCase().includes(q)),
        };
      })
      .filter((ch) => ch.formulas.length > 0);
  }, [dataset.chapters, chapterId, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="بحث..."
          className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-medium text-slate-900 dark:text-slate-100 w-48 sm:w-64"
        />

        <div className="flex items-center gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setChapterId('all')}
            className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer whitespace-nowrap ${
              chapterId === 'all'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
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
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {ch.code}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((ch) => (
          <section
            key={ch.id}
            className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span dir="ltr" className="text-xs font-bold text-blue-700 dark:text-blue-400">
                  {ch.code}
                </span>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{ch.titleAr}</h2>
              </div>
              {ch.sections && (
                <span dir="ltr" className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Sec. {ch.sections}
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {ch.formulas.map((f, idx) => (
                <div key={idx} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span dir="ltr" className="text-xs font-bold text-slate-600 dark:text-slate-400 shrink-0">
                    {f.label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <LatexBlock tex={f.tex} displayMode={true} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
