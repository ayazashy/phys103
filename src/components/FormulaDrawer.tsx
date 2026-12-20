import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LatexBlock, MathText } from './MathText';
import type { PhysDataset } from '../types';

interface FormulaDrawerProps {
  open: boolean;
  dataset: PhysDataset;
  defaultChapterId?: string;
  onClose: () => void;
}

export const FormulaDrawer: React.FC<FormulaDrawerProps> = ({
  open,
  dataset,
  defaultChapterId,
  onClose,
}) => {
  const fallbackId = dataset.chapters[0]?.id ?? 'ch1';
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    defaultChapterId && defaultChapterId !== 'all' ? defaultChapterId : fallbackId
  );

  useEffect(() => {
    if (open) {
      setSelectedChapterId(
        defaultChapterId && defaultChapterId !== 'all' ? defaultChapterId : fallbackId
      );
    }
  }, [open, defaultChapterId, fallbackId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const chapter =
    dataset.chapters.find((c) => c.id === selectedChapterId) ?? dataset.chapters[0];
  const constants = dataset.constants ?? [];
  const glossary = chapter?.glossary ?? [];
  const formulas = chapter?.formulas ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="القوانين"
      data-formula-drawer="true"
    >
      {/* Flat backdrop */}
      <button
        type="button"
        aria-label="إغلاق"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 cursor-pointer"
      />

      {/* Slide-over panel (anchored to left in RTL = end edge) */}
      <aside className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#131920] border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              القوانين
            </h2>
            <select
              aria-label="اختر الفصل"
              value={chapter?.id ?? ''}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] text-xs font-bold text-slate-800 dark:text-slate-200 max-w-[200px]"
            >
              {dataset.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.titleAr}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القوانين"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          {/* Global Constants & Conversions */}
          {constants.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1">
                الثوابت والتحويلات
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                {constants.map((c, idx) => (
                  <div
                    key={idx}
                    className="px-2.5 py-2 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {c.nameAr}
                      </div>
                      <div dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400">
                        {c.nameEn}
                      </div>
                    </div>
                    <div dir="ltr" className="shrink-0 text-right font-bold text-blue-700 dark:text-blue-400">
                      <LatexBlock tex={c.valueTex} displayMode={false} className="text-[11px]" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chapter Variables & Units */}
          {glossary.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1">
                المتغيرات والوحدات · {chapter?.code}
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                {glossary.map((g, idx) => (
                  <div
                    key={idx}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {g.nameAr}
                      </div>
                      <div dir="ltr" className="text-[10px] text-slate-500 dark:text-slate-400">
                        {g.nameEn}
                      </div>
                    </div>
                    <div dir="ltr" className="shrink-0 text-right">
                      <div className="font-bold text-blue-700 dark:text-blue-400">
                        <MathText text={`$${g.symbol}$`} />
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        <MathText
                          text={g.unit.includes('\\') || g.unit.includes('^') ? `$${g.unit}$` : g.unit}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Chapter Formulas */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1">
              القوانين · {chapter?.titleAr}
            </h3>
            {formulas.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400 py-2">لا توجد قوانين</p>
            ) : (
              <div className="space-y-2">
                {formulas.map((f, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2.5 rounded border border-slate-200 dark:border-slate-800 bg-[#FAFAF9] dark:bg-[#0B0F14] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="font-extrabold text-slate-900 dark:text-slate-100">
                        {f.labelAr ?? f.label}
                      </span>
                      {f.labelEn && (
                        <span dir="ltr" className="font-medium text-slate-500 dark:text-slate-400">
                          {f.labelEn}
                        </span>
                      )}
                    </div>
                    <div className="bg-white dark:bg-[#131920] border border-slate-200 dark:border-slate-800 rounded px-2.5 py-2">
                      <LatexBlock tex={f.tex} displayMode={true} className="text-sm text-slate-900 dark:text-slate-100" />
                    </div>
                    {f.whenAr && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-5">
                        <MathText dir="rtl" text={f.whenAr} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
