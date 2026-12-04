import React, { useMemo, useState } from 'react';
import {
  X,
  History,
  Terminal,
  AppWindow,
  ShieldCheck,
  GraduationCap,
  Trash2,
  Clock,
  FileCode2,
} from 'lucide-react';
import { LanguageIcon } from './LanguageIcon';

export interface ActivityLogEntry {
  id: string;
  category: 'script' | 'app' | 'security' | 'learning';
  titleAr: string;
  detailsAr: string;
  scriptName?: string;
  languageId?: string;
  timestamp: string;
}

interface ActivityLogModalProps {
  isOpen: boolean;
  logs: ActivityLogEntry[];
  onClose: () => void;
  onClearLogs: () => Promise<void>;
}

export const ActivityLogModal: React.FC<ActivityLogModalProps> = ({
  isOpen,
  logs,
  onClose,
  onClearLogs,
}) => {
  const [filter, setFilter] = useState<'all' | 'script' | 'app' | 'other'>('all');
  const [isClearing, setIsClearing] = useState(false);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    if (filter === 'script') return logs.filter((l) => l.category === 'script');
    if (filter === 'app') return logs.filter((l) => l.category === 'app');
    return logs.filter((l) => l.category === 'security' || l.category === 'learning');
  }, [logs, filter]);

  if (!isOpen) return null;

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('ar-EG', {
        dateStyle: 'short',
        timeStyle: 'medium',
      });
    } catch {
      return iso;
    }
  };

  const renderCategoryBadge = (cat: ActivityLogEntry['category']) => {
    switch (cat) {
      case 'script':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-500 dark:text-emerald-300">
            <Terminal className="h-3 w-3" />
            <span>سكربت</span>
          </span>
        );
      case 'learning':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-purple-500/15 border border-purple-400/30 px-2 py-0.5 text-[10px] font-bold text-purple-500 dark:text-purple-300">
            <GraduationCap className="h-3 w-3" />
            <span>تعليم</span>
          </span>
        );
      case 'security':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-500 dark:text-amber-300">
            <ShieldCheck className="h-3 w-3" />
            <span>أمان</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 text-[10px] font-bold text-sky-500 dark:text-sky-300">
            <AppWindow className="h-3 w-3" />
            <span>التطبيق</span>
          </span>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="سجل استخدام التطبيق والسكربتات"
    >
      <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-purple-400/35 bg-white/95 dark:bg-[#0D061C]/95 text-slate-900 dark:text-slate-100 shadow-2xl">
        {/* Main Title Header */}
        <div className="flex items-center justify-between border-b border-purple-200/80 dark:border-purple-400/20 bg-gradient-to-l from-purple-500/15 via-sky-500/10 to-teal-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-purple-600 text-white shadow-lg">
              <History className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                ProCode Vex — سجل استخدام التطبيق والسكربتات
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تتبع شامل لجميع عمليات التشغيل والحفظ والملفات والتعليم البرمجي ({logs.length} سجل)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق السجل"
            className="btn-glossy btn-glossy-surface rounded-xl p-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Clear Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 dark:border-purple-400/15 px-6 py-3 bg-slate-50/60 dark:bg-black/20">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `الكل (${logs.length})` },
              {
                id: 'script',
                label: `السكربتات (${logs.filter((l) => l.category === 'script').length})`,
              },
              {
                id: 'app',
                label: `التطبيق (${logs.filter((l) => l.category === 'app').length})`,
              },
              {
                id: 'other',
                label: `التعليم والأمان (${logs.filter((l) => l.category === 'learning' || l.category === 'security').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  filter === tab.id
                    ? 'btn-glossy btn-glossy-purple'
                    : 'bg-white/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:bg-purple-500/15'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isClearing || logs.length === 0}
            onClick={async () => {
              setIsClearing(true);
              try {
                await onClearLogs();
              } finally {
                setIsClearing(false);
              }
            }}
            className="btn-glossy btn-glossy-surface flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-500 dark:text-rose-400 disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>مسح السجل</span>
          </button>
        </div>

        {/* Logs List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {filteredLogs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-purple-400/20 py-14 text-center space-y-2">
              <History className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                لا توجد سجلات نشاط حالياً
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ستظهر هنا كافة عمليات إنشاء السكربتات، تشغيلها، حفظ المشاريع، وخطط التعليم.
              </p>
            </div>
          ) : (
            filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-purple-400/20 bg-white/75 dark:bg-[#140A29]/75 p-3.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {entry.languageId ? (
                    <LanguageIcon languageId={entry.languageId} size="md" />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400 shrink-0">
                      <FileCode2 className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {entry.titleAr}
                      </span>
                      {renderCategoryBadge(entry.category)}
                      {entry.scriptName && (
                        <span
                          dir="ltr"
                          className="rounded-md bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] text-teal-300"
                        >
                          {entry.scriptName}
                        </span>
                      )}
                    </div>
                    {entry.detailsAr && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {entry.detailsAr}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                  <Clock className="h-3 w-3" />
                  <span>{formatTime(entry.timestamp)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
