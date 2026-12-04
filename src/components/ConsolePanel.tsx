import React, { useEffect, useRef, useState } from 'react';
import {
  Terminal,
  Wrench,
  Gamepad2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
  Trash2,
  CornerDownLeft,
  Loader2,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Square,
  Send,
  Timer,
} from 'lucide-react';
import type { DiagnosticItem, ExecutionResult } from '../utils/browserRunner';

export type ConsoleTab = 'output' | 'console' | 'preview' | 'debug';

export interface ConsoleLogEntry {
  id: string;
  kind: 'input' | 'output' | 'error' | 'info';
  text: string;
  timestamp: string;
}

export interface DebugAnalysis {
  hasErrors: boolean;
  summaryAr: string;
  issues: Array<{
    line: number;
    severity: 'error' | 'warning' | 'info';
    titleAr: string;
    explanationAr: string;
    suggestionAr: string;
  }>;
  fixedCode: string;
  changesAr: string[];
}

interface ConsolePanelProps {
  activeTab: ConsoleTab;
  onTabChange: (tab: ConsoleTab) => void;
  isRunning: boolean;
  isDebugging: boolean;
  executionResult: ExecutionResult | null;
  executionError: string | null;
  stdin: string;
  onStdinChange: (val: string) => void;
  consoleEntries: ConsoleLogEntry[];
  onRunConsoleCommand: (cmd: string) => Promise<void>;
  onClearConsole: () => void;
  debugAnalysis: DebugAnalysis | null;
  debugError: string | null;
  onRunDebug: () => void;
  onApplyFix: (fixedCode: string, andRun: boolean) => void;
  onJumpToLine: (line: number) => void;
  languageName: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  interactiveConsoleEnabled: boolean;
  onToggleInteractiveConsole: () => void;
  isInteractiveSessionActive: boolean;
  isSendingInteractiveInput: boolean;
  onSendInteractiveInput: (line: string) => Promise<void>;
  onStopInteractiveSession: () => void;
  onEnableInteractiveAndRerun: () => void;
  scriptTimerEnabled: boolean;
  liveElapsedMs: number;
  lastTimedRun: {
    durationMs: number;
    durationExactMs?: number;
    languageName: string;
  } | null;
}

export const ConsolePanel: React.FC<ConsolePanelProps> = ({
  activeTab,
  onTabChange,
  isRunning,
  isDebugging,
  executionResult,
  executionError,
  stdin,
  onStdinChange,
  consoleEntries,
  onRunConsoleCommand,
  onClearConsole,
  debugAnalysis,
  debugError,
  onRunDebug,
  onApplyFix,
  onJumpToLine,
  languageName,
  isCollapsed = false,
  onToggleCollapse,
  interactiveConsoleEnabled,
  onToggleInteractiveConsole,
  isInteractiveSessionActive,
  isSendingInteractiveInput,
  onSendInteractiveInput,
  onStopInteractiveSession,
  onEnableInteractiveAndRerun,
  scriptTimerEnabled,
  liveElapsedMs,
  lastTimedRun,
}) => {
  const [liveInputLine, setLiveInputLine] = useState('');
  const liveInputRef = useRef<HTMLInputElement>(null);
  const [commandInput, setCommandInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [isSendingCmd, setIsSendingCmd] = useState(false);
  const [showStdin, setShowStdin] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleEntries]);

  useEffect(() => {
    if (isInteractiveSessionActive && activeTab === 'output' && !isCollapsed) {
      liveInputRef.current?.focus();
    }
  }, [isInteractiveSessionActive, activeTab, isCollapsed]);

  const handleLiveInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isInteractiveSessionActive || isSendingInteractiveInput) return;
    const val = liveInputLine;
    setLiveInputLine('');
    await onSendInteractiveInput(val);
    liveInputRef.current?.focus();
  };

  const handleConsoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = commandInput.trim();
    if (!cmd || isSendingCmd) return;
    setCmdHistory((prev) => [cmd, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);
    setCommandInput('');
    setIsSendingCmd(true);
    try {
      await onRunConsoleCommand(cmd);
    } finally {
      setIsSendingCmd(false);
    }
  };

  const handleConsoleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const next = Math.min(historyIdx + 1, cmdHistory.length - 1);
      setHistoryIdx(next);
      setCommandInput(cmdHistory[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setCommandInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setCommandInput(cmdHistory[next]);
      }
    }
  };

  const diagCount =
    (executionResult?.diagnostics?.length ?? 0) || (debugAnalysis?.issues?.length ?? 0);

  return (
    <section className="flex h-full min-h-0 flex-col bg-white/75 dark:bg-[#070410]/85 backdrop-blur-md">
      {/* Panel Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-purple-400/15 px-3.5 py-1.5 bg-white/60 dark:bg-[#0E081F]/85">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onTabChange('output');
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`btn-glossy flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              activeTab === 'output' && !isCollapsed
                ? 'btn-glossy-emerald'
                : 'btn-glossy-surface'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>النتائج والمخرجات</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('console');
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`btn-glossy flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              activeTab === 'console' && !isCollapsed
                ? 'btn-glossy-sky'
                : 'btn-glossy-surface'
            }`}
          >
            <CornerDownLeft className="h-3.5 w-3.5" />
            <span>وحدة التحكم (Console)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('preview');
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`btn-glossy flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              activeTab === 'preview' && !isCollapsed
                ? 'btn-glossy-sky'
                : 'btn-glossy-surface'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>المعاينة والألعاب</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange('debug');
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`btn-glossy flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              activeTab === 'debug' && !isCollapsed
                ? 'btn-glossy-amber'
                : 'btn-glossy-surface'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>
              تصحيح الأخطاء{diagCount > 0 ? ` (${diagCount})` : ''}
            </span>
          </button>
        </div>

        {/* Metadata / Stdin Toggle / Collapse */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {executionResult && (
            <div className="hidden sm:flex items-center gap-2 tabular-nums">
              <span
                className={
                  executionResult.exitCode === 0
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-red-600 dark:text-red-400 font-semibold'
                }
              >
                {executionResult.exitCode === 0 ? 'نجح التشغيل' : `فشل (${executionResult.exitCode})`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{executionResult.durationMs}ms</span>
              <span aria-hidden="true">·</span>
              <span>
                {executionResult.runtimeType === 'native'
                  ? 'بيئة محلية'
                  : executionResult.runtimeType === 'browser'
                    ? 'المتصفح'
                    : 'المحرك السحابي'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleInteractiveConsole}
            title="تفعيل أو إيقاف الكتابة المباشرة في الكونسل للأكواد التي تطلب إدخالاً"
            className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              interactiveConsoleEnabled ? 'btn-glossy-emerald' : 'btn-glossy-surface'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>
              {interactiveConsoleEnabled ? 'الكتابة في الكونسل: مفعّلة' : 'تفعيل الكتابة في الكونسل'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowStdin((v) => !v);
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className="btn-glossy btn-glossy-surface flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <span>مدخلات Stdin</span>
            {showStdin && !isCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'إظهار لوحة النتائج' : 'تصغير لوحة النتائج لتكبير المحرر'}
              className="btn-glossy btn-glossy-surface flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5 text-teal-500" />
                  <span className="hidden sm:inline">إظهار</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5 text-purple-400" />
                  <span className="hidden sm:inline">تصغير</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Stdin Area */}
      {!isCollapsed && showStdin && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120] p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>البيانات القياسية المدخلة للبرنامج (Stdin / Test Input)</span>
            {stdin && (
              <button
                type="button"
                onClick={() => onStdinChange('')}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                مسح
              </button>
            )}
          </div>
          <textarea
            dir="ltr"
            rows={3}
            value={stdin}
            onChange={(e) => onStdinChange(e.target.value)}
            placeholder="أدخل القيم التي يقرؤها السكريبت (مثل input() أو scanf أو نص اختبار Regex)..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131C2E] p-2.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
          />
        </div>
      )}

      {/* Tab Content */}
      {!isCollapsed && (
      <div className="flex-1 min-h-0 overflow-auto p-4">
        {/* TAB 1: OUTPUT */}
        {activeTab === 'output' && (
          <div className="space-y-3">
            {scriptTimerEnabled && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-800 dark:text-sky-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Timer className={`h-4 w-4 text-sky-500 ${isRunning ? 'animate-pulse' : ''}`} />
                  <span>حاسبة وقت السكربت:</span>
                </div>
                {isRunning ? (
                  <span dir="ltr" className="font-mono font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                    {(liveElapsedMs / 1000).toFixed(3)}s ({Math.round(liveElapsedMs)} ms)
                  </span>
                ) : lastTimedRun ? (
                  <span dir="ltr" className="font-mono font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
                    {(lastTimedRun.durationExactMs ?? lastTimedRun.durationMs).toFixed(2)} ms ·{' '}
                    {((lastTimedRun.durationExactMs ?? lastTimedRun.durationMs) / 1000).toFixed(3)}s
                  </span>
                ) : (
                  <span className="text-slate-600 dark:text-slate-300">
                    جاهز — سيتم قياس زمن السكربت فور التشغيل
                  </span>
                )}
              </div>
            )}

            {interactiveConsoleEnabled && !isInteractiveSessionActive && !executionResult && !isRunning && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                تم تفعيل الكتابة في الكونسل — عند تشغيل أي كود يطلب إدخالاً (مثل input أو scanf أو cin)، يمكنك الكتابة هنا مباشرة أثناء التشغيل.
              </div>
            )}

            {isRunning && !isInteractiveSessionActive ? (
              <div className="flex items-center gap-3 py-8 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-teal-500" />
                <span>جاري ترجمة وتشغيل السكريبت بلغة {languageName}...</span>
              </div>
            ) : executionError ? (
              <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
                <div className="flex items-center gap-2 font-semibold">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>تعذر إكمال التشغيل</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed">{executionError}</p>
              </div>
            ) : !executionResult && !isInteractiveSessionActive ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  اضغط <span className="font-semibold text-teal-600 dark:text-teal-400">تشغيل السكريبت</span> أو استخدم{' '}
                  <kbd dir="ltr" className="rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 font-mono text-xs">
                    Ctrl + Enter
                  </kbd>{' '}
                  لرؤية النتائج هنا.
                </p>
              </div>
            ) : (
              <>
                {/* Standard Output (Live or Completed) */}
                {(executionResult?.stdout || isInteractiveSessionActive) && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span>
                        {isInteractiveSessionActive
                          ? 'الكونسل التفاعلي المباشر (البرنامج بانتظار الإدخال أو قيد التنفيذ)'
                          : 'المخرجات القياسية (Stdout)'}
                      </span>
                      {isInteractiveSessionActive && (
                        <button
                          type="button"
                          onClick={onStopInteractiveSession}
                          className="btn-glossy btn-glossy-amber flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                        >
                          <Square className="h-3 w-3 fill-current" />
                          <span>إيقاف</span>
                        </button>
                      )}
                    </div>
                    <pre
                      dir="ltr"
                      className="max-h-56 overflow-auto rounded-xl border border-slate-200 dark:border-purple-400/20 bg-slate-50 dark:bg-[#05030B] p-3.5 font-mono text-[13px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap"
                    >
                      {executionResult?.stdout || 'جاري تشغيل البرنامج...'}
                    </pre>
                  </div>
                )}

                {/* Live Interactive Input Prompt Box */}
                {(interactiveConsoleEnabled || isInteractiveSessionActive) && (
                  <form
                    onSubmit={handleLiveInputSubmit}
                    dir="ltr"
                    className="flex items-center gap-2 rounded-xl border border-teal-500/35 bg-white/85 dark:bg-[#0B0718] p-2"
                  >
                    <span className="pl-2 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                      &gt;
                    </span>
                    <input
                      ref={liveInputRef}
                      type="text"
                      value={liveInputLine}
                      onChange={(e) => setLiveInputLine(e.target.value)}
                      disabled={!isInteractiveSessionActive || isSendingInteractiveInput}
                      placeholder={
                        isInteractiveSessionActive
                          ? 'اكتب الإدخال المطلوب للبرنامج واضغط Enter...'
                          : 'شغّل السكريبت لتصبح الكتابة المباشرة نشطة هنا...'
                      }
                      className="flex-1 bg-transparent py-1 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={!isInteractiveSessionActive || isSendingInteractiveInput}
                      className="btn-glossy btn-glossy-emerald flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-45"
                    >
                      {isSendingInteractiveInput ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>إرسال</span>
                    </button>
                  </form>
                )}

                {/* Structured Table Data (SQL, etc.) */}
                {executionResult?.tableData && executionResult.tableData.columns.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      نتائج الجدول المهيكلة
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table dir="ltr" className="w-full text-left font-mono text-xs">
                        <thead className="bg-slate-100 dark:bg-[#131C2E] text-slate-700 dark:text-slate-300">
                          <tr>
                            {executionResult.tableData.columns.map((col, idx) => (
                              <th key={idx} className="px-3 py-2 font-semibold border-b border-slate-200 dark:border-slate-800">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#090F1D]">
                          {executionResult.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-slate-800 dark:text-slate-200 tabular-nums">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Standard Error + Quick Auto-Fix Prompt */}
                {executionResult?.stderr && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>مخرجات الأخطاء (Stderr)</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {!interactiveConsoleEnabled && /EOFError|EOF when reading|input/i.test(executionResult.stderr) && (
                          <button
                            type="button"
                            onClick={onEnableInteractiveAndRerun}
                            className="btn-glossy btn-glossy-emerald flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                          >
                            <Keyboard className="h-3.5 w-3.5" />
                            <span>تفعيل الكتابة في الكونسل وإعادة التشغيل</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onRunDebug}
                          disabled={isDebugging}
                          className="btn-glossy btn-glossy-amber flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>{isDebugging ? 'جاري التحليل...' : 'تشخيص وتصحيح الخطأ تلقائياً'}</span>
                        </button>
                      </div>
                    </div>
                    <pre
                      dir="ltr"
                      className="overflow-x-auto rounded-xl border border-red-300/70 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/25 p-3.5 font-mono text-[13px] leading-relaxed text-red-800 dark:text-red-300 whitespace-pre-wrap"
                    >
                      {executionResult.stderr}
                    </pre>
                  </div>
                )}

                {/* Diagnostics Quick Links */}
                {executionResult?.diagnostics && executionResult.diagnostics.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      الأسطر التي تحتوي على ملاحظات أو أخطاء (اضغط للانتقال):
                    </div>
                    <div className="space-y-1.5">
                      {executionResult.diagnostics.map((d: DiagnosticItem, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onJumpToLine(d.line)}
                          className="btn-glossy btn-glossy-surface flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-right text-xs"
                        >
                          <span className="truncate text-slate-800 dark:text-slate-200">
                            {d.messageAr || d.message}
                          </span>
                          <span dir="ltr" className="shrink-0 font-mono text-red-600 dark:text-red-400 font-semibold">
                            Line {d.line}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isInteractiveSessionActive && executionResult && !executionResult.stdout && !executionResult.stderr && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>تم التنفيذ بنجاح بدون مخرجات نصية.</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 2: INTERACTIVE CONSOLE */}
        {activeTab === 'console' && (
          <div className="flex h-full min-h-[220px] flex-col">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>وحدة التحكم التفاعلية — اكتب أي تعبير أو أمر للتنفيذ الفوري ({languageName})</span>
              <button
                type="button"
                onClick={onClearConsole}
                className="btn-glossy btn-glossy-surface flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>تنظيف</span>
              </button>
            </div>

            <div
              dir="ltr"
              className="flex-1 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090F1D] p-3 font-mono text-xs space-y-2"
            >
              {consoleEntries.length === 0 ? (
                <div className="text-slate-400 dark:text-slate-500">
                  Console ready. Type an expression or command below and press Enter.
                </div>
              ) : (
                consoleEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`whitespace-pre-wrap leading-relaxed ${
                      entry.kind === 'input'
                        ? 'text-teal-700 dark:text-teal-400 font-semibold'
                        : entry.kind === 'error'
                          ? 'text-red-600 dark:text-red-400'
                          : entry.kind === 'info'
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="mr-2 select-none text-[10px] text-slate-400">
                      [{entry.timestamp}]
                    </span>
                    {entry.kind === 'input' ? `> ${entry.text}` : entry.text}
                  </div>
                ))
              )}
              <div ref={consoleEndRef} />
            </div>

            <form onSubmit={handleConsoleSubmit} className="mt-2.5 flex items-center gap-2" dir="ltr">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                  &gt;
                </span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  onKeyDown={handleConsoleKeyDown}
                  placeholder={`Evaluate expression in ${languageName}...`}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090F1D] py-2 pl-7 pr-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSendingCmd || !commandInput.trim()}
                className="btn-glossy btn-glossy-emerald flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isSendingCmd ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                <span>تنفيذ</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: LIVE PREVIEW & GAME VIEWPORT */}
        {activeTab === 'preview' && (
          <div className="flex h-full min-h-[260px] flex-col gap-2">
            {executionResult?.previewHtml ? (
              <>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>انقر داخل نافذة اللعبة لتفعيل التحكم بالأسهم أو لوحة المفاتيح والفأرة</span>
                  {scriptTimerEnabled && lastTimedRun && (
                    <span dir="ltr" className="font-mono font-semibold text-teal-600 dark:text-teal-300">
                      Build: {(lastTimedRun.durationExactMs ?? lastTimedRun.durationMs).toFixed(2)}ms
                    </span>
                  )}
                </div>
                <iframe
                  title="المعاينة وتشغيل الألعاب"
                  sandbox="allow-scripts allow-pointer-lock"
                  srcDoc={executionResult.previewHtml}
                  className="h-full min-h-[240px] w-full flex-1 rounded-xl border border-purple-300/40 dark:border-purple-400/25 bg-[#070410]"
                />
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-purple-400/25 p-8 text-center">
                <Gamepad2 className="mb-2 h-7 w-7 text-purple-400" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  نافذة المعاينة الحية وتشغيل الألعاب
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  اكتب لعبة أو واجهة رسومية (مثل HTML5 أو JavaScript Canvas أو Python Pygame/Turtle أو أي لغة ألعاب) واضغط «تشغيل السكريبت» للعب هنا مباشرة.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: AI ERROR DEBUGGER & AUTO-FIX */}
        {activeTab === 'debug' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  المحلل الذكي وتصحيح الأخطاء البرمجية
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  يفحص الكود نحوياً ومنطقياً ويقترح الإصلاح الكامل بضغطة واحدة
                </p>
              </div>
              <button
                type="button"
                onClick={onRunDebug}
                disabled={isDebugging}
                className="btn-glossy btn-glossy-amber flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
              >
                {isDebugging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wrench className="h-3.5 w-3.5" />}
                <span>{isDebugging ? 'جاري فحص الكود...' : 'فحص وتصحيح الكود الآن'}</span>
              </button>
            </div>

            {debugError && (
              <div className="rounded-xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300">
                {debugError}
              </div>
            )}

            {isDebugging ? (
              <div className="flex items-center gap-3 py-8 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                <span>جاري تحليل الأخطاء وبناء النسخة المصححة...</span>
              </div>
            ) : !debugAnalysis ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#131C2E] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                اضغط «فحص وتصحيح الكود الآن» لتحليل السكريبت واكتشاف أي أخطاء أو تحسينات.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div
                  className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                    debugAnalysis.hasErrors
                      ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200'
                      : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {debugAnalysis.hasErrors ? (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    )}
                    <span>{debugAnalysis.summaryAr}</span>
                  </div>
                </div>

                {/* Issues List */}
                {debugAnalysis.issues.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      التفاصيل المكتشفة ({debugAnalysis.issues.length}):
                    </div>
                    {debugAnalysis.issues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#131C2E] p-3.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {issue.titleAr}
                          </span>
                          <button
                            type="button"
                            onClick={() => onJumpToLine(issue.line)}
                            dir="ltr"
                            className="font-mono text-[11px] font-semibold text-teal-600 dark:text-teal-400 hover:underline"
                          >
                            Line {issue.line}
                          </button>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{issue.explanationAr}</p>
                        <p className="text-teal-700 dark:text-teal-300 font-medium">
                          الحل المقترح: {issue.suggestionAr}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Fixed Code Preview + Apply Buttons */}
                {debugAnalysis.hasErrors && debugAnalysis.fixedCode && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        الكود المصحح المقترح:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyFix(debugAnalysis.fixedCode, false)}
                          className="btn-glossy btn-glossy-surface rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        >
                          تطبيق التصحيح فقط
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyFix(debugAnalysis.fixedCode, true)}
                          className="btn-glossy btn-glossy-emerald flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>تطبيق التصحيح وتشغيل</span>
                        </button>
                      </div>
                    </div>

                    {debugAnalysis.changesAr.length > 0 && (
                      <ul className="list-disc pr-5 text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                        {debugAnalysis.changesAr.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    )}

                    <pre
                      dir="ltr"
                      className="max-h-60 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090F1D] p-3 font-mono text-xs text-slate-800 dark:text-slate-200"
                    >
                      {debugAnalysis.fixedCode}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </section>
  );
};
