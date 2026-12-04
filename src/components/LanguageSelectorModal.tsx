import React, { useMemo, useState } from 'react';
import { Search, X, Check, Download, Gamepad2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  LANGUAGES,
  type LanguageCategory,
  type LanguageSpec,
} from '../data/languages';
import { LanguageIcon } from './LanguageIcon';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  activeLanguageId: string;
  installedLangIds: Set<string>;
  onClose: () => void;
  onSelect: (lang: LanguageSpec) => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  activeLanguageId,
  installedLangIds,
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<LanguageCategory>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LANGUAGES.filter((lang) => {
      const matchesCat = category === 'all' || lang.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.nameAr.toLowerCase().includes(q) ||
        lang.ext.toLowerCase().includes(q) ||
        lang.id.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="دليل لغات البرمجة السبعين"
    >
      <div className="flex max-h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200/80 dark:border-purple-400/25 bg-white/95 dark:bg-[#100921]/95 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-purple-400/15 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              مكتبة اللغات البرمجية (70 لغة مدعومة)
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Download className="h-3.5 w-3.5 text-teal-500 shrink-0" />
              <span>
                عند اختيار أي لغة يتم تنزيل متطلباتها ومحرك تشغيل الألعاب تلقائياً، ويبقى المحرر فارغاً لكتابتك
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="btn-glossy btn-glossy-surface flex h-10 w-10 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-purple-400/15 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالاسم العربي أو الإنجليزي أو الامتداد (مثل: Python, Rust, .cpp)..."
                className="w-full rounded-xl border border-slate-200 dark:border-purple-400/20 bg-slate-50 dark:bg-[#070410] py-2.5 pr-10 pl-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none"
                autoFocus
              />
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-teal-600 dark:text-teal-300">
              <Gamepad2 className="h-4 w-4 shrink-0" />
              <span>يشمل تجهيز متطلبات السكربتات والألعاب</span>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CATEGORY_LABELS) as LanguageCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`btn-glossy whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                  category === cat
                    ? 'btn-glossy-emerald'
                    : 'btn-glossy-surface'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Grid of Languages */}
        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              لا توجد لغة مطابقة لبحثك. جرّب كتابة اسم لغة أخرى.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((lang) => {
                const isActive = lang.id === activeLanguageId;
                const isInstalled = installedLangIds.has(lang.id);
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      onSelect(lang);
                      onClose();
                    }}
                    className={`btn-glossy flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-right ${
                      isActive
                        ? 'border border-purple-400/70 bg-gradient-to-l from-purple-500/25 via-purple-500/15 to-teal-500/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_14px_-4px_rgba(168,85,247,0.4)]'
                        : 'btn-glossy-surface'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <LanguageIcon languageId={lang.id} size="lg" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {lang.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {lang.nameAr}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span dir="ltr" className="font-mono">
                            .{lang.ext}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{lang.runtimeLabel}</span>
                          {isInstalled && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                جاهز
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    {isActive ? (
                      <Check className="h-4 w-4 shrink-0 text-teal-500 dark:text-teal-400" />
                    ) : isInstalled ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500/70" />
                    ) : (
                      <Download className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
