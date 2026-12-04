import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { highlightCode } from '../utils/prismHighlight';
import type { DiagnosticItem } from '../utils/browserRunner';

interface CodeEditorProps {
  code: string;
  prismKey: string;
  fontSize: number;
  wordWrap: boolean;
  diagnostics: DiagnosticItem[];
  focusLine: number | null;
  searchOpen?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
  onChange: (value: string) => void;
  onRun: () => void;
  onSave: () => void;
  onCursorChange?: (line: number, col: number) => void;
}

interface SearchMatch {
  start: number;
  end: number;
  line: number;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  prismKey,
  fontSize,
  wordWrap,
  diagnostics,
  focusLine,
  searchOpen: externalSearchOpen,
  onSearchOpenChange,
  onChange,
  onRun,
  onSave,
  onCursorChange,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [activeLine, setActiveLine] = useState(1);
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);

  const isSearchOpen = externalSearchOpen ?? internalSearchOpen;
  const setSearchOpen = useCallback(
    (open: boolean) => {
      if (onSearchOpenChange) onSearchOpenChange(open);
      else setInternalSearchOpen(open);
    },
    [onSearchOpenChange]
  );

  const lines = useMemo(() => code.split('\n'), [code]);

  const errorLineMap = useMemo(() => {
    const map = new Map<number, DiagnosticItem>();
    for (const d of diagnostics) {
      if (d.line > 0 && !map.has(d.line)) {
        map.set(d.line, d);
      }
    }
    return map;
  }, [diagnostics]);

  const searchMatches = useMemo<SearchMatch[]>(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    const lowerCode = code.toLowerCase();
    const lowerQ = q.toLowerCase();
    const results: SearchMatch[] = [];
    let idx = 0;
    while (idx <= lowerCode.length) {
      const found = lowerCode.indexOf(lowerQ, idx);
      if (found === -1) break;
      const line = code.slice(0, found).split('\n').length;
      results.push({ start: found, end: found + q.length, line });
      idx = found + Math.max(1, q.length);
      if (results.length >= 500) break;
    }
    return results;
  }, [code, searchQuery]);

  const activeMatch =
    searchMatches.length > 0
      ? searchMatches[Math.min(activeMatchIndex, searchMatches.length - 1)]
      : null;

  const highlightedHtml = useMemo(() => {
    const html = highlightCode(code || ' ', prismKey);
    return code.endsWith('\n') ? html + '\n ' : html;
  }, [code, prismKey]);

  const syncScroll = useCallback(() => {
    if (!textareaRef.current) return;
    const { scrollTop, scrollLeft } = textareaRef.current;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  }, []);

  const lineHeightPx = Math.round(fontSize * 1.65);

  const scrollToLine = useCallback(
    (line: number) => {
      const el = textareaRef.current;
      if (!el) return;
      const targetScrollTop = Math.max(0, (line - 4) * lineHeightPx);
      el.scrollTop = targetScrollTop;
      syncScroll();
      setActiveLine(line);
    },
    [lineHeightPx, syncScroll]
  );

  const jumpToMatch = useCallback(
    (index: number, selectInEditor = false) => {
      if (searchMatches.length === 0) return;
      const safeIndex =
        ((index % searchMatches.length) + searchMatches.length) % searchMatches.length;
      setActiveMatchIndex(safeIndex);
      const m = searchMatches[safeIndex];
      scrollToLine(m.line);
      if (selectInEditor && textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(m.start, m.end);
      }
    },
    [scrollToLine, searchMatches]
  );

  useEffect(() => {
    if (isSearchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [isSearchOpen]);

  useEffect(() => {
    setActiveMatchIndex(0);
    if (searchMatches.length > 0) {
      scrollToLine(searchMatches[0].line);
    }
  }, [searchQuery, searchMatches, scrollToLine]);

  const updateCursor = () => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const before = el.value.slice(0, pos);
    const split = before.split('\n');
    const line = split.length;
    const col = split[split.length - 1].length + 1;
    setActiveLine(line);
    onCursorChange?.(line, col);
  };

  useEffect(() => {
    if (focusLine && focusLine > 0 && textareaRef.current) {
      const targetLine = Math.min(focusLine, lines.length);
      let charIndex = 0;
      for (let i = 0; i < targetLine - 1; i++) {
        charIndex += lines[i].length + 1;
      }
      const el = textareaRef.current;
      el.focus();
      el.setSelectionRange(charIndex, charIndex + (lines[targetLine - 1]?.length ?? 0));
      el.scrollTop = Math.max(0, (targetLine - 4) * lineHeightPx);
      syncScroll();
      setActiveLine(targetLine);
    }
  }, [focusLine, lineHeightPx, lines, syncScroll]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onSave();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setSearchOpen(true);
      requestAnimationFrame(() => searchInputRef.current?.focus());
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
          updateCursor();
        }
      });
    }
  };

  const matchLineSet = useMemo(() => {
    const s = new Set<number>();
    for (const m of searchMatches) s.add(m.line);
    return s;
  }, [searchMatches]);

  return (
    <div
      dir="ltr"
      className="code-editor-zone relative flex flex-1 min-h-0 flex-col overflow-hidden rounded-2xl border border-purple-200/90 dark:border-purple-400/25 bg-white/95 dark:bg-[#06040D]/92 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_14px_38px_-12px_rgba(2,6,23,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_42px_-12px_rgba(0,0,0,0.8)] text-left"
    >
      {/* In-Script Search & Quick Jump Bar */}
      {isSearchOpen && (
        <div
          dir="rtl"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-200/80 dark:border-purple-400/20 bg-purple-50/90 dark:bg-[#120A26]/95 px-3 py-1.5"
        >
          <div className="flex flex-1 min-w-[200px] items-center gap-2">
            <Search className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              dir="ltr"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? activeMatchIndex - 1 : activeMatchIndex + 1, false);
                } else if (e.key === 'Escape') {
                  setSearchOpen(false);
                }
              }}
              placeholder="ابحث عن نص داخل السكربت للانتقال السريع..."
              className="flex-1 bg-white dark:bg-[#070410] rounded-lg border border-purple-200 dark:border-purple-400/25 px-2.5 py-1 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none"
            />
            <span className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
              {searchQuery.trim()
                ? searchMatches.length > 0
                  ? `${Math.min(activeMatchIndex + 1, searchMatches.length)} / ${searchMatches.length} (سطر ${activeMatch?.line ?? 1})`
                  : '0 نتيجة'
                : ''}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => jumpToMatch(activeMatchIndex - 1, false)}
              disabled={searchMatches.length === 0}
              title="النتيجة السابقة"
              className="btn-glossy btn-glossy-surface rounded-lg px-2 py-1 text-xs disabled:opacity-40"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => jumpToMatch(activeMatchIndex + 1, false)}
              disabled={searchMatches.length === 0}
              title="النتيجة التالية"
              className="btn-glossy btn-glossy-surface rounded-lg px-2 py-1 text-xs disabled:opacity-40"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => jumpToMatch(activeMatchIndex, true)}
              disabled={searchMatches.length === 0}
              className="btn-glossy btn-glossy-sky rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40"
            >
              انتقال وتحديد
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="إغلاق البحث"
              className="btn-glossy btn-glossy-surface rounded-lg p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Line Number Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-14 shrink-0 select-none overflow-hidden border-r border-slate-200/90 dark:border-purple-400/15 bg-slate-50/90 dark:bg-[#0B0718]/95 py-4 text-right font-mono tabular-nums"
          style={{ fontSize: `${Math.max(11, fontSize - 2)}px`, lineHeight: `${lineHeightPx}px` }}
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const diag = errorLineMap.get(lineNum);
            const isMatchedActive = activeMatch?.line === lineNum;
            const isMatchedLine = matchLineSet.has(lineNum);
            const isCurrent = activeLine === lineNum;
            return (
              <div
                key={lineNum}
                title={diag ? diag.messageAr || diag.message : undefined}
                className={`px-3 flex items-center justify-end gap-1.5 transition-colors ${
                  diag
                    ? 'bg-red-500/15 text-red-600 dark:text-red-400 font-bold'
                    : isMatchedActive
                      ? 'bg-amber-500/25 text-amber-600 dark:text-amber-300 font-bold'
                      : isMatchedLine
                        ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400'
                        : isCurrent
                          ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300 font-semibold'
                          : 'text-slate-400 dark:text-slate-500'
                }`}
                style={{ height: `${lineHeightPx}px` }}
              >
                {diag && (
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                )}
                <span>{lineNum}</span>
              </div>
            );
          })}
        </div>

        {/* Editor Surface (Synced Highlight + Textarea) */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          {/* Highlight Layer */}
          <pre
            ref={preRef}
            aria-hidden="true"
            className={`code-highlight pointer-events-none absolute inset-0 m-0 overflow-hidden p-4 font-mono ${
              wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
            }`}
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeightPx}px`,
              tabSize: 2,
            }}
          >
            <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
          </pre>

          {/* Interactive Textarea Layer */}
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => {
              onChange(e.target.value);
              updateCursor();
            }}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onClick={updateCursor}
            onKeyUp={updateCursor}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="محرر الكود البرمجي"
            className={`code-input relative z-10 h-full w-full resize-none border-0 bg-transparent p-4 font-mono text-transparent caret-teal-500 dark:caret-teal-300 focus:outline-none overflow-auto ${
              wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
            }`}
            style={{
              fontSize: `${fontSize}px`,
              lineHeight: `${lineHeightPx}px`,
              tabSize: 2,
            }}
          />
        </div>
      </div>
    </div>
  );
};
