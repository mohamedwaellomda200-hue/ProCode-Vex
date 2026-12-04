import React, { useEffect, useState } from 'react';
import { Lock, Unlock, Delete, X, ShieldCheck, KeyRound, Eye, EyeOff } from 'lucide-react';

interface PinLockModalProps {
  isOpen: boolean;
  mode: 'setup' | 'unlock';
  hasExistingPasscode: boolean;
  onClose?: () => void;
  onSavePasscode: (pin: string | null) => Promise<void>;
  onVerifyUnlock: (pin: string) => Promise<boolean>;
}

const DIGITS_1_TO_9 = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const PinLockModal: React.FC<PinLockModalProps> = ({
  isOpen,
  mode,
  hasExistingPasscode,
  onClose,
  onSavePasscode,
  onVerifyUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [showDigits, setShowDigits] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setConfirmPin('');
      setStep('enter');
      setError(null);
      setShowDigits(mode === 'setup');
    }
  }, [isOpen, mode]);

  const activeValue = mode === 'setup' && step === 'confirm' ? confirmPin : pin;
  const setActiveValue =
    mode === 'setup' && step === 'confirm' ? setConfirmPin : setPin;

  const appendDigit = (d: string) => {
    setError(null);
    if (activeValue.length >= 12) return;
    setActiveValue(activeValue + d);
  };

  const handleBackspace = () => {
    setError(null);
    setActiveValue(activeValue.slice(0, -1));
  };

  const handleSubmit = async () => {
    setError(null);
    if (mode === 'unlock') {
      if (!pin) {
        setError('أدخل الباسورد لفتح التطبيق.');
        return;
      }
      setBusy(true);
      try {
        const valid = await onVerifyUnlock(pin);
        if (!valid) {
          setError('كلمة المرور غير صحيحة. حاول مرة أخرى.');
          setPin('');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    // Setup mode
    if (step === 'enter') {
      if (pin.length < 3) {
        setError('اكتب باسورد من 3 أرقام على الأقل باستخدام لوحة الأرقام.');
        return;
      }
      setStep('confirm');
      return;
    }

    if (confirmPin !== pin) {
      setError('الباسورد غير متطابق. أعد كتابته للتأكيد.');
      setConfirmPin('');
      return;
    }

    setBusy(true);
    try {
      await onSavePasscode(pin);
      onClose?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الباسورد');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void handleSubmit();
      } else if (e.key === 'Escape' && mode === 'setup' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-gradient-to-br from-[#2A0E57]/95 via-[#120726]/98 to-[#040308]/98 p-4 backdrop-blur-lg"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'unlock' ? 'شاشة قفل ProCode Vex' : 'إعداد باسورد التطبيق'}
    >
      <div className="w-full max-w-sm rounded-3xl border border-purple-400/35 bg-[#120926]/95 p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] text-center space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-purple-200">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500/30 to-teal-500/20 border border-purple-400/40">
              {mode === 'unlock' ? (
                <Lock className="h-4 w-4 text-purple-300" />
              ) : (
                <KeyRound className="h-4 w-4 text-teal-300" />
              )}
            </div>
            <div className="text-right">
              <h2 className="text-sm font-bold text-white">
                {mode === 'unlock'
                  ? 'ProCode Vex مقفل'
                  : step === 'enter'
                    ? 'تعيين باسورد التطبيق'
                    : 'تأكيد الباسورد'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {mode === 'unlock'
                  ? 'أدخل الأرقام لفك القفل والمتابعة'
                  : step === 'enter'
                    ? 'اكتب الباسورد الذي سوف يتم تعيينه من 1 إلى 9 و 0'
                    : 'أعد كتابة نفس الباسورد للتأكيد'}
              </p>
            </div>
          </div>

          {mode === 'setup' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="btn-glossy btn-glossy-surface rounded-xl p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Typed PIN Display */}
        <div className="relative rounded-2xl border border-purple-400/30 bg-[#070410] px-4 py-3.5 flex items-center justify-between">
          <div dir="ltr" className="flex-1 text-center font-mono text-xl font-bold tracking-[0.35em] text-white min-h-[28px]">
            {activeValue.length === 0 ? (
              <span className="text-xs tracking-normal font-normal text-slate-500">
                أدخل الأرقام من اللوحة بالأسفل
              </span>
            ) : showDigits ? (
              activeValue
            ) : (
              '•'.repeat(activeValue.length)
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowDigits((s) => !s)}
            title={showDigits ? 'إخفاء الأرقام' : 'إظهار الأرقام'}
            className="text-slate-400 hover:text-slate-200 p-1"
          >
            {showDigits ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        {/* 1-9 Grid + 0 Keypad */}
        <div dir="ltr" className="grid grid-cols-3 gap-2.5">
          {DIGITS_1_TO_9.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="btn-glossy btn-glossy-surface h-12 rounded-2xl font-mono text-lg font-bold text-slate-100 hover:border-purple-400/60"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setError(null);
              setActiveValue('');
            }}
            className="btn-glossy btn-glossy-surface h-12 rounded-2xl text-xs font-semibold text-amber-300"
          >
            مسح
          </button>

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="btn-glossy btn-glossy-surface h-12 rounded-2xl font-mono text-lg font-bold text-slate-100 hover:border-purple-400/60"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="حذف رقم"
            className="btn-glossy btn-glossy-surface h-12 rounded-2xl flex items-center justify-center text-slate-200"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>

        {/* Confirm / Remove Actions */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSubmit()}
            className="btn-glossy btn-glossy-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold disabled:opacity-50"
          >
            {mode === 'unlock' ? (
              <>
                <Unlock className="h-4 w-4" />
                <span>{busy ? 'جاري التحقق...' : 'فتح التطبيق'}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {step === 'enter'
                    ? 'التالي: تأكيد الباسورد'
                    : busy
                      ? 'جاري الحفظ...'
                      : 'تعيين وحفظ الباسورد'}
                </span>
              </>
            )}
          </button>

          {mode === 'setup' && hasExistingPasscode && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSavePasscode(null);
                  onClose?.();
                } finally {
                  setBusy(false);
                }
              }}
              className="btn-glossy btn-glossy-amber w-full rounded-xl py-2 text-xs font-semibold"
            >
              إزالة الباسورد الحالي وإلغاء القفل
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
