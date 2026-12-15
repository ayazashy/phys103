import React, { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';

interface FigureLightboxProps {
  paths: string[];
  altPrefix?: string;
}

export function resolvePublicUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${relPath.replace(/^\/+/, '')}`;
}

export const FigureLightbox: React.FC<FigureLightboxProps> = ({ paths, altPrefix = 'Figure' }) => {
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!zoomSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomSrc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomSrc]);

  if (!paths || paths.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-3 my-3" dir="ltr">
        {paths.map((rel, idx) => {
          const fullUrl = resolvePublicUrl(rel);
          return (
            <button
              key={rel + idx}
              type="button"
              onClick={() => setZoomSrc(fullUrl)}
              className="group relative bg-white border border-slate-300 dark:border-slate-700 rounded p-2 hover:border-blue-700 transition-colors cursor-zoom-in"
              aria-label={`${altPrefix} ${idx + 1}`}
            >
              <img
                src={fullUrl}
                alt={`${altPrefix} ${idx + 1}`}
                loading="lazy"
                className="max-h-56 max-w-full object-contain block"
              />
              <span className="absolute bottom-1.5 right-1.5 inline-flex items-center justify-center w-6 h-6 rounded bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>

      {zoomSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setZoomSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setZoomSrc(null)}
            className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white text-slate-900 text-xs font-bold border border-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
          <div
            className="bg-white rounded p-3 max-w-4xl max-h-[90vh] overflow-auto border border-slate-300"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={zoomSrc} alt={altPrefix} className="max-w-full max-h-[82vh] object-contain mx-auto block" />
          </div>
        </div>
      )}
    </>
  );
};
