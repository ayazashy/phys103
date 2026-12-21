import React, { useEffect, useRef, useState } from 'react';
import { Mail, Share2 } from 'lucide-react';
import { trackEvent } from '../utils/analytics';

const CONTACT_MAILTO =
  'mailto:ayazashy@gmail.com?subject=' +
  encodeURIComponent('ملاحظات حول منصة PHYS 103 — الفيزياء العامة (1)');

interface FooterProps {
  onStartPractice: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onStartPractice }) => {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const markCopied = () => {
    setCopied(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, 2500);
  };

  const handleShare = async () => {
    const url = window.location.origin + window.location.pathname;
    const shareData = {
      title: 'الفيزياء العامة (1) | PHYS 103',
      text: 'منصة دراسة وتدريب تفاعلية شاملة لمقرر الفيزياء العامة 1 (PHYS 103) مع حلول تفصيلية لجميع أسئلة الاختبارات السابقة.',
      url,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        trackEvent('platform_shared', { method: 'web_share', course: 'phys103' });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        markCopied();
        trackEvent('platform_shared', { method: 'clipboard', course: 'phys103' });
      } catch {
        // Ignore clipboard permission errors silently
      }
    }
  };

  return (
    <footer
      data-site-footer="true"
      className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] py-4 text-xs text-slate-600 dark:text-slate-300 mt-auto"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-3 sm:flex-row sm:flex-wrap sm:px-5">
        {/* Brand */}
        <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-blue-700 dark:bg-blue-400"
            aria-hidden="true"
          />
          <span>
            الفيزياء العامة (1) |{' '}
            <span dir="ltr" className="font-mono">
              PHYS 103
            </span>
          </span>
        </div>

        {/* Credit + Domain + Share + Contact */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            تطوير وتشغيل: يزن آشي
          </span>

          <a
            href="https://yazan01.sa"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="rounded border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 font-mono font-bold text-blue-800 dark:text-blue-300 hover:border-blue-700"
          >
            yazan01.sa
          </a>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] px-2.5 py-1 font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-700 cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
            <span>{copied ? 'تم نسخ الرابط' : 'مشاركة المنصة'}</span>
          </button>

          <a
            href={CONTACT_MAILTO}
            title="ayazashy@gmail.com"
            aria-label="للتواصل والملاحظات عبر البريد ayazashy@gmail.com"
            onClick={() => trackEvent('footer_contact_clicked', { course: 'phys103' })}
            className="inline-flex items-center gap-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAF9] dark:bg-[#0B0F14] px-2.5 py-1 font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-700"
          >
            <Mail className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
            <span>للتواصل والملاحظات</span>
          </a>
        </div>

        {/* Quick link & Copyright */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onStartPractice}
            className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            التدريب والاختبار
          </button>
          <span dir="ltr" className="font-mono text-slate-500 dark:text-slate-400">
            © 2026
          </span>
        </div>
      </div>
    </footer>
  );
};
