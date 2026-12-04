import React from 'react';
import { ShieldCheck, Lock, Terminal, Database, Sparkles, CheckCircle2 } from 'lucide-react';

interface PolicyAgreementModalProps {
  isOpen: boolean;
  onAccept: () => void;
}

export const PolicyAgreementModal: React.FC<PolicyAgreementModalProps> = ({
  isOpen,
  onAccept,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-lg"
      role="dialog"
      aria-modal="true"
      aria-label="سياسات وشروط استخدام ProCode Vex"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-purple-400/40 bg-gradient-to-b from-[#170933] via-[#0E071F] to-[#05030B] text-slate-100 shadow-[0_25px_70px_-15px_rgba(124,58,237,0.55)]">
        {/* Header Banner */}
        <div className="border-b border-purple-400/20 bg-gradient-to-l from-purple-600/20 via-fuchsia-600/10 to-teal-500/15 px-6 py-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-teal-400 text-white shadow-[0_4px_18px_rgba(168,85,247,0.5)] shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                سياسات وشروط استخدام{' '}
                <span dir="ltr" className="text-teal-300">
                  ProCode Vex
                </span>
              </h2>
              <p className="mt-0.5 text-xs text-purple-200/80">
                يرجى قراءة السياسات التالية والموافقة عليها للدخول إلى بيئة التطوير
              </p>
            </div>
          </div>
        </div>

        {/* Policies Body */}
        <div className="max-h-[58vh] overflow-y-auto px-6 py-5 space-y-3.5 text-xs leading-relaxed">
          <div className="rounded-2xl border border-purple-400/20 bg-white/[0.04] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-teal-300 text-sm">
              <Terminal className="h-4 w-4 shrink-0" />
              <span>1. الاستخدام المسؤول والآمن للأكواد</span>
            </div>
            <p className="text-slate-300">
              تلتزم باستخدام محرر الأكواد ووحدة التحكم التفاعلية ومترجمات اللغات السبعين في الأغراض البرمجية والتعليمية المشروعة فقط، وتجنب تشغيل أي سكربتات ضارة أو محاولات تعطيل الخادم.
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/[0.04] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-purple-300 text-sm">
              <Database className="h-4 w-4 shrink-0" />
              <span>2. حفظ المشاريع وسجل الاستخدام</span>
            </div>
            <p className="text-slate-300">
              يقوم النظام بحفظ ملفاتك ومجلداتك وملاحظات المشروع وسجل استخدام التطبيق والسكربتات داخل مساحة عمل المشروع لتسهيل الرجوع إليها، ويمكنك تفريغ النظام وحذف كل البيانات في أي وقت عبر زر التفريغ الكامل.
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/[0.04] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-sky-300 text-sm">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>3. المكتبات التلقائية والتعليم البرمجي</span>
            </div>
            <p className="text-slate-300">
              يعمل ProCode Vex على توفير المكتبات ومتطلبات التشغيل اللازمة للسكربتات تلقائياً لضمان تنفيذها، كما يقدم نظام التعليم البرمجي شروحات وتدريبات متدرجة لا تقل عن 7 أيام لتعزيز مهاراتك.
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/[0.04] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-300 text-sm">
              <Lock className="h-4 w-4 shrink-0" />
              <span>4. الخصوصية وحماية مساحة العمل</span>
            </div>
            <p className="text-slate-300">
              تظل مشاريعك وملاحظاتك خاصة بك داخل مساحتك، ويمكنك تفعيل قفل التطبيق برمز رقمي لحماية الأكواد والملفات عند الحاجة.
            </p>
          </div>
        </div>

        {/* Footer — Strictly ONLY the "موافق" Button */}
        <div className="border-t border-purple-400/20 bg-black/35 px-6 py-4 flex items-center justify-between gap-4">
          <p className="text-[11px] text-slate-400">
            بالضغط على موافق فإنك تقر بالالتزام بسياسات ProCode Vex.
          </p>
          <button
            type="button"
            onClick={onAccept}
            className="btn-glossy btn-glossy-emerald flex items-center gap-2 rounded-2xl px-8 py-3 text-sm font-extrabold tracking-wide shrink-0"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>موافق</span>
          </button>
        </div>
      </div>
    </div>
  );
};
