import React, { useEffect, useState } from 'react';
import { StickyNote, Save, X, Check } from 'lucide-react';

interface ProjectNotesModalProps {
  isOpen: boolean;
  notes: string;
  onClose: () => void;
  onSaveNotes: (nextNotes: string) => Promise<void>;
}

export const ProjectNotesModal: React.FC<ProjectNotesModalProps> = ({
  isOpen,
  notes,
  onClose,
  onSaveNotes,
}) => {
  const [draft, setDraft] = useState(notes);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(notes);
      setSavedFlag(false);
    }
  }, [isOpen, notes]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveNotes(draft);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="ملاحظات المشروع"
    >
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-purple-300/60 dark:border-purple-400/30 bg-white/95 dark:bg-[#100921]/95 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-purple-400/15 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/40">
              <StickyNote className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                ملاحظات المشروع
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تُحفظ الملاحظات مع ملف المشروع وتُصدّر معه
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-glossy btn-glossy-surface rounded-xl p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <textarea
            rows={10}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="اكتب ملاحظاتك، أفكار اللعبة، المهام المتبقية، أو أي تفاصيل خاصة بهذا المشروع..."
            className="w-full rounded-xl border border-slate-200 dark:border-purple-400/25 bg-slate-50 dark:bg-[#06040D] p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none"
            autoFocus
          />
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-purple-400/15 px-5 py-3 bg-slate-50/70 dark:bg-[#0B0617]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {draft.length} حرف · {draft ? draft.split('\n').length : 0} سطر
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-glossy btn-glossy-surface rounded-xl px-4 py-2 text-xs font-semibold"
            >
              إغلاق
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="btn-glossy btn-glossy-emerald flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
            >
              {savedFlag ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              <span>{saving ? 'جاري الحفظ...' : savedFlag ? 'تم الحفظ' : 'حفظ الملاحظات'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
