import React, { useState } from 'react';
import { MonitorDown, Laptop, X, Terminal, CheckCircle2, Globe } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="تثبيت ProCode Vex كتطبيق سطح مكتب على الكمبيوتر"
        className="btn-glossy btn-glossy-purple flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
      >
        <MonitorDown className="h-3.5 w-3.5 text-teal-300" />
        <span className="hidden xl:inline">تثبيت للكمبيوتر</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت التطبيق على الكمبيوتر"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-purple-400/35 bg-white/95 dark:bg-[#110824]/95 text-slate-900 dark:text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-200/80 dark:border-purple-400/20 px-6 py-4 bg-gradient-to-l from-purple-500/15 to-teal-500/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-teal-400 text-white shadow-md">
                  <Laptop className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    تنزيل وتثبيت ProCode Vex على الكمبيوتر
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    التطبيق مهيأ الآن بالكامل للعمل كتطبيق سطح مكتب (PWA)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="إغلاق"
                className="btn-glossy btn-glossy-surface rounded-xl p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs leading-relaxed">
              {isIOS ? (
                <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 space-y-1.5">
                  <div className="font-bold text-sky-400">التثبيت على iPhone / iPad:</div>
                  <p>1. اضغط على زر المشاركة (Share) في شريط Safari.</p>
                  <p>2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-500 dark:text-emerald-300 text-sm">
                    <Globe className="h-4 w-4" />
                    <span>1. تثبيت فوري على Windows / Mac / Linux (بدون برمجة إضافية)</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">
                    افتح رابط التطبيق في نافذة مستقلة على متصفح <strong>Chrome</strong> أو <strong>Microsoft Edge</strong>، ثم اضغط على أيقونة التثبيت في شريط العنوان أو من قائمة المتصفح:{' '}
                    <strong>التطبيقات (Apps) ← تثبيت ProCode Vex</strong>، وسيُضاف له اختصار مباشر على سطح المكتب ويعمل في نافذة مستقلة بدون شريط المتصفح.
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-purple-400/30 bg-purple-500/10 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-purple-600 dark:text-purple-300 text-sm">
                  <Terminal className="h-4 w-4" />
                  <span>2. تحويله إلى ملف تثبيت تقليدي (.exe / .dmg)</span>
                </div>
                <p className="text-slate-700 dark:text-slate-200">
                  إذا أردت ملفاً تنفيذياً مستقلاً يعمل دون متصفح نهائياً، يمكنك تغليف المشروع باستخدام <strong>Electron</strong> أو <strong>Tauri</strong> وتشغيل الخادم والمترجمات المحلية داخل نفس الحزمة لتصدير ملف <code>.exe</code> للويندوز أو <code>.dmg</code> للماك.
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="flex items-center gap-1.5 text-[11px] text-teal-500 dark:text-teal-300 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>ملف Manifest والأيقونات والـ Service Worker مفعّلة</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="btn-glossy btn-glossy-emerald rounded-xl px-5 py-2 text-xs font-bold"
                >
                  فهمت
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[95] flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/95 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl">
      <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse" />
      <span>وضع عدم الاتصال — يتم استخدام الملفات والذاكرة المحلية</span>
    </div>
  );
};
