import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Save,
  Wrench,
  Sun,
  Moon,
  Eye,
  ChevronDown,
  FolderOpen,
  Plus,
  X,
  WrapText,
  Minus,
  Loader2,
  Check,
  Sparkles,
  FilePlus2,
  Upload,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Timer,
  Download,
  CheckCircle2,
  Gamepad2,
  Code2,
  Search,
  Wand2,
  KeyRound,
  StickyNote,
  Lock,
  FolderCheck,
  GraduationCap,
  History,
  RotateCcw,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import JSZip from 'jszip';
import { LANGUAGES, LANGUAGE_MAP, type LanguageSpec } from './data/languages';
import {
  isBrowserGameCode,
  runInBrowser,
  runJsGameInBrowser,
  type ExecutionResult,
} from './utils/browserRunner';
import { CodeEditor } from './components/CodeEditor';
import {
  FileSidebar,
  type WorkspaceFile,
  type WorkspaceFolder,
} from './components/FileSidebar';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { LanguageIcon } from './components/LanguageIcon';
import { PinLockModal } from './components/PinLockModal';
import { ProjectNotesModal } from './components/ProjectNotesModal';
import { PolicyAgreementModal } from './components/PolicyAgreementModal';
import { CodingLearningModal } from './components/CodingLearningModal';
import { ActivityLogModal, type ActivityLogEntry } from './components/ActivityLogModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  ConsolePanel,
  type ConsoleLogEntry,
  type ConsoleTab,
  type DebugAnalysis,
} from './components/ConsolePanel';

const LOCAL_CACHE_KEY = 'polyglot_workspace_cache_v2';
const FOLDERS_CACHE_KEY = 'procode_vex_folders_v1';
const NOTES_CACHE_KEY = 'procode_vex_notes_v1';
const POLICY_STORAGE_KEY = 'procode_vex_policy_accepted_v1';
const THEME_STORAGE_KEY = 'polyglot_theme_v1';
const EYE_CARE_STORAGE_KEY = 'polyglot_eyecare_v1';

interface InstalledRequirementRecord {
  languageId: string;
  languageName: string;
  runtimeVersion: string;
  packages: string[];
  gameEngineReady: boolean;
  installedAt: string;
}

interface InstallProgressState {
  lang: LanguageSpec;
  status: 'installing' | 'done' | 'error';
  steps: string[];
  packages: string[];
  runtimeVersion?: string;
  error?: string;
}

function detectLanguageByFilename(filename: string): string {
  const lower = filename.toLowerCase();
  for (const lang of LANGUAGES) {
    if (lower.endsWith('.' + lang.ext.toLowerCase())) {
      return lang.id;
    }
  }
  return 'python';
}

function nowTimeLabel(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved ? saved === 'dark' : true;
  });
  const [eyeComfort, setEyeComfort] = useState<boolean>(() => {
    return localStorage.getItem(EYE_CARE_STORAGE_KEY) === 'true';
  });

  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [folders, setFolders] = useState<WorkspaceFolder[]>([]);
  const [projectNotes, setProjectNotes] = useState('');
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [unsavedIds, setUnsavedIds] = useState<Set<string>>(new Set());

  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileLangId, setNewFileLangId] = useState('python');
  const [newFileFolderId, setNewFileFolderId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);
  const [isEditorSearchOpen, setIsEditorSearchOpen] = useState(false);

  const [policyAccepted, setPolicyAccepted] = useState<boolean>(() => {
    return localStorage.getItem(POLICY_STORAGE_KEY) === 'true';
  });
  const [hasPasscode, setHasPasscode] = useState(false);
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [isPinSetupOpen, setIsPinSetupOpen] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [isLearningModalOpen, setIsLearningModalOpen] = useState(false);
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResettingAll, setIsResettingAll] = useState(false);
  const [isRestartingApp, setIsRestartingApp] = useState(false);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const [fontSize, setFontSize] = useState(15);
  const [wordWrap, setWordWrap] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [focusLine, setFocusLine] = useState<number | null>(null);

  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('output');
  const [consoleHeight, setConsoleHeight] = useState(175);
  const [stdin, setStdin] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);

  const [consoleEntries, setConsoleEntries] = useState<ConsoleLogEntry[]>([]);
  const [isDebugging, setIsDebugging] = useState(false);
  const [debugAnalysis, setDebugAnalysis] = useState<DebugAnalysis | null>(null);
  const [debugError, setDebugError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [interactiveConsoleEnabled, setInteractiveConsoleEnabled] = useState(false);
  const [interactiveSessionId, setInteractiveSessionId] = useState<string | null>(null);
  const [interactiveMode, setInteractiveMode] = useState<'native' | 'cloud' | null>(null);
  const [isSendingInteractiveInput, setIsSendingInteractiveInput] = useState(false);

  const [scriptTimerEnabled, setScriptTimerEnabled] = useState(false);
  const [liveElapsedMs, setLiveElapsedMs] = useState(0);
  const [lastTimedRun, setLastTimedRun] = useState<{
    durationMs: number;
    durationExactMs?: number;
    languageName: string;
  } | null>(null);

  const [installedRequirements, setInstalledRequirements] = useState<
    Record<string, InstalledRequirementRecord>
  >({});
  const [installProgress, setInstallProgress] = useState<InstallProgressState | null>(null);

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const emptyUploadRef = useRef<HTMLInputElement>(null);
  const emptyFolderUploadRef = useRef<HTMLInputElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const isResizingRef = useRef(false);
  const runStartPerfRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!installProgress || installProgress.status !== 'done') return;
    const t = setTimeout(() => setInstallProgress(null), 5000);
    return () => clearTimeout(t);
  }, [installProgress]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(EYE_CARE_STORAGE_KEY, String(eyeComfort));
  }, [eyeComfort]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (data && data.source === 'polyglot-preview') {
        setConsoleEntries((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random()}`,
            kind: data.type === 'error' ? 'error' : 'output',
            text: String(data.text ?? ''),
            timestamp: nowTimeLabel(),
          },
        ]);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const recordActivity = useCallback(
    async (
      category: ActivityLogEntry['category'],
      titleAr: string,
      detailsAr: string,
      scriptName?: string,
      languageId?: string
    ) => {
      try {
        const res = await fetch('/api/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, titleAr, detailsAr, scriptName, languageId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.logs)) {
            setActivityLogs(data.logs as ActivityLogEntry[]);
          }
        }
      } catch {
        // ignore log network error
      }
    },
    []
  );

  // Load full project (files, folders, notes, passcode lock), activity logs & installed language requirements
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [projRes, reqRes, logsRes] = await Promise.all([
          fetch('/api/project'),
          fetch('/api/requirements').catch(() => null),
          fetch('/api/logs').catch(() => null),
        ]);
        if (reqRes && reqRes.ok) {
          const reqData = await reqRes.json();
          if (active && reqData.installed && typeof reqData.installed === 'object') {
            setInstalledRequirements(reqData.installed as Record<string, InstalledRequirementRecord>);
          }
        }
        if (logsRes && logsRes.ok) {
          const logsData = await logsRes.json();
          if (active && Array.isArray(logsData.logs)) {
            setActivityLogs(logsData.logs as ActivityLogEntry[]);
          }
        }
        if (!projRes.ok) throw new Error('Failed to load project');
        const data = await projRes.json();
        if (!active) return;
        const loaded: WorkspaceFile[] = Array.isArray(data.files) ? data.files : [];
        const loadedFolders: WorkspaceFolder[] = Array.isArray(data.folders) ? data.folders : [];
        const loadedNotes = typeof data.notes === 'string' ? data.notes : '';
        const lockedFlag = Boolean(data.hasPasscode);

        setFiles(loaded);
        setFolders(loadedFolders);
        setProjectNotes(loadedNotes);
        setHasPasscode(lockedFlag);
        if (lockedFlag) {
          setIsAppLocked(true);
        }
        setOpenTabIds(loaded.slice(0, 4).map((f) => f.id));
        setActiveFileId(loaded[0]?.id ?? null);
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(loaded));
        localStorage.setItem(FOLDERS_CACHE_KEY, JSON.stringify(loadedFolders));
        localStorage.setItem(NOTES_CACHE_KEY, loadedNotes);
        return;
      } catch {
        // Fallback to local cache
      }

      const cached = localStorage.getItem(LOCAL_CACHE_KEY);
      const cachedFolders = localStorage.getItem(FOLDERS_CACHE_KEY);
      const cachedNotes = localStorage.getItem(NOTES_CACHE_KEY);
      if (cached && active) {
        try {
          const parsed = JSON.parse(cached) as WorkspaceFile[];
          setFiles(parsed);
          setOpenTabIds(parsed.slice(0, 4).map((f) => f.id));
          setActiveFileId(parsed[0]?.id ?? null);
        } catch {
          // ignore
        }
      }
      if (cachedFolders && active) {
        try {
          setFolders(JSON.parse(cachedFolders) as WorkspaceFolder[]);
        } catch {
          // ignore
        }
      }
      if (cachedNotes && active) {
        setProjectNotes(cachedNotes);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Live Script Execution Timer Ticker
  useEffect(() => {
    if (!isRunning) {
      runStartPerfRef.current = null;
      return;
    }
    const start = performance.now();
    runStartPerfRef.current = start;
    setLiveElapsedMs(0);
    const interval = setInterval(() => {
      if (runStartPerfRef.current !== null) {
        setLiveElapsedMs(performance.now() - runStartPerfRef.current);
      }
    }, 45);
    return () => clearInterval(interval);
  }, [isRunning]);

  const activeFile = useMemo(
    () => (activeFileId ? files.find((f) => f.id === activeFileId) ?? null : null),
    [files, activeFileId]
  );

  const activeLanguage: LanguageSpec = useMemo(() => {
    if (activeFile && LANGUAGE_MAP[activeFile.languageId]) {
      return LANGUAGE_MAP[activeFile.languageId];
    }
    return LANGUAGES[0];
  }, [activeFile]);

  const activeCode = activeFile?.content ?? '';

  useEffect(() => {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    localStorage.setItem(FOLDERS_CACHE_KEY, JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem(NOTES_CACHE_KEY, projectNotes);
  }, [projectNotes]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const nextHeight = rect.bottom - e.clientY;
      setConsoleHeight(Math.max(120, Math.min(rect.height - 160, nextHeight)));
    };
    const onUp = () => {
      isResizingRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleCodeChange = (nextCode: string) => {
    if (!activeFile) return;
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFile.id ? { ...f, content: nextCode } : f))
    );
    setUnsavedIds((prev) => {
      const next = new Set(prev);
      next.add(activeFile.id);
      return next;
    });
  };

  const handleSaveProject = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/project/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files,
          folders,
          notes: projectNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر حفظ المشروع');
      }
      if (Array.isArray(data.files)) setFiles(data.files);
      if (Array.isArray(data.folders)) setFolders(data.folders);
      setUnsavedIds(new Set());
      void recordActivity(
        'app',
        'حفظ المشروع بالكامل',
        `تم حفظ ${files.length} سكربت و${folders.length} مجلد في ملف المشروع.`
      );
      showToast('تم حفظ المشروع بالكامل بنجاح');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر حفظ المشروع';
      showToast(msg);
    } finally {
      setIsSaving(false);
    }
  }, [files, folders, projectNotes, recordActivity, showToast]);

  // Global Ctrl+S (Save Project) and Ctrl+F (Search inside script)
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!isAppLocked) {
          void handleSaveProject();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (activeFile && !isAppLocked) {
          e.preventDefault();
          setIsEditorSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [activeFile, handleSaveProject, isAppLocked]);

  const closeInteractiveStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      closeInteractiveStream();
    };
  }, [closeInteractiveStream]);

  const handleStopInteractiveSession = useCallback(async () => {
    const sid = interactiveSessionId;
    closeInteractiveStream();
    setInteractiveSessionId(null);
    setInteractiveMode(null);
    setIsRunning(false);
    if (sid) {
      await fetch(`/api/interactive/stop/${encodeURIComponent(sid)}`, { method: 'POST' }).catch(() => {});
    }
  }, [interactiveSessionId, closeInteractiveStream]);

  const handleSendInteractiveInput = useCallback(
    async (line: string) => {
      if (!interactiveSessionId) return;
      setIsSendingInteractiveInput(true);

      // Echo user typed input cleanly in the live console output
      setExecutionResult((prev) =>
        prev
          ? { ...prev, stdout: prev.stdout + line + '\n' }
          : {
              stdout: line + '\n',
              stderr: '',
              exitCode: 0,
              durationMs: 0,
              runtimeType: interactiveMode === 'cloud' ? 'cloud' : 'native',
              diagnostics: [],
            }
      );

      try {
        const res = await fetch(`/api/interactive/input/${encodeURIComponent(interactiveSessionId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: line }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'تعذر إرسال الإدخال');
        }

        if (data.mode === 'cloud') {
          setExecutionResult((prev) => ({
            stdout: (prev?.stdout ?? '') + (data.deltaStdout ?? ''),
            stderr: data.stderr ?? '',
            exitCode: data.exitCode ?? 0,
            durationMs: prev?.durationMs ?? 0,
            runtimeType: 'cloud',
            diagnostics: Array.isArray(data.diagnostics) ? data.diagnostics : [],
          }));
          if (data.finished) {
            setInteractiveSessionId(null);
            setInteractiveMode(null);
            setIsRunning(false);
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'تعذر إرسال الإدخال';
        setExecutionError(msg);
        setInteractiveSessionId(null);
        setInteractiveMode(null);
        setIsRunning(false);
      } finally {
        setIsSendingInteractiveInput(false);
      }
    },
    [interactiveSessionId, interactiveMode]
  );

  const handleExecuteCode = useCallback(
    async (overrideCode?: string, forceInteractive = false) => {
      if (!activeFile) return;
      if (isRunning && interactiveSessionId) {
        await handleStopInteractiveSession();
      } else if (isRunning) {
        return;
      }

      const codeToRun = overrideCode ?? activeFile.content;
      const clientRunStart = performance.now();
      setIsRunning(true);
      setIsConsoleCollapsed(false);
      setExecutionError(null);
      setDebugAnalysis(null);
      setDebugError(null);

      // Automatically ensure all required libraries for this language are provisioned before execution
      if (!installedRequirements[activeLanguage.id]) {
        fetch('/api/requirements/install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            languageId: activeLanguage.id,
            languageName: activeLanguage.name,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.installed) {
              setInstalledRequirements(d.installed as Record<string, InstalledRequirementRecord>);
            }
          })
          .catch(() => {});
      }

      void recordActivity(
        'script',
        `تشغيل سكربت (${activeLanguage.name})`,
        `تم تشغيل الملف ${activeFile.name}`,
        activeFile.name,
        activeLanguage.id
      );

      if (activeLanguage.runtime === 'browser') {
        const res = runInBrowser(activeLanguage.id, codeToRun, stdin);
        const exact = res.durationExactMs ?? Number((performance.now() - clientRunStart).toFixed(2));
        setExecutionResult(res);
        setLastTimedRun({
          durationMs: res.durationMs,
          durationExactMs: exact,
          languageName: activeLanguage.name,
        });
        if (res.previewHtml) {
          setConsoleTab('preview');
        } else {
          setConsoleTab('output');
        }
        setIsRunning(false);
        return;
      }

      // Run JavaScript DOM / Canvas 2D / Game scripts directly in Game & Preview viewport
      if (isBrowserGameCode(activeLanguage.id, codeToRun)) {
        const res = runJsGameInBrowser(codeToRun);
        setExecutionResult(res);
        setLastTimedRun({
          durationMs: res.durationMs,
          durationExactMs: res.durationExactMs,
          languageName: activeLanguage.name,
        });
        setConsoleTab('preview');
        setIsRunning(false);
        return;
      }

      setConsoleTab('output');

      // Use Live Interactive Mode when enabled
      if (interactiveConsoleEnabled || forceInteractive) {
        closeInteractiveStream();
        const startedAt = Date.now();
        try {
          const res = await fetch('/api/interactive/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              languageId: activeLanguage.id,
              languageName: activeLanguage.name,
              code: codeToRun,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'تعذر بدء الجلسة التفاعلية');
          }

          if (data.compiled === false) {
            setExecutionResult({
              stdout: '',
              stderr: data.stderr ?? '',
              exitCode: data.exitCode ?? 1,
              durationMs: Date.now() - startedAt,
              runtimeType: 'native',
              diagnostics: Array.isArray(data.diagnostics) ? data.diagnostics : [],
            });
            setIsRunning(false);
            return;
          }

          if (data.mode === 'native') {
            setInteractiveSessionId(data.sessionId);
            setInteractiveMode('native');
            setExecutionResult({
              stdout: '',
              stderr: '',
              exitCode: 0,
              durationMs: 0,
              runtimeType: 'native',
              diagnostics: [],
            });

            const es = new EventSource(`/api/interactive/stream/${encodeURIComponent(data.sessionId)}`);
            eventSourceRef.current = es;

            es.addEventListener('stdout', (ev) => {
              const parsed = JSON.parse((ev as MessageEvent).data);
              setExecutionResult((prev) =>
                prev
                  ? { ...prev, stdout: prev.stdout + String(parsed.data ?? '') }
                  : null
              );
            });

            es.addEventListener('stderr', (ev) => {
              const parsed = JSON.parse((ev as MessageEvent).data);
              setExecutionResult((prev) =>
                prev
                  ? { ...prev, stderr: prev.stderr + String(parsed.data ?? '') }
                  : null
              );
            });

            es.addEventListener('exit', (ev) => {
              const parsed = JSON.parse((ev as MessageEvent).data);
              es.close();
              eventSourceRef.current = null;
              setInteractiveSessionId(null);
              setInteractiveMode(null);
              setIsRunning(false);
              const totalExact = Number((performance.now() - clientRunStart).toFixed(2));
              setLastTimedRun({
                durationMs: Math.round(totalExact),
                durationExactMs: totalExact,
                languageName: activeLanguage.name,
              });
              setExecutionResult((prev) =>
                prev
                  ? {
                      ...prev,
                      exitCode: typeof parsed.exitCode === 'number' ? parsed.exitCode : 0,
                      durationMs: Math.round(totalExact),
                      durationExactMs: totalExact,
                    }
                  : null
              );
            });

            es.onerror = () => {
              es.close();
              eventSourceRef.current = null;
              setInteractiveSessionId(null);
              setInteractiveMode(null);
              setIsRunning(false);
            };
            return;
          }

          // Cloud interactive mode
          const cloudStartMs = Number((performance.now() - clientRunStart).toFixed(2));
          setExecutionResult({
            stdout: data.stdout ?? '',
            stderr: data.stderr ?? '',
            exitCode: data.exitCode ?? 0,
            durationMs: Math.round(cloudStartMs),
            durationExactMs: cloudStartMs,
            runtimeType: 'cloud',
            diagnostics: Array.isArray(data.diagnostics) ? data.diagnostics : [],
          });

          if (!data.finished && data.waitingForInput) {
            setInteractiveSessionId(data.sessionId);
            setInteractiveMode('cloud');
          } else {
            setInteractiveSessionId(null);
            setInteractiveMode(null);
            setIsRunning(false);
            setLastTimedRun({
              durationMs: Math.round(cloudStartMs),
              durationExactMs: cloudStartMs,
              languageName: activeLanguage.name,
            });
          }
          return;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم';
          setExecutionError(msg);
          setInteractiveSessionId(null);
          setInteractiveMode(null);
          setIsRunning(false);
          return;
        }
      }

      try {
        const res = await fetch('/api/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            languageId: activeLanguage.id,
            languageName: activeLanguage.name,
            code: codeToRun,
            stdin,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'فشل تنفيذ السكريبت');
        }
        const resultData = data as ExecutionResult;
        setExecutionResult(resultData);
        const clientExact = Number((performance.now() - clientRunStart).toFixed(2));
        setLastTimedRun({
          durationMs: resultData.durationMs ?? Math.round(clientExact),
          durationExactMs: resultData.durationExactMs ?? clientExact,
          languageName: activeLanguage.name,
        });
        if (resultData.previewHtml) {
          setConsoleTab('preview');
        }
        if (resultData.stdout) {
          setConsoleEntries((prev) => [
            ...prev,
            {
              id: `${Date.now()}-run`,
              kind: 'info',
              text: `[${activeLanguage.name}] Run exited (${resultData.exitCode}) in ${resultData.durationMs}ms`,
              timestamp: nowTimeLabel(),
            },
          ]);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم';
        setExecutionError(msg);
      } finally {
        setIsRunning(false);
      }
    },
    [
      activeFile,
      activeLanguage,
      closeInteractiveStream,
      handleStopInteractiveSession,
      installedRequirements,
      interactiveConsoleEnabled,
      interactiveSessionId,
      isRunning,
      recordActivity,
      stdin,
    ]
  );

  const handleRunDebug = useCallback(async () => {
    if (!activeFile || isDebugging) return;
    setIsDebugging(true);
    setIsConsoleCollapsed(false);
    setDebugError(null);
    setConsoleTab('debug');

    try {
      const res = await fetch('/api/debug', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageId: activeLanguage.id,
          languageName: activeLanguage.name,
          code: activeFile.content,
          errorOutput: executionResult?.stderr || executionError || '',
          stdin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر تحليل الأخطاء');
      }
      setDebugAnalysis(data as DebugAnalysis);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر تحليل الأخطاء';
      setDebugError(msg);
    } finally {
      setIsDebugging(false);
    }
  }, [activeFile, activeLanguage, executionError, executionResult, isDebugging, stdin]);

  const handleApplyFix = (fixedCode: string, andRun: boolean) => {
    handleCodeChange(fixedCode);
    showToast('تم تطبيق التصحيح على المحرر');
    if (andRun) {
      void handleExecuteCode(fixedCode);
    }
  };

  const handleRunConsoleCommand = async (cmd: string) => {
    setConsoleEntries((prev) => [
      ...prev,
      {
        id: `${Date.now()}-in`,
        kind: 'input',
        text: cmd,
        timestamp: nowTimeLabel(),
      },
    ]);

    try {
      const res = await fetch('/api/console', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageId: activeLanguage.id,
          languageName: activeLanguage.name,
          command: cmd,
          currentCode: activeCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر تنفيذ الأمر');
      }
      setConsoleEntries((prev) => [
        ...prev,
        {
          id: `${Date.now()}-out`,
          kind: data.isError ? 'error' : 'output',
          text: String(data.output ?? ''),
          timestamp: nowTimeLabel(),
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر تنفيذ الأمر';
      setConsoleEntries((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          kind: 'error',
          text: msg,
          timestamp: nowTimeLabel(),
        },
      ]);
    }
  };

  const installLanguageRequirements = useCallback(
    async (lang: LanguageSpec) => {
      setInstallProgress({
        lang,
        status: 'installing',
        steps: [
          `جاري فحص وتنزيل متطلبات بيئة ${lang.name} (${lang.nameAr})...`,
          'جاري تجهيز مكتبات السكربتات ومحرك تشغيل الألعاب...',
        ],
        packages: [],
      });

      try {
        const res = await fetch('/api/requirements/install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            languageId: lang.id,
            languageName: lang.name,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'تعذر تنزيل متطلبات اللغة');
        }
        if (data.installed && typeof data.installed === 'object') {
          setInstalledRequirements(data.installed as Record<string, InstalledRequirementRecord>);
        }
        const record = data.record as InstalledRequirementRecord | undefined;
        setInstallProgress({
          lang,
          status: 'done',
          steps: Array.isArray(data.steps) ? data.steps : ['تم تنزيل المتطلبات ومحرك الألعاب بنجاح'],
          packages: record?.packages ?? [],
          runtimeVersion: record?.runtimeVersion,
        });
        showToast(`تم تنزيل متطلبات ${lang.name} ومحرك الألعاب بنجاح`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'تعذر تنزيل المتطلبات';
        setInstallProgress({
          lang,
          status: 'error',
          steps: [],
          packages: [],
          error: msg,
        });
      }
    },
    [showToast]
  );

  const handleSelectLanguage = async (lang: LanguageSpec) => {
    void installLanguageRequirements(lang);

    // If no file exists yet, open New File modal pre-selected to this language (with empty editor)
    if (!activeFile) {
      setNewFileLangId(lang.id);
      setNewFileName(`main.${lang.ext}`);
      setIsNewFileModalOpen(true);
      return;
    }

    const baseName = activeFile.name.includes('.')
      ? activeFile.name.slice(0, activeFile.name.lastIndexOf('.'))
      : activeFile.name;
    const nextName = `${baseName}.${lang.ext}`;

    setFiles((prev) =>
      prev.map((f) =>
        f.id === activeFile.id
          ? { ...f, languageId: lang.id, name: nextName }
          : f
      )
    );
    setUnsavedIds((prev) => new Set(prev).add(activeFile.id));
    setExecutionResult(null);
    setExecutionError(null);
    setDebugAnalysis(null);
  };

  const handleSelectFile = (file: WorkspaceFile) => {
    setActiveFileId(file.id);
    setOpenTabIds((prev) => (prev.includes(file.id) ? prev : [...prev, file.id]));
    setMobileSidebarOpen(false);
    setExecutionResult(null);
    setExecutionError(null);
    setDebugAnalysis(null);
  };

  const handleCloseTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextTabs = openTabIds.filter((t) => t !== id);
    setOpenTabIds(nextTabs);
    if (activeFileId === id) {
      setActiveFileId(nextTabs[nextTabs.length - 1] ?? null);
    }
  };

  const handleSelectFileAndLine = (file: WorkspaceFile, lineNumber: number) => {
    handleSelectFile(file);
    setFocusLine(null);
    requestAnimationFrame(() => setFocusLine(lineNumber));
  };

  const handleCreatePracticeScript = async (lang: LanguageSpec, exerciseTitle: string) => {
    const baseSafe = `practice_${lang.id}_${Date.now().toString().slice(-4)}.${lang.ext}`;
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: baseSafe,
          languageId: lang.id,
          content: '',
          folderId: null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إنشاء ملف التدريب');
      const created: WorkspaceFile = data.file;
      setFiles(data.files);
      setOpenTabIds((prev) => [...prev, created.id]);
      setActiveFileId(created.id);
      if (!installedRequirements[lang.id]) {
        void installLanguageRequirements(lang);
      }
      void recordActivity(
        'learning',
        `بدء تدريب عملي: ${exerciseTitle}`,
        `تم إنشاء ملف تدريب فارغ بلغة ${lang.name}`,
        created.name,
        lang.id
      );
      showToast(`تم إنشاء ملف التدريب ${created.name} (${exerciseTitle})`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر إنشاء ملف التدريب');
    }
  };

  const handleCreateNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    const lang = LANGUAGE_MAP[newFileLangId] ?? LANGUAGES[0];
    const cleanName = newFileName.trim() || `script_${files.length + 1}.${lang.ext}`;
    const finalName = cleanName.includes('.') ? cleanName : `${cleanName}.${lang.ext}`;

    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: finalName,
          languageId: lang.id,
          content: '',
          folderId: newFileFolderId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إنشاء الملف');
      const created: WorkspaceFile = data.file;
      setFiles(data.files);
      setOpenTabIds((prev) => [...prev, created.id]);
      setActiveFileId(created.id);
      setIsNewFileModalOpen(false);
      setNewFileName('');
      setNewFileFolderId(null);
      if (!installedRequirements[lang.id]) {
        void installLanguageRequirements(lang);
      }
      void recordActivity(
        'script',
        `إنشاء سكربت جديد`,
        `تم إنشاء ${created.name} بلغة ${lang.name}`,
        created.name,
        lang.id
      );
      showToast(`تم إنشاء ${created.name}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر إنشاء الملف');
    }
  };

  const handleDeleteFile = async (id: string) => {
    try {
      const res = await fetch(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر حذف الملف');
      const remaining: WorkspaceFile[] = data.files;
      setFiles(remaining);
      const nextTabs = openTabIds.filter((t) => t !== id);
      setOpenTabIds(nextTabs);
      if (activeFileId === id) {
        setActiveFileId(nextTabs[0] ?? remaining[0]?.id ?? null);
      }
      if (remaining.length === 0) {
        setExecutionResult(null);
        setExecutionError(null);
        setDebugAnalysis(null);
      }
      showToast('تم حذف السكربت');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر حذف الملف');
    }
  };

  const handleRenameFile = async (id: string, newName: string) => {
    const target = files.find((f) => f.id === id);
    if (!target) return;
    const detectedLang = detectLanguageByFilename(newName);
    const updated = { ...target, name: newName, languageId: detectedLang };
    setFiles((prev) => prev.map((f) => (f.id === id ? updated : f)));
    try {
      await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      showToast(`تمت إعادة التسمية إلى ${newName}`);
    } catch {
      // ignore offline
    }
  };

  const handleMoveFile = async (fileId: string, folderId: string | null) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, folderId } : f))
    );
    try {
      const res = await fetch('/api/files/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, folderId }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.files)) {
        setFiles(data.files);
      }
      const targetFolder = folders.find((fld) => fld.id === folderId);
      showToast(
        targetFolder
          ? `تم نقل السكربت إلى مجلد ${targetFolder.name}`
          : 'تم إخراج السكربت إلى الجذر'
      );
    } catch {
      // keep optimistic update
    }
  };

  const handleCreateFolder = async (name: string) => {
    try {
      const res = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إنشاء المجلد');
      setFolders(data.folders);
      showToast(`تم إنشاء مجلد ${name}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر إنشاء المجلد');
    }
  };

  const handleRenameFolder = async (id: string, newName: string) => {
    try {
      const res = await fetch('/api/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: newName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تعديل المجلد');
      setFolders(data.folders);
      showToast(`تمت إعادة تسمية المجلد إلى ${newName}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر تعديل المجلد');
    }
  };

  const handleDeleteFolder = async (id: string) => {
    try {
      const res = await fetch(`/api/folders/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر حذف المجلد');
      setFolders(data.folders);
      setFiles(data.files);
      showToast('تم حذف المجلد ونقل سكربتاته إلى الجذر');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر حذف المجلد');
    }
  };

  // Supports multi-file selection, whole local folder upload (webkitRelativePath), and .zip project archives
  const handleUploadFiles = async (fileList: FileList) => {
    const incomingFiles: Array<{
      id: string;
      name: string;
      languageId: string;
      content: string;
      folderId: string | null;
    }> = [];
    const folderNameToId = new Map<string, string>();
    const newFolders: WorkspaceFolder[] = [];
    let importedNotes: string | undefined;

    for (const f of folders) {
      folderNameToId.set(f.name, f.id);
    }

    const ensureFolderByPath = (folderName: string): string => {
      const existing = folderNameToId.get(folderName);
      if (existing) return existing;
      const newId = crypto.randomUUID();
      folderNameToId.set(folderName, newId);
      newFolders.push({
        id: newId,
        name: folderName,
        parentId: null,
        createdAt: new Date().toISOString(),
      });
      return newId;
    };

    for (const file of Array.from(fileList)) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          for (const [entryPath, entry] of Object.entries(zip.files)) {
            if (entry.dir) continue;
            if (entryPath.includes('node_modules/') || entryPath.includes('/.git/')) continue;
            if (entryPath.endsWith('procode-vex.json')) continue;
            const content = await entry.async('string');
            if (entryPath === 'PROJECT_NOTES.md' || entryPath === 'NOTES.txt') {
              importedNotes = content;
              continue;
            }
            const parts = entryPath.split('/').filter(Boolean);
            const fileName = parts[parts.length - 1];
            const folderName = parts.length > 1 ? parts.slice(0, -1).join('/') : null;
            const folderId = folderName ? ensureFolderByPath(folderName) : null;
            incomingFiles.push({
              id: crypto.randomUUID(),
              name: fileName,
              languageId: detectLanguageByFilename(fileName),
              content,
              folderId,
            });
          }
        } catch {
          showToast(`تعذر قراءة الأرشيف ${file.name}`);
        }
        continue;
      }

      const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      if (relPath.includes('node_modules/') || relPath.includes('/.git/')) continue;
      const parts = relPath.split('/').filter(Boolean);
      const folderName = parts.length > 1 ? parts.slice(0, -1).join('/') : null;
      const folderId = folderName ? ensureFolderByPath(folderName) : null;
      const text = await file.text();
      incomingFiles.push({
        id: crypto.randomUUID(),
        name: file.name,
        languageId: detectLanguageByFilename(file.name),
        content: text,
        folderId,
      });
    }

    if (incomingFiles.length === 0) {
      showToast('لم يتم العثور على ملفات صالحة للاستيراد');
      return;
    }

    try {
      const res = await fetch('/api/files/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: incomingFiles,
          folders: newFolders,
          notes: importedNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر استيراد الملفات');
      const nextFiles: WorkspaceFile[] = data.files;
      setFiles(nextFiles);
      setFolders(data.folders ?? folders);
      if (typeof data.notes === 'string') setProjectNotes(data.notes);
      const firstAdded = incomingFiles[0];
      if (firstAdded) {
        setOpenTabIds((prev) => {
          const addedIds = incomingFiles.slice(0, 4).map((x) => x.id);
          return Array.from(new Set([...addedIds, ...prev]));
        });
        setActiveFileId(firstAdded.id);
      }
      showToast(`تم استيراد ${incomingFiles.length} سكربت بنجاح`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر استيراد الملفات');
    }
  };

  const handleDownloadActive = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`تم تنزيل ${activeFile.name}`);
  };

  const handleDownloadProjectZip = async () => {
    const zip = new JSZip();
    const folderLookup = new Map(folders.map((f) => [f.id, f.name]));

    for (const fld of folders) {
      zip.folder(fld.name);
    }

    for (const file of files) {
      const folderName = file.folderId ? folderLookup.get(file.folderId) : null;
      const targetPath = folderName ? `${folderName}/${file.name}` : file.name;
      zip.file(targetPath, file.content);
    }

    if (projectNotes.trim()) {
      zip.file('PROJECT_NOTES.md', projectNotes);
    }

    zip.file(
      'procode-vex.json',
      JSON.stringify(
        {
          app: 'ProCode Vex',
          exportedAt: new Date().toISOString(),
          foldersCount: folders.length,
          scriptsCount: files.length,
        },
        null,
        2
      )
    );

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ProCode-Vex-Project.zip';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`تم تنزيل المشروع كاملاً (${files.length} سكربت)`);
  };

  // Bonus Button: Smart Auto-Format Active Script
  const handleFormatCode = () => {
    if (!activeFile) return;
    const raw = activeFile.content;
    if (!raw.trim()) return;

    let formatted = raw;
    if (activeLanguage.id === 'json') {
      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2) + '\n';
      } catch {
        showToast('تعذر تنسيق JSON: تأكد من صحة الصياغة أولاً');
        return;
      }
    } else {
      const braceLangs = new Set([
        'javascript',
        'typescript',
        'c',
        'cpp',
        'csharp',
        'java',
        'go',
        'rust',
        'php',
        'css',
        'swift',
        'kotlin',
        'dart',
      ]);
      const cleanedLines = raw.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/g, ''));

      if (braceLangs.has(activeLanguage.id)) {
        let indent = 0;
        const out: string[] = [];
        for (const line of cleanedLines) {
          const trimmed = line.trim();
          if (!trimmed) {
            if (out[out.length - 1] !== '') out.push('');
            continue;
          }
          if (trimmed.startsWith('}') || trimmed.startsWith(']') || trimmed.startsWith(')')) {
            indent = Math.max(0, indent - 1);
          }
          out.push('  '.repeat(indent) + trimmed);
          const opens = (trimmed.match(/\{/g) ?? []).length;
          const closes = (trimmed.match(/\}/g) ?? []).length;
          if (opens > closes && !trimmed.startsWith('}')) {
            indent += opens - closes;
          } else if (opens > closes && trimmed.startsWith('}')) {
            indent += opens - closes;
          }
        }
        formatted = out.join('\n').trimEnd() + '\n';
      } else {
        formatted = cleanedLines
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .trimEnd() + '\n';
      }
    }

    handleCodeChange(formatted);
    showToast('تم تنسيق الكود تلقائياً');
  };

  const handleSavePasscode = async (pin: string | null) => {
    const res = await fetch('/api/project/passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: pin }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'تعذر حفظ الباسورد');
    const nextHas = Boolean(data.hasPasscode);
    setHasPasscode(nextHas);
    showToast(nextHas ? 'تم تعيين باسورد التطبيق بنجاح' : 'تم إلغاء باسورد التطبيق');
  };

  const handleVerifyUnlock = async (pin: string): Promise<boolean> => {
    const res = await fetch('/api/project/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: pin }),
    });
    const data = await res.json();
    if (data.valid) {
      setIsAppLocked(false);
      showToast('تم فتح ProCode Vex');
      return true;
    }
    return false;
  };

  const handleSaveNotes = async (nextNotes: string) => {
    setProjectNotes(nextNotes);
    const res = await fetch('/api/project/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: nextNotes }),
    });
    if (!res.ok) throw new Error('تعذر حفظ الملاحظات');
    showToast('تم حفظ ملاحظات المشروع');
  };

  const handleSoftRestartApp = async () => {
    setContextMenu(null);
    setIsRestartingApp(true);
    try {
      // Save current project state so ZERO existing data is deleted on restart
      await fetch('/api/project/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files,
          folders,
          notes: projectNotes,
        }),
      });
      await recordActivity(
        'app',
        'إعادة تشغيل البرنامج',
        'تمت إعادة تشغيل ProCode Vex مع الاحتفاظ بكافة الملفات والمعلومات.'
      );
    } catch {
      // ignore network error; local state already saved
    }
    setTimeout(() => {
      window.location.reload();
    }, 650);
  };

  const handleFullSystemReset = async () => {
    setIsResettingAll(true);
    try {
      const res = await fetch('/api/project/reset', { method: 'POST' });
      if (!res.ok) throw new Error('تعذر تفريغ النظام');
      localStorage.removeItem(LOCAL_CACHE_KEY);
      localStorage.removeItem(FOLDERS_CACHE_KEY);
      localStorage.removeItem(NOTES_CACHE_KEY);
      setFiles([]);
      setFolders([]);
      setProjectNotes('');
      setOpenTabIds([]);
      setActiveFileId(null);
      setUnsavedIds(new Set());
      setConsoleEntries([]);
      setExecutionResult(null);
      setExecutionError(null);
      setDebugAnalysis(null);
      setLastTimedRun(null);
      setStdin('');
      setHasPasscode(false);
      setIsAppLocked(false);
      setActivityLogs([]);
      setIsResetConfirmOpen(false);
      showToast('تم حذف كل شيء وتفريغ النظام بالكامل');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'تعذر تفريغ النظام');
    } finally {
      setIsResettingAll(false);
    }
  };

  const openAppContextMenu = (x: number, y: number) => {
    const menuWidth = 248;
    const menuHeight = 320;
    const safeX = Math.max(12, Math.min(x, window.innerWidth - menuWidth - 12));
    const safeY = Math.max(12, Math.min(y, window.innerHeight - menuHeight - 12));
    setContextMenu({ x: safeX, y: safeY });
  };

  const handleWorkspacePointerAction = (e: React.MouseEvent<HTMLDivElement>, isRightClick: boolean) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // Never trigger inside the script editor zone or inside context menu / modals
    if (target.closest('.code-editor-zone, .context-menu-popup, [role="dialog"]')) {
      return;
    }
    if (!isRightClick) {
      // On left click, only open menu when clicking non-interactive empty space (not buttons, inputs, tabs, file rows)
      if (
        target.closest(
          'button, a, input, textarea, select, label, [role="button"], pre, code, table, iframe'
        )
      ) {
        if (contextMenu) setContextMenu(null);
        return;
      }
      if (window.getSelection()?.toString()) return;
    } else {
      e.preventDefault();
    }
    openAppContextMenu(e.clientX, e.clientY);
  };

  const combinedDiagnostics = useMemo(() => {
    if (executionResult?.diagnostics?.length) return executionResult.diagnostics;
    if (debugAnalysis?.issues?.length) {
      return debugAnalysis.issues.map((i) => ({
        line: i.line,
        severity: i.severity,
        message: i.titleAr,
        messageAr: i.explanationAr,
      }));
    }
    return [];
  }, [executionResult, debugAnalysis]);

  const openTabs = useMemo(
    () => openTabIds.map((id) => files.find((f) => f.id === id)).filter(Boolean) as WorkspaceFile[],
    [openTabIds, files]
  );

  const lineCount = useMemo(() => (activeFile ? activeCode.split('\n').length : 0), [activeFile, activeCode]);

  const installedLangIds = useMemo(
    () => new Set(Object.keys(installedRequirements)),
    [installedRequirements]
  );

  return (
    <div
      onClick={(e) => handleWorkspacePointerAction(e, false)}
      onContextMenu={(e) => handleWorkspacePointerAction(e, true)}
      className={`relative flex h-screen w-screen flex-col overflow-hidden bg-gradient-to-br from-[#F3ECFF] via-[#F7F3FF] to-[#EAE0FF] text-slate-900 dark:from-[#2A0E57] dark:via-[#120726] dark:to-[#040308] dark:text-slate-100 ${
        eyeComfort ? 'eye-comfort-filter' : ''
      }`}
    >
      {/* Purple-to-Black Ambient Violet Luminance */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_12%,rgba(168,85,247,0.26),transparent_44%),radial-gradient(circle_at_15%_88%,rgba(124,58,237,0.18),transparent_48%)]"
      />

      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="relative z-10 flex h-12 shrink-0 items-center justify-between gap-8 border-b border-purple-200/80 dark:border-purple-400/20 bg-white/75 dark:bg-[#0D061B]/80 backdrop-blur-md px-5">
        {/* Zone 1: Single-line Brand Wordmark + Coding Icon */}
        <a
          href="#editor"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 via-fuchsia-500 to-teal-400 text-white shadow-[0_2px_10px_rgba(168,85,247,0.45)]">
            <Code2 className="h-4 w-4" />
          </span>
          <span
            dir="ltr"
            className="text-base font-bold tracking-tight bg-gradient-to-r from-purple-600 via-fuchsia-600 to-teal-500 dark:from-purple-200 dark:via-fuchsia-300 dark:to-teal-300 bg-clip-text text-transparent"
          >
            ProCode Vex
          </span>
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setIsLanguageModalOpen(true)}
            className="hover:text-teal-600 dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
          >
            دليل 70 لغة
          </button>
          <button
            type="button"
            onClick={() => {
              setConsoleTab('output');
              setIsConsoleCollapsed(false);
            }}
            className="hover:text-teal-600 dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
          >
            النتائج
          </button>
          <button
            type="button"
            onClick={() => {
              setConsoleTab('console');
              setIsConsoleCollapsed(false);
            }}
            className="hover:text-teal-600 dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
          >
            وحدة التحكم
          </button>
          <button
            type="button"
            onClick={() => {
              setConsoleTab('debug');
              setIsConsoleCollapsed(false);
              if (activeFile) void handleRunDebug();
            }}
            className="hover:text-teal-600 dark:hover:text-teal-300 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
          >
            تصحيح الأخطاء
          </button>
        </nav>

        {/* Zone 3: 1 Glossy Primary CTA Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!activeFile) {
                setIsNewFileModalOpen(true);
              } else {
                void handleExecuteCode();
              }
            }}
            disabled={isRunning}
            className="btn-glossy btn-glossy-emerald flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : !activeFile ? (
              <Plus className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>
              {isRunning ? 'جاري التشغيل...' : !activeFile ? 'إضافة ملف للبدء' : 'تشغيل السكريبت'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Action & Quick-Language Workspace Toolbar */}
      <div className="relative z-10 flex flex-col gap-1.5 border-b border-purple-200/80 dark:border-purple-400/20 bg-white/60 dark:bg-[#0B0619]/75 backdrop-blur-md px-4 py-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Primary Glossy Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((v) => !v)}
              className="btn-glossy btn-glossy-surface flex lg:hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <FolderOpen className="h-3.5 w-3.5 text-purple-500" />
              <span>الملفات</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title={isSidebarCollapsed ? 'إظهار قائمة الملفات' : 'إخفاء قائمة الملفات لتكبير المحرر'}
              className="btn-glossy btn-glossy-surface hidden lg:flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
            >
              {isSidebarCollapsed ? (
                <PanelRightOpen className="h-3.5 w-3.5 text-purple-400" />
              ) : (
                <PanelRightClose className="h-3.5 w-3.5 text-purple-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsLanguageModalOpen(true)}
              className="btn-glossy btn-glossy-surface flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              {activeFile ? (
                <LanguageIcon languageId={activeLanguage.id} size="sm" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-purple-500" />
              )}
              <span>{activeFile ? activeLanguage.name : 'اختر لغة'}</span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {activeFile ? activeLanguage.nameAr : '70 لغة'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProject()}
              disabled={isSaving}
              title="حفظ المشروع بالكامل في ملفه (Ctrl + S)"
              className="btn-glossy btn-glossy-sky flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-45"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : unsavedIds.size === 0 ? (
                <FolderCheck className="h-3.5 w-3.5" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>حفظ المشروع</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRunDebug()}
              disabled={isDebugging || !activeFile}
              className="btn-glossy btn-glossy-amber flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-45"
            >
              {isDebugging ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wrench className="h-3.5 w-3.5" />
              )}
              <span>{isDebugging ? 'جاري الفحص...' : 'تصحيح الأخطاء'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsEditorSearchOpen((v) => !v);
              }}
              disabled={!activeFile}
              title="البحث عن نص داخل السكربت والانتقال السريع (Ctrl + F)"
              className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-45 ${
                isEditorSearchOpen ? 'btn-glossy-sky' : 'btn-glossy-surface'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">بحث</span>
            </button>

            <button
              type="button"
              onClick={handleFormatCode}
              disabled={!activeFile}
              title="تنسيق وترتيب الكود تلقائياً"
              className="btn-glossy btn-glossy-purple flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-45"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>تنسيق الكود</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLogsModalOpen(true)}
              title="فتح سجل استخدام التطبيق والسكربتات"
              className="btn-glossy btn-glossy-surface flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <History className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden xl:inline">السجل</span>
            </button>

            <button
              type="button"
              onClick={() => setIsResetConfirmOpen(true)}
              title="حذف كل شيء وتفريغ النظام تماماً"
              className="btn-glossy btn-glossy-surface flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500 dark:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">تفريغ النظام</span>
            </button>
          </div>

          {/* Display & Eye-Care Glossy Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {toastMessage && (
              <span className="ml-1 text-xs font-semibold text-teal-600 dark:text-teal-400">
                {toastMessage}
              </span>
            )}

            <div className="hidden sm:flex items-center rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white/90 dark:bg-[#131C2E] shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                title="تصغير الخط"
                aria-label="تصغير الخط"
                className="px-2.5 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="px-2 font-mono text-[11px] tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                title="تكبير الخط"
                aria-label="تكبير الخط"
                className="px-2.5 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setWordWrap((w) => !w)}
              title="التفاف الأسطر"
              aria-label="التفاف الأسطر"
              className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                wordWrap ? 'btn-glossy-sky' : 'btn-glossy-surface'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">التفاف</span>
            </button>

            <button
              type="button"
              onClick={() => setEyeComfort((v) => !v)}
              className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                eyeComfort ? 'btn-glossy-amber' : 'btn-glossy-surface'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">راحة العين</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextExpand = !(isConsoleCollapsed && isSidebarCollapsed);
                setIsConsoleCollapsed(nextExpand);
                setIsSidebarCollapsed(nextExpand);
              }}
              title="توسيع مساحة كتابة الكود"
              className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                isConsoleCollapsed && isSidebarCollapsed ? 'btn-glossy-emerald' : 'btn-glossy-surface'
              }`}
            >
              {isConsoleCollapsed && isSidebarCollapsed ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 text-teal-500" />
              )}
              <span className="hidden sm:inline">
                {isConsoleCollapsed && isSidebarCollapsed ? 'الوضع العادي' : 'توسيع المحرر'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setScriptTimerEnabled((v) => !v);
                setIsConsoleCollapsed(false);
              }}
              title="تشغيل أو إيقاف حاسبة وقت تنفيذ السكربت"
              className={`btn-glossy flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                scriptTimerEnabled ? 'btn-glossy-emerald' : 'btn-glossy-surface'
              }`}
            >
              <Timer className={`h-3.5 w-3.5 ${scriptTimerEnabled && isRunning ? 'animate-spin' : ''}`} />
              <span>
                {scriptTimerEnabled
                  ? isRunning
                    ? `الوقت: ${(liveElapsedMs / 1000).toFixed(2)}ث`
                    : lastTimedRun
                      ? `الوقت: ${(lastTimedRun.durationExactMs ?? lastTimedRun.durationMs).toFixed(1)}ms`
                      : 'حساب وقت السكربت: مفعّل'
                  : 'حساب وقت السكربت'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
              className="btn-glossy btn-glossy-surface flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-sky-600" />
              )}
              <span className="hidden sm:inline">{darkMode ? 'نهاري' : 'ليلي'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div className="relative z-10 flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop File Explorer Sidebar */}
        {!isSidebarCollapsed && (
          <div className="hidden lg:flex w-64 shrink-0">
            <FileSidebar
              files={files}
              folders={folders}
              activeFileId={activeFile?.id ?? null}
              unsavedIds={unsavedIds}
              onSelectFile={handleSelectFile}
              onSelectFileAndLine={handleSelectFileAndLine}
              onCreateFile={(folderId = null) => {
                setNewFileLangId(activeLanguage.id);
                setNewFileFolderId(folderId);
                setIsNewFileModalOpen(true);
              }}
              onDeleteFile={(id) => void handleDeleteFile(id)}
              onRenameFile={(id, name) => void handleRenameFile(id, name)}
              onMoveFile={(fileId, folderId) => void handleMoveFile(fileId, folderId)}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={handleRenameFolder}
              onDeleteFolder={handleDeleteFolder}
              onUploadFiles={(fileList) => void handleUploadFiles(fileList)}
              onDownloadActive={handleDownloadActive}
              onDownloadProjectZip={() => void handleDownloadProjectZip()}
            />
          </div>
        )}

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden bg-slate-950/60 backdrop-blur-xs">
            <div className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0E1628]">
              <FileSidebar
                files={files}
                folders={folders}
                activeFileId={activeFile?.id ?? null}
                unsavedIds={unsavedIds}
                onSelectFile={handleSelectFile}
                onSelectFileAndLine={handleSelectFileAndLine}
                onCreateFile={(folderId = null) => {
                  setNewFileLangId(activeLanguage.id);
                  setNewFileFolderId(folderId);
                  setIsNewFileModalOpen(true);
                }}
                onDeleteFile={(id) => void handleDeleteFile(id)}
                onRenameFile={(id, name) => void handleRenameFile(id, name)}
                onMoveFile={(fileId, folderId) => void handleMoveFile(fileId, folderId)}
                onCreateFolder={handleCreateFolder}
                onRenameFolder={handleRenameFolder}
                onDeleteFolder={handleDeleteFolder}
                onUploadFiles={(fileList) => void handleUploadFiles(fileList)}
                onDownloadActive={handleDownloadActive}
                onDownloadProjectZip={() => void handleDownloadProjectZip()}
              />
            </div>
            <button
              type="button"
              aria-label="إغلاق القائمة"
              className="flex-1"
              onClick={() => setMobileSidebarOpen(false)}
            />
          </div>
        )}

        {/* Editor + Console Vertical Split */}
        <div
          id="editor"
          ref={splitContainerRef}
          className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden"
        >
          {/* Open File Tabs */}
          <div className="flex items-center justify-between border-b border-purple-200/75 dark:border-purple-400/15 bg-white/45 dark:bg-[#080512]/70 backdrop-blur-sm px-3">
            <div className="flex items-center gap-1.5 overflow-x-auto py-1.5">
              {openTabs.map((tab) => {
                const isTabActive = tab.id === activeFile?.id;
                const isDirty = unsavedIds.has(tab.id);
                return (
                  <div
                    key={tab.id}
                    onClick={() => handleSelectFile(tab)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSelectFile(tab);
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                      isTabActive
                        ? 'bg-gradient-to-b from-white to-slate-50 dark:from-[#21123D] dark:to-[#120A24] text-slate-900 dark:text-white border border-purple-300/80 dark:border-purple-400/40 font-semibold shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <LanguageIcon languageId={tab.languageId} size="sm" />
                    <span dir="ltr" className="font-mono">
                      {tab.name}
                    </span>
                    {isDirty && <span className="text-amber-500 font-bold">*</span>}
                    <button
                      type="button"
                      onClick={(e) => handleCloseTab(tab.id, e)}
                      aria-label={`إغلاق ${tab.name}`}
                      className="rounded-md p-0.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setNewFileLangId(activeLanguage.id);
                  setIsNewFileModalOpen(true);
                }}
                title="ملف جديد"
                aria-label="ملف جديد"
                className="btn-glossy btn-glossy-surface flex h-7 w-7 items-center justify-center rounded-lg"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Quiet Unboxed Metadata */}
            {activeFile && (
              <div className="hidden md:flex items-center gap-2 px-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                <span>{activeLanguage.runtimeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  سطر {cursorPos.line}، عمود {cursorPos.col}
                </span>
                <span aria-hidden="true">·</span>
                <span>{lineCount} سطر</span>
              </div>
            )}
          </div>

          {/* Code Editor Framed Area OR Empty Workspace State */}
          <div className="flex flex-1 min-h-[240px] flex-col p-2">
            {activeFile ? (
              <CodeEditor
                code={activeCode}
                prismKey={activeLanguage.prism}
                fontSize={fontSize}
                wordWrap={wordWrap}
                diagnostics={combinedDiagnostics}
                focusLine={focusLine}
                searchOpen={isEditorSearchOpen}
                onSearchOpenChange={setIsEditorSearchOpen}
                onChange={handleCodeChange}
                onRun={() => void handleExecuteCode()}
                onSave={() => void handleSaveProject()}
                onCursorChange={(line, col) => setCursorPos({ line, col })}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-sky-200/90 dark:border-sky-400/20 bg-white/80 dark:bg-[#070E1E]/80 backdrop-blur-md p-8 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_14px_38px_-12px_rgba(2,6,23,0.4)]">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-sky-500/20 border border-teal-400/35">
                  <FilePlus2 className="h-7 w-7 text-teal-600 dark:text-teal-300" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  ProCode Vex جاهز — أضف ملفك الأول
                </h2>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  لا توجد ملفات مضافة حالياً. أنشئ سكربتاً أو مجلداً جديداً أو استورد ملفات أو مجلد كامل / ZIP من جهازك.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setNewFileLangId('python');
                      setNewFileFolderId(null);
                      setIsNewFileModalOpen(true);
                    }}
                    className="btn-glossy btn-glossy-emerald flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
                  >
                    <Plus className="h-4 w-4" />
                    <span>إضافة سكربت جديد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => emptyUploadRef.current?.click()}
                    className="btn-glossy btn-glossy-sky flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
                  >
                    <Upload className="h-4 w-4" />
                    <span>استيراد ملفات / ZIP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => emptyFolderUploadRef.current?.click()}
                    className="btn-glossy btn-glossy-purple flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
                  >
                    <FolderOpen className="h-4 w-4" />
                    <span>استيراد مجلد كامل</span>
                  </button>
                  <input
                    ref={emptyUploadRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        void handleUploadFiles(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                  <input
                    ref={emptyFolderUploadRef}
                    type="file"
                    multiple
                    {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        void handleUploadFiles(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Drag Resize Handle */}
          {!isConsoleCollapsed && (
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="تغيير ارتفاع وحدة التحكم"
              onMouseDown={() => {
                isResizingRef.current = true;
              }}
              className="h-1.5 shrink-0 cursor-row-resize border-y border-slate-200/80 dark:border-purple-400/15 bg-white/50 dark:bg-[#0B172E]/80 hover:bg-teal-500/50 transition-colors"
            />
          )}

          {/* Console / Output / Preview / Debugger */}
          <div
            style={{ height: isConsoleCollapsed ? '46px' : `${consoleHeight}px` }}
            className="shrink-0 min-h-0 transition-[height] duration-150"
          >
            <ConsolePanel
              activeTab={consoleTab}
              onTabChange={setConsoleTab}
              isRunning={isRunning}
              isDebugging={isDebugging}
              executionResult={executionResult}
              executionError={executionError}
              stdin={stdin}
              onStdinChange={setStdin}
              consoleEntries={consoleEntries}
              onRunConsoleCommand={handleRunConsoleCommand}
              onClearConsole={() => setConsoleEntries([])}
              debugAnalysis={debugAnalysis}
              debugError={debugError}
              onRunDebug={() => void handleRunDebug()}
              onApplyFix={handleApplyFix}
              onJumpToLine={(line) => {
                setFocusLine(null);
                requestAnimationFrame(() => setFocusLine(line));
              }}
              languageName={`${activeLanguage.name} (${activeLanguage.nameAr})`}
              isCollapsed={isConsoleCollapsed}
              onToggleCollapse={() => setIsConsoleCollapsed((v) => !v)}
              interactiveConsoleEnabled={interactiveConsoleEnabled}
              onToggleInteractiveConsole={() => {
                setInteractiveConsoleEnabled((v) => !v);
                setIsConsoleCollapsed(false);
                setConsoleTab('output');
              }}
              isInteractiveSessionActive={Boolean(interactiveSessionId)}
              isSendingInteractiveInput={isSendingInteractiveInput}
              onSendInteractiveInput={handleSendInteractiveInput}
              onStopInteractiveSession={() => void handleStopInteractiveSession()}
              onEnableInteractiveAndRerun={() => {
                setInteractiveConsoleEnabled(true);
                void handleExecuteCode(undefined, true);
              }}
              scriptTimerEnabled={scriptTimerEnabled}
              liveElapsedMs={liveElapsedMs}
              lastTimedRun={lastTimedRun}
            />
          </div>
        </div>
      </div>

      {/* 70-Language Directory Modal */}
      <LanguageSelectorModal
        isOpen={isLanguageModalOpen}
        activeLanguageId={activeFile ? activeLanguage.id : ''}
        installedLangIds={installedLangIds}
        onClose={() => setIsLanguageModalOpen(false)}
        onSelect={(lang) => void handleSelectLanguage(lang)}
      />

      {/* Language Requirements & Game Engine Download Progress Toast/Modal */}
      {installProgress && (
        <div className="fixed bottom-5 left-5 z-50 w-full max-w-md rounded-2xl border border-purple-400/35 bg-white/95 dark:bg-[#110824]/95 p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <LanguageIcon languageId={installProgress.lang.id} size="lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {installProgress.status === 'installing'
                      ? `تنزيل متطلبات ${installProgress.lang.name}...`
                      : installProgress.status === 'done'
                        ? `تم تجهيز ${installProgress.lang.name} والألعاب`
                        : `تعذر تجهيز ${installProgress.lang.name}`}
                  </span>
                </div>
                {installProgress.runtimeVersion && (
                  <p dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {installProgress.runtimeVersion}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInstallProgress(null)}
              aria-label="إغلاق"
              className="btn-glossy btn-glossy-surface rounded-lg p-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-1.5 text-xs">
            {installProgress.status === 'installing' && (
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-300 font-medium">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span>جاري تنزيل حزم التشغيل ومحرك تشغيل الألعاب...</span>
              </div>
            )}
            {installProgress.steps.map((s, idx) => (
              <div key={idx} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                {installProgress.status === 'done' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                )}
                <span>{s}</span>
              </div>
            ))}
            {installProgress.packages.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-mono text-teal-600 dark:text-teal-300">
                <Gamepad2 className="h-3.5 w-3.5 shrink-0" />
                <span dir="ltr" className="truncate">
                  {installProgress.packages.join(' · ')}
                </span>
              </div>
            )}
            {installProgress.error && (
              <p className="text-red-600 dark:text-red-400">{installProgress.error}</p>
            )}
          </div>
        </div>
      )}

      {/* New File Creation Modal */}
      {isNewFileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="إنشاء ملف سكريبت جديد"
        >
          <form
            onSubmit={handleCreateNewFile}
            className="w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-sky-400/20 bg-white/95 dark:bg-[#0E1930]/95 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                إنشاء ملف سكريبت جديد
              </h3>
              <button
                type="button"
                onClick={() => setIsNewFileModalOpen(false)}
                className="btn-glossy btn-glossy-surface rounded-lg p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                اختر لغة البرمجة (70 لغة متاحة)
              </label>
              <div className="flex items-center gap-2.5">
                <LanguageIcon languageId={newFileLangId} size="lg" />
                <select
                  value={newFileLangId}
                  onChange={(e) => setNewFileLangId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-purple-400/20 bg-slate-50 dark:bg-[#070410] px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-purple-500 focus:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} — {l.nameAr} (.{l.ext})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                اسم الملف (اختياري)
              </label>
              <input
                type="text"
                dir="ltr"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder={`my_script.${LANGUAGE_MAP[newFileLangId]?.ext ?? 'py'}`}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070E1E] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsNewFileModalOpen(false)}
                className="btn-glossy btn-glossy-surface rounded-xl px-4 py-2 text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="btn-glossy btn-glossy-emerald rounded-xl px-4 py-2 text-xs font-semibold"
              >
                إنشاء وفتح الملف
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Workspace Floating Context Menu (Outside Script Editor) */}
      {contextMenu && (
        <div
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          className="context-menu-popup fixed z-[60] w-60 rounded-2xl border border-purple-400/40 bg-white/95 dark:bg-[#120926]/95 p-1.5 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.75)] backdrop-blur-md space-y-1"
        >
          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setIsLearningModalOpen(true);
            }}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-xs font-bold text-amber-600 dark:text-amber-300 hover:bg-amber-500/15 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 text-amber-400 shrink-0" />
              <span>التعليم البرمجي</span>
            </span>
            <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-500 dark:text-amber-300">
              تحت الصيانة
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setIsLogsModalOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-purple-500/20 transition-colors"
          >
            <History className="h-4 w-4 text-sky-400 shrink-0" />
            <span>سجل استخدام التطبيق والسكربتات</span>
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-purple-400/15" />

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setIsPinSetupOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-purple-500/20 transition-colors"
          >
            <KeyRound className="h-4 w-4 text-purple-400 shrink-0" />
            <span>{hasPasscode ? 'تعديل / وضع باسورد' : 'وضع باسورد'}</span>
          </button>

          {hasPasscode && (
            <button
              type="button"
              onClick={() => {
                setContextMenu(null);
                setIsAppLocked(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-purple-500/20 transition-colors"
            >
              <Lock className="h-4 w-4 text-rose-400 shrink-0" />
              <span>قفل التطبيق الآن</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setIsNotesModalOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-purple-500/20 transition-colors"
          >
            <StickyNote className="h-4 w-4 text-amber-400 shrink-0" />
            <span>ملاحظات المشروع</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              void handleSaveProject();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-right text-xs font-semibold text-teal-600 dark:text-teal-300 hover:bg-teal-500/15 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Save className="h-4 w-4 shrink-0" />
              <span>حفظ المشروع</span>
            </span>
            <kbd dir="ltr" className="font-mono text-[10px] opacity-75">
              Ctrl+S
            </kbd>
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-purple-400/15" />

          <button
            type="button"
            onClick={() => void handleSoftRestartApp()}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>إعادة تشغيل البرنامج</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              setIsResetConfirmOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span>حذف كل شيء (تفريغ النظام)</span>
          </button>
        </div>
      )}

      {/* Coding Learning Interactive Modal */}
      <CodingLearningModal
        isOpen={isLearningModalOpen}
        defaultLanguageId={activeLanguage.id}
        onClose={() => setIsLearningModalOpen(false)}
        onCreatePracticeScript={(lang, title) => void handleCreatePracticeScript(lang, title)}
        onPlanCreated={(lang, days, exercises) => {
          void recordActivity(
            'learning',
            `خطة تعليم ${lang.name}`,
            `تم إنشاء نظام تعليمي لمدة ${days} أيام مع ${exercises} تدريبات يومياً`,
            undefined,
            lang.id
          );
        }}
      />

      {/* App & Script Activity Log Modal */}
      <ActivityLogModal
        isOpen={isLogsModalOpen}
        logs={activityLogs}
        onClose={() => setIsLogsModalOpen(false)}
        onClearLogs={async () => {
          await fetch('/api/logs', { method: 'DELETE' });
          setActivityLogs([]);
          showToast('تم مسح سجل النشاط');
        }}
      />

      {/* Full System Wipe Confirmation Modal */}
      {isResetConfirmOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد تفريغ النظام بالكامل"
        >
          <div className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-white/95 dark:bg-[#16081B]/95 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-500 shrink-0">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  حذف كل شيء وتفريغ النظام؟
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">
                  سيتم حذف جميع السكربتات والمجلدات والملاحظات والباسورد وسجل الاستخدام ليصبح النظام فارغاً تماماً.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="btn-glossy btn-glossy-surface rounded-xl px-4 py-2 text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isResettingAll}
                onClick={() => void handleFullSystemReset()}
                className="btn-glossy rounded-xl bg-gradient-to-b from-rose-500 to-red-600 px-5 py-2 text-xs font-bold text-white shadow-lg disabled:opacity-50"
              >
                {isResettingAll ? 'جاري التفريغ...' : 'نعم، حذف كل شيء'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Soft Restart Preserving Data Overlay */}
      {isRestartingApp && (
        <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#090414]/95 text-white backdrop-blur-lg space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-teal-400 shadow-2xl">
            <RotateCcw className="h-8 w-8 animate-spin" />
          </div>
          <h2 className="text-lg font-extrabold">جاري إعادة تشغيل ProCode Vex...</h2>
          <p className="text-xs text-purple-200/80">
            تم حفظ جميع ملفاتك ومجلداتك ومعلوماتك ولن يتم حذف أي بيانات.
          </p>
        </div>
      )}

      {/* Mandatory Entry Policy Modal (Only "موافق" Button) */}
      <PolicyAgreementModal
        isOpen={!policyAccepted}
        onAccept={() => {
          localStorage.setItem(POLICY_STORAGE_KEY, 'true');
          setPolicyAccepted(true);
          void recordActivity(
            'security',
            'الموافقة على سياسات الاستخدام',
            'وافق المستخدم على سياسات وشروط استخدام ProCode Vex.'
          );
          showToast('مرحباً بك في ProCode Vex');
        }}
      />

      {/* Project Notes Modal */}
      <ProjectNotesModal
        isOpen={isNotesModalOpen}
        notes={projectNotes}
        onClose={() => setIsNotesModalOpen(false)}
        onSaveNotes={handleSaveNotes}
      />

      {/* PIN Setup Modal (1-9, 0 Keypad) */}
      <PinLockModal
        isOpen={isPinSetupOpen}
        mode="setup"
        hasExistingPasscode={hasPasscode}
        onClose={() => setIsPinSetupOpen(false)}
        onSavePasscode={handleSavePasscode}
        onVerifyUnlock={handleVerifyUnlock}
      />

      {/* Fullscreen App Lock Overlay (1-9, 0 Keypad) */}
      <PinLockModal
        isOpen={isAppLocked}
        mode="unlock"
        hasExistingPasscode={hasPasscode}
        onSavePasscode={handleSavePasscode}
        onVerifyUnlock={handleVerifyUnlock}
      />

      <OfflineIndicator />
    </div>
  );
}
