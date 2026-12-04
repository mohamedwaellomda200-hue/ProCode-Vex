import React from 'react';
import { X, GraduationCap, Wrench, Clock, Sparkles, CheckCircle2 } from 'lucide-react';
import type { LanguageSpec } from '../data/languages';

export interface LearningCommandCard {
  syntax: string;
  titleAr: string;
  purposeAr: string;
  ruleAr: string;
  example: string;
}

export interface LearningExercise {
  titleAr: string;
  promptAr: string;
  hintAr: string;
  starterCode?: string;
}

export interface LearningDayPlan {
  dayNumber: number;
  titleAr: string;
  objectiveAr: string;
  commands: LearningCommandCard[];
  exercises: LearningExercise[];
}

export interface LearningPlanResponse {
  titleAr: string;
  summaryAr: string;
  days: LearningDayPlan[];
}

interface CodingLearningModalProps {
  isOpen: boolean;
  defaultLanguageId: string;
  onClose: () => void;
  onCreatePracticeScript: (language: LanguageSpec, exerciseTitle: string) => void;
  onPlanCreated: (lang: LanguageSpec, days: number, exercisesPerDay: number) => void;
}

export const CodingLearningModal: React.FC<CodingLearningModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="النظام التعليمي تحت الصيانة"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#110824]/95 text-slate-900 dark:text-slate-100 shadow-[0_25px_65px_-15px_rgba(88,28,135,0.65)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-200/80 dark:border-purple-400/20 bg-gradient-to-l from-amber-500/15 via-purple-500/10 to-transparent px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-purple-600 text-white shadow-lg">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                النظام التعليمي — ProCode Vex
              </h2>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-300">
                تحت الصيانة وسيكون جاهزاً قريباً
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التعليم"
            className="btn-glossy btn-glossy-surface rounded-xl p-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Maintenance Body */}
        <div className="p-6 text-center space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/20 via-purple-500/15 to-teal-500/10 shadow-inner relative">
            <GraduationCap className="h-9 w-9 text-purple-400" />
            <span className="absolute -bottom-1.5 -left-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-md">
              <Wrench className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              <span>تحديث وصيانة جارية</span>
            </div>

            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              النظام التعليمي تحت الصيانة حالياً
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              نعمل حالياً على تحسين وتطوير قسم التعليم البرمجي ليقدم تجربة أفضل مع دروس تفاعلية، أيقونات أوامر أوضح، وتدريبات متكاملة للسبعين لغة. <strong className="text-teal-500 dark:text-teal-300">سيكون جاهزاً قريباً بإذن الله!</strong>
            </p>
          </div>

          <div className="rounded-2xl border border-purple-400/25 bg-slate-50/80 dark:bg-white/[0.04] p-4 text-right space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-purple-600 dark:text-purple-300">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>ما يجري العمل عليه حالياً:</span>
            </div>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 pr-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                <span>تطوير نوافذ شرح كل أمر وقواعد الكتابة في 70 لغة برمجة</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                <span>تحسين خطط الأيام التدريبية والتطبيق المباشر داخل المحرر</span>
              </li>
            </ul>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-glossy btn-glossy-purple w-full rounded-2xl py-2.5 text-xs font-bold"
            >
              حسناً، العودة إلى مساحة العمل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
