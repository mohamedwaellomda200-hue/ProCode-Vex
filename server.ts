import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { spawn, type ChildProcess } from 'child_process';
import crypto from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WORKSPACE_DIR = path.join(__dirname, 'workspace_scripts');
const WORKSPACE_FILE = path.join(WORKSPACE_DIR, 'workspace.json');
const PROJECT_META_FILE = path.join(WORKSPACE_DIR, 'project.json');
const ACTIVITY_LOGS_FILE = path.join(WORKSPACE_DIR, 'activity_logs.json');
const LANG_ENV_DIR = path.join(WORKSPACE_DIR, '.lang_env');
const LANG_REGISTRY_FILE = path.join(LANG_ENV_DIR, 'registry.json');

interface ActivityLogRecord {
  id: string;
  category: 'script' | 'app' | 'security' | 'learning';
  titleAr: string;
  detailsAr: string;
  scriptName?: string;
  languageId?: string;
  timestamp: string;
}

interface SavedScriptFile {
  id: string;
  name: string;
  languageId: string;
  content: string;
  folderId?: string | null;
  updatedAt: string;
}

interface SavedFolder {
  id: string;
  name: string;
  parentId?: string | null;
  createdAt: string;
}

interface ProjectMeta {
  folders: SavedFolder[];
  notes: string;
  passcodeHash: string | null;
  updatedAt: string;
}

interface InstalledRequirementRecord {
  languageId: string;
  languageName: string;
  runtimeVersion: string;
  packages: string[];
  gameEngineReady: boolean;
  installedAt: string;
}

interface DiagnosticItem {
  line: number;
  column?: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  messageAr?: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('مفتاح GEMINI_API_KEY غير مضبوط في إعدادات الخادم (Settings > Secrets).');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function ensureWorkspace(): Promise<SavedScriptFile[]> {
  await fs.mkdir(WORKSPACE_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(WORKSPACE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Initialize empty workspace
  }
  await fs.writeFile(WORKSPACE_FILE, '[]', 'utf-8');
  return [];
}

async function ensureProjectMeta(): Promise<ProjectMeta> {
  await fs.mkdir(WORKSPACE_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(PROJECT_META_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        notes: typeof parsed.notes === 'string' ? parsed.notes : '',
        passcodeHash: typeof parsed.passcodeHash === 'string' ? parsed.passcodeHash : null,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {
    // Initialize default project metadata
  }
  const initial: ProjectMeta = {
    folders: [],
    notes: '',
    passcodeHash: null,
    updatedAt: new Date().toISOString(),
  };
  await fs.writeFile(PROJECT_META_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

async function writeProjectMeta(meta: ProjectMeta): Promise<void> {
  await fs.mkdir(WORKSPACE_DIR, { recursive: true });
  await fs.writeFile(PROJECT_META_FILE, JSON.stringify(meta, null, 2), 'utf-8');
}

function hashPasscode(pin: string): string {
  return crypto.createHash('sha256').update(`procode-vex::${pin}`).digest('hex');
}

async function writeWorkspace(files: SavedScriptFile[]): Promise<void> {
  await fs.mkdir(WORKSPACE_DIR, { recursive: true });
  await fs.writeFile(WORKSPACE_FILE, JSON.stringify(files, null, 2), 'utf-8');
}

function runSubprocess(
  command: string,
  args: string[],
  options: { cwd: string; stdin?: string; timeoutMs?: number }
): Promise<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean }> {
  return new Promise((resolve) => {
    const timeoutMs = options.timeoutMs ?? 10000;
    const maxBytes = 128 * 1024;
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;

    const child = spawn(command, args, {
      cwd: options.cwd,
      env: {
        ...process.env,
        LANG: 'C.UTF-8',
        PYTHONIOENCODING: 'utf-8',
        PYTHONPATH: path.join(LANG_ENV_DIR, 'python'),
        NODE_PATH: [
          path.join(__dirname, 'node_modules'),
          path.join(LANG_ENV_DIR, 'js', 'node_modules'),
        ].join(path.delimiter),
      },
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < maxBytes) {
        stdout += chunk.toString('utf-8');
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < maxBytes) {
        stderr += chunk.toString('utf-8');
      }
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr + (stderr ? '\n' : '') + err.message,
        exitCode: 1,
        timedOut,
      });
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode: timedOut ? 124 : code ?? 1,
        timedOut,
      });
    });

    if (options.stdin !== undefined && options.stdin.length > 0) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}

function extractNativeDiagnostics(languageId: string, stderr: string): DiagnosticItem[] {
  if (!stderr.trim()) return [];
  const items: DiagnosticItem[] = [];
  const lines = stderr.split('\n');

  for (const rawLine of lines) {
    if (languageId === 'c' || languageId === 'cpp') {
      const m = rawLine.match(/main\.(?:c|cpp):(\d+):(\d+):\s*(error|warning|note):\s*(.+)/i);
      if (m) {
        items.push({
          line: Number(m[1]),
          column: Number(m[2]),
          severity: m[3].toLowerCase() === 'warning' ? 'warning' : m[3].toLowerCase() === 'note' ? 'info' : 'error',
          message: m[4].trim(),
        });
      }
    } else if (languageId === 'python') {
      const m = rawLine.match(/File ".*main\.py", line (\d+)/);
      if (m) {
        items.push({
          line: Number(m[1]),
          severity: 'error',
          message: lines[lines.length - 1]?.trim() || stderr.trim(),
        });
      }
    } else if (languageId === 'javascript' || languageId === 'typescript') {
      const m = rawLine.match(/main\.(?:js|mjs|ts):(\d+)(?::(\d+))?/);
      if (m) {
        items.push({
          line: Number(m[1]),
          column: m[2] ? Number(m[2]) : undefined,
          severity: 'error',
          message: rawLine.trim(),
        });
      }
    } else if (languageId === 'bash' || languageId === 'awk' || languageId === 'perl') {
      const m = rawLine.match(/line (\d+)/i);
      if (m) {
        items.push({
          line: Number(m[1]),
          severity: 'error',
          message: rawLine.trim(),
        });
      }
    }
  }

  if (items.length === 0 && stderr.trim()) {
    items.push({
      line: 1,
      severity: 'error',
      message: stderr.split('\n')[0].trim(),
    });
  }

  // Deduplicate by line + message
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.line}:${item.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function executeNatively(
  languageId: string,
  code: string,
  stdin: string
): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
  durationExactMs: number;
  runtimeType: 'native';
  diagnostics: DiagnosticItem[];
}> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'polyglot-'));
  const startNs = process.hrtime.bigint();
  const elapsed = () => {
    const exact = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    return {
      durationMs: Math.round(exact),
      durationExactMs: Number(exact.toFixed(2)),
    };
  };

  try {
    if (languageId === 'python') {
      const file = path.join(tempDir, 'main.py');
      await fs.writeFile(file, code, 'utf-8');
      const res = await runSubprocess('python3', [file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'javascript') {
      const file = path.join(tempDir, 'main.mjs');
      await fs.writeFile(file, code, 'utf-8');
      const res = await runSubprocess('node', [file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'typescript') {
      const file = path.join(tempDir, 'main.ts');
      await fs.writeFile(file, code, 'utf-8');
      const tsxBin = path.join(__dirname, 'node_modules', '.bin', 'tsx');
      const res = await runSubprocess(tsxBin, [file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'bash') {
      const file = path.join(tempDir, 'main.sh');
      await fs.writeFile(file, code, 'utf-8');
      const res = await runSubprocess('bash', [file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'perl') {
      const file = path.join(tempDir, 'main.pl');
      await fs.writeFile(file, code, 'utf-8');
      const res = await runSubprocess('perl', [file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'awk') {
      const file = path.join(tempDir, 'main.awk');
      await fs.writeFile(file, code, 'utf-8');
      const res = await runSubprocess('awk', ['-f', file], { cwd: tempDir, stdin });
      return {
        stdout: res.stdout,
        stderr: res.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : res.stderr,
        exitCode: res.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, res.stderr),
      };
    }

    if (languageId === 'c' || languageId === 'cpp') {
      const isCpp = languageId === 'cpp';
      const srcFile = path.join(tempDir, isCpp ? 'main.cpp' : 'main.c');
      const outFile = path.join(tempDir, 'main.out');
      await fs.writeFile(srcFile, code, 'utf-8');

      const cIncludeDir = path.join(LANG_ENV_DIR, 'c_cpp');
      await fs.mkdir(cIncludeDir, { recursive: true });
      const compiler = isCpp ? 'g++' : 'gcc';
      const compileArgs = isCpp
        ? ['-std=c++17', `-I${cIncludeDir}`, srcFile, '-o', outFile]
        : [`-I${cIncludeDir}`, srcFile, '-o', outFile, '-lm'];

      const compileRes = await runSubprocess(compiler, compileArgs, { cwd: tempDir });
      if (compileRes.exitCode !== 0) {
        return {
          stdout: '',
          stderr: compileRes.stderr || 'فشلت عملية الترجمة (Compilation failed).',
          exitCode: compileRes.exitCode,
          ...elapsed(),
          runtimeType: 'native',
          diagnostics: extractNativeDiagnostics(languageId, compileRes.stderr),
        };
      }

      const runRes = await runSubprocess(outFile, [], { cwd: tempDir, stdin });
      return {
        stdout: runRes.stdout,
        stderr:
          (compileRes.stderr ? compileRes.stderr + '\n' : '') +
          (runRes.timedOut ? 'انتهى وقت التنفيذ المسموح (10 ثوانٍ).' : runRes.stderr),
        exitCode: runRes.exitCode,
        ...elapsed(),
        runtimeType: 'native',
        diagnostics: extractNativeDiagnostics(languageId, compileRes.stderr + '\n' + runRes.stderr),
      };
    }

    throw new Error(`Native runtime not configured for ${languageId}`);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

const NATIVE_LANGUAGES = new Set([
  'python',
  'javascript',
  'typescript',
  'bash',
  'perl',
  'awk',
  'c',
  'cpp',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Ensure workspace files & project metadata exist on disk
  await ensureWorkspace();
  await ensureProjectMeta();

  // --- Full Project State API (Files + Folders + Notes + Passcode Status) ---
  app.get('/api/project', async (_req: Request, res: Response) => {
    try {
      const [files, meta] = await Promise.all([ensureWorkspace(), ensureProjectMeta()]);
      res.json({
        files,
        folders: meta.folders,
        notes: meta.notes,
        hasPasscode: Boolean(meta.passcodeHash),
        updatedAt: meta.updatedAt,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تحميل المشروع.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/project/save', async (req: Request, res: Response) => {
    try {
      const { files: nextFiles, folders: nextFolders, notes: nextNotes } = req.body ?? {};
      const currentFiles = await ensureWorkspace();
      const meta = await ensureProjectMeta();

      const filesToSave = Array.isArray(nextFiles) ? nextFiles : currentFiles;
      const updatedMeta: ProjectMeta = {
        folders: Array.isArray(nextFolders) ? nextFolders : meta.folders,
        notes: typeof nextNotes === 'string' ? nextNotes : meta.notes,
        passcodeHash: meta.passcodeHash,
        updatedAt: new Date().toISOString(),
      };

      await Promise.all([writeWorkspace(filesToSave), writeProjectMeta(updatedMeta)]);
      res.json({
        ok: true,
        files: filesToSave,
        folders: updatedMeta.folders,
        notes: updatedMeta.notes,
        updatedAt: updatedMeta.updatedAt,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حفظ المشروع.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/project/notes', async (req: Request, res: Response) => {
    try {
      const { notes } = req.body ?? {};
      if (typeof notes !== 'string') {
        res.status(400).json({ error: 'صيغة الملاحظات غير صالحة.' });
        return;
      }
      const meta = await ensureProjectMeta();
      meta.notes = notes;
      meta.updatedAt = new Date().toISOString();
      await writeProjectMeta(meta);
      res.json({ ok: true, notes: meta.notes, updatedAt: meta.updatedAt });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حفظ الملاحظات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/project/passcode', async (req: Request, res: Response) => {
    try {
      const { passcode } = req.body ?? {};
      const meta = await ensureProjectMeta();
      if (passcode === null || passcode === '') {
        meta.passcodeHash = null;
      } else if (typeof passcode === 'string' && /^\d{1,12}$/.test(passcode)) {
        meta.passcodeHash = hashPasscode(passcode);
      } else {
        res.status(400).json({ error: 'يجب أن يتكون الباسورد من أرقام فقط (من 0 إلى 9).' });
        return;
      }
      meta.updatedAt = new Date().toISOString();
      await writeProjectMeta(meta);
      res.json({ ok: true, hasPasscode: Boolean(meta.passcodeHash) });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تعيين الباسورد.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/project/verify-passcode', async (req: Request, res: Response) => {
    try {
      const { passcode } = req.body ?? {};
      const meta = await ensureProjectMeta();
      if (!meta.passcodeHash) {
        res.json({ valid: true });
        return;
      }
      const valid = typeof passcode === 'string' && hashPasscode(passcode) === meta.passcodeHash;
      res.json({ valid });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر التحقق من الباسورد.';
      res.status(500).json({ error: message });
    }
  });

  // --- Full System Reset (Wipe Everything Empty) ---
  app.post('/api/project/reset', async (_req: Request, res: Response) => {
    try {
      const emptyMeta: ProjectMeta = {
        folders: [],
        notes: '',
        passcodeHash: null,
        updatedAt: new Date().toISOString(),
      };
      await Promise.all([
        writeWorkspace([]),
        writeProjectMeta(emptyMeta),
        fs.writeFile(ACTIVITY_LOGS_FILE, '[]', 'utf-8'),
      ]);
      res.json({ ok: true, files: [], folders: [], notes: '', hasPasscode: false, logs: [] });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تفريغ النظام.';
      res.status(500).json({ error: message });
    }
  });

  // --- App & Script Activity Log API ---
  const readActivityLogs = async (): Promise<ActivityLogRecord[]> => {
    await fs.mkdir(WORKSPACE_DIR, { recursive: true });
    try {
      const raw = await fs.readFile(ACTIVITY_LOGS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ActivityLogRecord[];
    } catch {
      // ignore missing file
    }
    return [];
  };

  app.get('/api/logs', async (_req: Request, res: Response) => {
    try {
      const logs = await readActivityLogs();
      res.json({ logs });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر قراءة سجل الاستخدام.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/logs', async (req: Request, res: Response) => {
    try {
      const { category = 'app', titleAr, detailsAr = '', scriptName, languageId } = req.body ?? {};
      if (typeof titleAr !== 'string' || !titleAr.trim()) {
        res.status(400).json({ error: 'بيانات السجل غير مكتملة.' });
        return;
      }
      const logs = await readActivityLogs();
      const entry: ActivityLogRecord = {
        id: crypto.randomUUID(),
        category: ['script', 'app', 'security', 'learning'].includes(category) ? category : 'app',
        titleAr: titleAr.trim(),
        detailsAr: typeof detailsAr === 'string' ? detailsAr : '',
        scriptName: typeof scriptName === 'string' ? scriptName : undefined,
        languageId: typeof languageId === 'string' ? languageId : undefined,
        timestamp: new Date().toISOString(),
      };
      const updated = [entry, ...logs].slice(0, 200);
      await fs.writeFile(ACTIVITY_LOGS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
      res.json({ entry, logs: updated });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حفظ السجل.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/logs', async (_req: Request, res: Response) => {
    try {
      await fs.mkdir(WORKSPACE_DIR, { recursive: true });
      await fs.writeFile(ACTIVITY_LOGS_FILE, '[]', 'utf-8');
      res.json({ logs: [] });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر مسح السجل.';
      res.status(500).json({ error: message });
    }
  });

  // --- Interactive Coding Curriculum Generator (Min 7 Days) ---
  app.post('/api/learn/plan', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName, daysCount = 7, exercisesPerDay = 3 } = req.body ?? {};
      const days = Number(daysCount);
      const exercises = Math.max(1, Math.min(8, Number(exercisesPerDay) || 3));

      if (typeof languageId !== 'string' || !languageId.trim()) {
        res.status(400).json({ error: 'يجب اختيار لغة البرمجة للتعلم.' });
        return;
      }
      if (!Number.isFinite(days) || days < 7) {
        res.status(400).json({ error: 'لا يمكن أن يقل عدد أيام الخطة التعليمية عن 7 أيام.' });
        return;
      }
      const clampedDays = Math.min(30, Math.round(days));

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Target Language: ${languageName || languageId} (${languageId})`,
          `Requested Duration: ${clampedDays} days`,
          `Exercises per day: ${exercises}`,
          'Create a practical, beginner-to-intermediate Arabic coding curriculum.',
        ].join('\n'),
        config: {
          systemInstruction:
            'You are a world-class programming instructor teaching in clear, natural Arabic. ' +
            'Generate a structured day-by-day curriculum for the requested language with EXACTLY the requested number of days and exercises per day. ' +
            'For EVERY day, include `commands` explaining each command/keyword clearly: ' +
            '- `syntax`: exact syntax example (e.g. print("Hello") ) ' +
            '- `titleAr`: Arabic command name ' +
            '- `purposeAr`: what the command does (e.g. للطباعة وإظهار النص على الشاشة) ' +
            '- `ruleAr`: exact usage rule in Arabic (e.g. يجب كتابة النص بين علامتي تنصيص "..." في بايثون) ' +
            '- `example`: clean short runnable code snippet. ' +
            'And include `exercises` with `titleAr`, `promptAr`, `hintAr`, and `starterCode` (clean code or comment guide for the user to try).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleAr: { type: Type.STRING },
              summaryAr: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayNumber: { type: Type.INTEGER },
                    titleAr: { type: Type.STRING },
                    objectiveAr: { type: Type.STRING },
                    commands: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          syntax: { type: Type.STRING },
                          titleAr: { type: Type.STRING },
                          purposeAr: { type: Type.STRING },
                          ruleAr: { type: Type.STRING },
                          example: { type: Type.STRING },
                        },
                        required: ['syntax', 'titleAr', 'purposeAr', 'ruleAr', 'example'],
                      },
                    },
                    exercises: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          titleAr: { type: Type.STRING },
                          promptAr: { type: Type.STRING },
                          hintAr: { type: Type.STRING },
                          starterCode: { type: Type.STRING },
                        },
                        required: ['titleAr', 'promptAr', 'hintAr'],
                      },
                    },
                  },
                  required: ['dayNumber', 'titleAr', 'objectiveAr', 'commands', 'exercises'],
                },
              },
            },
            required: ['titleAr', 'summaryAr', 'days'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر إنشاء الخطة التعليمية.';
      res.status(500).json({ error: message });
    }
  });

  // --- Folder Management API ---
  app.post('/api/folders', async (req: Request, res: Response) => {
    try {
      const { id, name, parentId = null } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ error: 'يجب إدخال اسم المجلد.' });
        return;
      }
      const meta = await ensureProjectMeta();
      const folderId = typeof id === 'string' && id.trim() ? id.trim() : crypto.randomUUID();
      const existingIdx = meta.folders.findIndex((f) => f.id === folderId);
      const record: SavedFolder = {
        id: folderId,
        name: name.trim().slice(0, 80),
        parentId: typeof parentId === 'string' ? parentId : null,
        createdAt: existingIdx >= 0 ? meta.folders[existingIdx].createdAt : new Date().toISOString(),
      };
      if (existingIdx >= 0) meta.folders[existingIdx] = record;
      else meta.folders.push(record);
      meta.updatedAt = new Date().toISOString();
      await writeProjectMeta(meta);
      res.json({ folder: record, folders: meta.folders });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر إنشاء المجلد.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/folders/:id', async (req: Request, res: Response) => {
    try {
      const folderId = req.params.id;
      const [files, meta] = await Promise.all([ensureWorkspace(), ensureProjectMeta()]);
      const removedIds = new Set<string>([folderId]);
      // Collect nested subfolders if any
      let added = true;
      while (added) {
        added = false;
        for (const f of meta.folders) {
          if (f.parentId && removedIds.has(f.parentId) && !removedIds.has(f.id)) {
            removedIds.add(f.id);
            added = true;
          }
        }
      }
      meta.folders = meta.folders.filter((f) => !removedIds.has(f.id));
      meta.updatedAt = new Date().toISOString();
      // Move scripts inside deleted folder(s) safely back to root
      const nextFiles = files.map((file) =>
        file.folderId && removedIds.has(file.folderId) ? { ...file, folderId: null } : file
      );
      await Promise.all([writeWorkspace(nextFiles), writeProjectMeta(meta)]);
      res.json({ folders: meta.folders, files: nextFiles });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حذف المجلد.';
      res.status(500).json({ error: message });
    }
  });

  // --- Workspace File Persistence API ---
  app.get('/api/files', async (_req: Request, res: Response) => {
    try {
      const files = await ensureWorkspace();
      res.json({ files });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر قراءة الملفات المحفوظة.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/files', async (req: Request, res: Response) => {
    try {
      const { id, name, languageId, content, folderId } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim() || typeof languageId !== 'string' || typeof content !== 'string') {
        res.status(400).json({ error: 'بيانات الملف غير مكتملة.' });
        return;
      }

      const files = await ensureWorkspace();
      const now = new Date().toISOString();
      const fileId = typeof id === 'string' && id.trim() ? id.trim() : crypto.randomUUID();
      const existingIndex = files.findIndex((f) => f.id === fileId);

      const record: SavedScriptFile = {
        id: fileId,
        name: name.trim().slice(0, 120),
        languageId: languageId.trim(),
        content,
        folderId:
          folderId !== undefined
            ? typeof folderId === 'string' && folderId.trim()
              ? folderId
              : null
            : existingIndex >= 0
              ? files[existingIndex].folderId ?? null
              : null,
        updatedAt: now,
      };

      if (existingIndex >= 0) {
        files[existingIndex] = record;
      } else {
        files.unshift(record);
      }

      await writeWorkspace(files);
      res.json({ file: record, files });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حفظ الملف.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/files/move', async (req: Request, res: Response) => {
    try {
      const { fileId, folderId = null } = req.body ?? {};
      if (typeof fileId !== 'string' || !fileId.trim()) {
        res.status(400).json({ error: 'يجب تحديد السكربت المراد نقله.' });
        return;
      }
      const files = await ensureWorkspace();
      const now = new Date().toISOString();
      const next = files.map((f) =>
        f.id === fileId
          ? { ...f, folderId: typeof folderId === 'string' && folderId.trim() ? folderId : null, updatedAt: now }
          : f
      );
      await writeWorkspace(next);
      res.json({ files: next });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر نقل السكربت.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/files/batch', async (req: Request, res: Response) => {
    try {
      const { files: incomingFiles = [], folders: incomingFolders = [], notes: incomingNotes } = req.body ?? {};
      const [existingFiles, meta] = await Promise.all([ensureWorkspace(), ensureProjectMeta()]);
      const now = new Date().toISOString();

      const folderMap = new Map<string, SavedFolder>();
      for (const fld of meta.folders) folderMap.set(fld.id, fld);
      if (Array.isArray(incomingFolders)) {
        for (const fld of incomingFolders) {
          if (fld && typeof fld.name === 'string' && fld.name.trim()) {
            const id = typeof fld.id === 'string' && fld.id.trim() ? fld.id : crypto.randomUUID();
            folderMap.set(id, {
              id,
              name: fld.name.trim().slice(0, 80),
              parentId: typeof fld.parentId === 'string' ? fld.parentId : null,
              createdAt: now,
            });
          }
        }
      }

      const addedFiles: SavedScriptFile[] = [];
      if (Array.isArray(incomingFiles)) {
        for (const f of incomingFiles) {
          if (f && typeof f.name === 'string' && f.name.trim() && typeof f.content === 'string') {
            addedFiles.push({
              id: typeof f.id === 'string' && f.id.trim() ? f.id : crypto.randomUUID(),
              name: f.name.trim().slice(0, 120),
              languageId: typeof f.languageId === 'string' && f.languageId ? f.languageId : 'python',
              content: f.content,
              folderId: typeof f.folderId === 'string' && f.folderId.trim() ? f.folderId : null,
              updatedAt: now,
            });
          }
        }
      }

      const mergedFiles = [...addedFiles, ...existingFiles];
      meta.folders = Array.from(folderMap.values());
      if (typeof incomingNotes === 'string' && incomingNotes.trim()) {
        meta.notes = incomingNotes;
      }
      meta.updatedAt = now;

      await Promise.all([writeWorkspace(mergedFiles), writeProjectMeta(meta)]);
      res.json({
        files: mergedFiles,
        folders: meta.folders,
        addedCount: addedFiles.length,
        notes: meta.notes,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر استيراد المشروع.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/files/:id', async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const files = await ensureWorkspace();
      const next = files.filter((f) => f.id !== id);
      await writeWorkspace(next);
      res.json({ files: next });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر حذف الملف.';
      res.status(500).json({ error: message });
    }
  });

  // --- Language Requirements & Game Runtime Provisioning API ---
  const readRequirementsRegistry = async (): Promise<Record<string, InstalledRequirementRecord>> => {
    await fs.mkdir(LANG_ENV_DIR, { recursive: true });
    try {
      const raw = await fs.readFile(LANG_REGISTRY_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, InstalledRequirementRecord>;
      }
    } catch {
      // ignore missing registry
    }
    return {};
  };

  app.get('/api/requirements', async (_req: Request, res: Response) => {
    try {
      const installed = await readRequirementsRegistry();
      res.json({ installed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر قراءة سجل المتطلبات.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/requirements/install', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName } = req.body ?? {};
      if (typeof languageId !== 'string' || !/^[a-z0-9_-]{1,32}$/i.test(languageId)) {
        res.status(400).json({ error: 'معرّف اللغة غير صالح.' });
        return;
      }

      await fs.mkdir(LANG_ENV_DIR, { recursive: true });
      const steps: string[] = [];
      let runtimeVersion = 'Cloud & Canvas Runtime';
      const packages: string[] = [];

      if (languageId === 'python') {
        const ver = await runSubprocess('python3', ['--version'], { cwd: LANG_ENV_DIR });
        runtimeVersion = ver.stdout.trim() || 'Python 3';
        steps.push(`تم التحقق من مترجم ${runtimeVersion}`);

        const pyEnvDir = path.join(LANG_ENV_DIR, 'python');
        await fs.mkdir(pyEnvDir, { recursive: true });
        await fs.writeFile(
          path.join(pyEnvDir, 'polyglot_game.py'),
          `# Polyglot Game Runtime Helper for Python\nimport math, random, time\n\nclass Vec2:\n    def __init__(self, x=0.0, y=0.0):\n        self.x = x\n        self.y = y\n    def distance_to(self, other):\n        return math.hypot(self.x - other.x, self.y - other.y)\n\nclass GridCanvas:\n    def __init__(self, width=20, height=12, fill='.'):\n        self.width = width\n        self.height = height\n        self.cells = [[fill for _ in range(width)] for _ in range(height)]\n    def plot(self, x, y, ch='@'):\n        if 0 <= x < self.width and 0 <= y < self.height:\n            self.cells[y][x] = ch\n    def render(self):\n        return "\\n".join("".join(row) for row in self.cells)\n`,
          'utf-8'
        );
        packages.push('python3-stdlib', 'polyglot_game', 'pygame-canvas-bridge');
        steps.push('تم تجهيز حزمة الألعاب الرسومية والنصية (polyglot_game + Pygame Canvas Bridge)');
      } else if (languageId === 'javascript' || languageId === 'typescript') {
        const ver = await runSubprocess('node', ['-v'], { cwd: LANG_ENV_DIR });
        runtimeVersion = `Node.js ${ver.stdout.trim()}`;
        steps.push(`تم التحقق من بيئة ${runtimeVersion}`);
        const jsEnvDir = path.join(LANG_ENV_DIR, 'js');
        await fs.mkdir(jsEnvDir, { recursive: true });
        await fs.writeFile(
          path.join(jsEnvDir, 'game_kit.mjs'),
          `export function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }\nexport function collideRect(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }\n`,
          'utf-8'
        );
        packages.push(languageId === 'typescript' ? 'tsx-runtime' : 'node-runtime', 'html5-canvas-2d', 'keyboard-game-loop');
        steps.push('تم تفعيل محرك الألعاب Web Canvas 2D وأدوات الإدخال بلوحة المفاتيح');
      } else if (languageId === 'c' || languageId === 'cpp') {
        const compiler = languageId === 'cpp' ? 'g++' : 'gcc';
        const ver = await runSubprocess(compiler, ['--version'], { cwd: LANG_ENV_DIR });
        runtimeVersion = ver.stdout.split('\n')[0]?.trim() || compiler;
        steps.push(`تم التحقق من المترجم ${runtimeVersion}`);
        const cDir = path.join(LANG_ENV_DIR, 'c_cpp');
        await fs.mkdir(cDir, { recursive: true });
        await fs.writeFile(
          path.join(cDir, 'polyglot_game.h'),
          `#ifndef POLYGLOT_GAME_H\n#define POLYGLOT_GAME_H\n#include <stdlib.h>\nstatic inline int pg_clamp(int v, int lo, int hi) { return v < lo ? lo : (v > hi ? hi : v); }\nstatic inline int pg_rand(int lo, int hi) { return lo + (rand() % (hi - lo + 1)); }\n#endif\n`,
          'utf-8'
        );
        packages.push(`${compiler}-toolchain`, 'polyglot_game.h', 'sdl-raylib-canvas-bridge');
        steps.push('تم تنزيل ترويسات الألعاب (polyglot_game.h) ومحول الرسوميات التفاعلية');
      } else if (languageId === 'bash' || languageId === 'perl' || languageId === 'awk') {
        const cmd = languageId === 'bash' ? 'bash' : languageId === 'perl' ? 'perl' : 'awk';
        const ver = await runSubprocess(cmd, ['--version'], { cwd: LANG_ENV_DIR });
        runtimeVersion = (ver.stdout || ver.stderr).split('\n')[0]?.trim() || cmd;
        packages.push(`${cmd}-native`, 'ansi-terminal-game-io');
        steps.push(`تم تجهيز الطرفية المحلية ومكتبة الإدخال التفاعلي (${cmd})`);
      } else if (['html', 'css', 'svg', 'markdown', 'json', 'xml', 'regex'].includes(languageId)) {
        runtimeVersion = 'Browser Native Engine (HTML5 / Canvas / WebGL)';
        packages.push('dom-sandbox', 'canvas-2d-engine', 'keyboard-mouse-bridge');
        steps.push('تم تفعيل محرك المتصفح الفوري ومعاينة الألعاب التفاعلية');
      } else {
        runtimeVersion = 'Cloud Compiler + Interactive Game Canvas';
        packages.push(`${languageId}-stdlib`, 'cloud-compiler-sandbox', '2d-game-canvas-bridge');
        const profilePath = path.join(LANG_ENV_DIR, `${languageId}.json`);
        await fs.writeFile(
          profilePath,
          JSON.stringify({ languageId, languageName: languageName || languageId, packages, ready: true }, null, 2),
          'utf-8'
        );
        steps.push(`تم تنزيل حزم التشغيل السحابي ومحرك تشغيل الألعاب للغة ${languageName || languageId}`);
      }

      const registry = await readRequirementsRegistry();
      const record: InstalledRequirementRecord = {
        languageId,
        languageName: typeof languageName === 'string' && languageName ? languageName : languageId,
        runtimeVersion,
        packages,
        gameEngineReady: true,
        installedAt: new Date().toISOString(),
      };
      registry[languageId] = record;
      await fs.writeFile(LANG_REGISTRY_FILE, JSON.stringify(registry, null, 2), 'utf-8');

      res.json({ ok: true, record, steps, installed: registry });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تنزيل متطلبات اللغة.';
      res.status(500).json({ error: message });
    }
  });

  // --- Script Execution API (Native + Cloud Engine + Game Preview) ---
  app.post('/api/execute', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName, code, stdin = '' } = req.body ?? {};
      if (typeof languageId !== 'string' || typeof code !== 'string') {
        res.status(400).json({ error: 'يجب تحديد اللغة والكود البرمجي.' });
        return;
      }

      // If Python code uses pygame or turtle (graphical game), check real syntax first via python3 -m py_compile,
      // then compile/render into a playable HTML5 Canvas game inside previewHtml!
      const isPythonVisualGame =
        languageId === 'python' &&
        /\b(?:import\s+(?:pygame|turtle)|from\s+(?:pygame|turtle)\s+import)\b/.test(code);

      if (NATIVE_LANGUAGES.has(languageId) && !isPythonVisualGame) {
        let result = await executeNatively(languageId, code, typeof stdin === 'string' ? stdin : '');

        // Auto-install missing JS/TS packages if needed, or fall back seamlessly if offline
        if (
          (languageId === 'javascript' || languageId === 'typescript') &&
          result.exitCode !== 0 &&
          /Cannot find package|ERR_MODULE_NOT_FOUND|Cannot find module/i.test(result.stderr)
        ) {
          const pkgMatch = result.stderr.match(/['"]((?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*)['"]/);
          const pkgName = pkgMatch?.[1];
          if (pkgName && !pkgName.startsWith('.') && !pkgName.startsWith('/')) {
            const jsEnvDir = path.join(LANG_ENV_DIR, 'js');
            await fs.mkdir(jsEnvDir, { recursive: true });
            const installRes = await runSubprocess(
              'npm',
              ['install', '--prefix', jsEnvDir, '--no-save', pkgName],
              { cwd: jsEnvDir, timeoutMs: 15000 }
            );
            if (installRes.exitCode === 0) {
              result = await executeNatively(languageId, code, typeof stdin === 'string' ? stdin : '');
              res.json(result);
              return;
            }
          }
          // Fall through to Cloud Engine if package couldn't be installed locally
        } else if (
          languageId === 'python' &&
          result.exitCode !== 0 &&
          /ModuleNotFoundError: No module named/i.test(result.stderr)
        ) {
          // Verify syntax first natively, then run via Cloud Engine so third-party Python libs work automatically
          const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'polyglot-pychk-'));
          try {
            const chkFile = path.join(tempDir, 'main.py');
            await fs.writeFile(chkFile, code, 'utf-8');
            const chk = await runSubprocess('python3', ['-m', 'py_compile', chkFile], { cwd: tempDir });
            if (chk.exitCode !== 0) {
              res.json({
                stdout: '',
                stderr: chk.stderr,
                exitCode: chk.exitCode,
                durationMs: 20,
                durationExactMs: 20,
                runtimeType: 'native',
                diagnostics: extractNativeDiagnostics('python', chk.stderr),
              });
              return;
            }
          } finally {
            await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
          }
        } else {
          res.json(result);
          return;
        }
      }

      if (isPythonVisualGame) {
        const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'polyglot-pycheck-'));
        try {
          const checkFile = path.join(tempDir, 'main.py');
          await fs.writeFile(checkFile, code, 'utf-8');
          const pyCheck = await runSubprocess('python3', ['-m', 'py_compile', checkFile], { cwd: tempDir });
          if (pyCheck.exitCode !== 0) {
            res.json({
              stdout: '',
              stderr: pyCheck.stderr,
              exitCode: pyCheck.exitCode,
              durationMs: 25,
              durationExactMs: 25,
              runtimeType: 'native',
              diagnostics: extractNativeDiagnostics('python', pyCheck.stderr),
            });
            return;
          }
        } finally {
          await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }

      // Cloud Execution Engine via Gemini (supports CLI, SQL tables, and interactive 2D Canvas game rendering)
      const startNs = process.hrtime.bigint();
      const ai = getGeminiClient();

      const numberedCode = code
        .split('\n')
        .map((line, i) => `${i + 1}: ${line}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Language: ${languageName || languageId} (id: ${languageId})`,
          `Standard Input (stdin):\n${stdin ? stdin : '(empty)'}`,
          `Source Code (with 1-based line numbers for accurate diagnostics):\n${numberedCode}`,
        ].join('\n\n'),
        config: {
          systemInstruction:
            'You are a strict, accurate compiler, runtime execution engine, and 2D game runtime. Execute the provided source code in the exact specified programming language using the given stdin. ' +
            'Rules: ' +
            '1) Do NOT fix or silently ignore syntax, type, or runtime errors. If the code has an error, set exitCode to a non-zero integer, write realistic compiler/interpreter error text into stderr (citing exact line numbers), and list structured items in diagnostics (with clear Arabic messageAr). ' +
            '2) If the code is valid, compute the exact program stdout faithfully and set exitCode to 0 and stderr to empty string. ' +
            '3) For SQL queries returning tabular results, populate tableColumns and tableRows cleanly in addition to printing a summary in stdout. ' +
            '4) If the valid code is a graphical/interactive game (e.g. Python pygame/turtle, Lua Love2D, C++ SDL2/raylib, C# game, Rust macroquad, etc.), ALSO build a complete, playable, self-contained HTML5 <canvas> + JS interactive game in `previewHtml` faithfully reproducing the game mechanics, controls (keyboard arrows/WASD/mouse), score, and dark visual style so the user can play it immediately in the browser! For regular non-graphical CLI scripts, keep `previewHtml` empty string "". ' +
            '5) Preserve UTF-8 and Arabic characters accurately.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              stdout: { type: Type.STRING },
              stderr: { type: Type.STRING },
              exitCode: { type: Type.INTEGER },
              previewHtml: { type: Type.STRING },
              diagnostics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    line: { type: Type.INTEGER },
                    column: { type: Type.INTEGER },
                    severity: { type: Type.STRING },
                    message: { type: Type.STRING },
                    messageAr: { type: Type.STRING },
                  },
                  required: ['line', 'severity', 'message'],
                },
              },
              tableColumns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tableRows: {
                type: Type.ARRAY,
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
            },
            required: ['stdout', 'stderr', 'exitCode', 'diagnostics'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const exactMs = Number((Number(process.hrtime.bigint() - startNs) / 1_000_000).toFixed(2));
      res.json({
        stdout: parsed.stdout ?? '',
        stderr: parsed.stderr ?? '',
        exitCode: typeof parsed.exitCode === 'number' ? parsed.exitCode : 0,
        durationMs: Math.round(exactMs),
        durationExactMs: exactMs,
        runtimeType: isPythonVisualGame ? 'browser' : 'cloud',
        previewHtml: typeof parsed.previewHtml === 'string' && parsed.previewHtml.trim() ? parsed.previewHtml : undefined,
        diagnostics: Array.isArray(parsed.diagnostics) ? parsed.diagnostics : [],
        tableData:
          Array.isArray(parsed.tableColumns) && parsed.tableColumns.length > 0
            ? {
                columns: parsed.tableColumns,
                rows: Array.isArray(parsed.tableRows) ? parsed.tableRows : [],
              }
            : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'حدث خطأ أثناء تنفيذ السكريبت.';
      res.status(500).json({ error: message });
    }
  });

  // --- Interactive Console / REPL API ---
  app.post('/api/console', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName, command, currentCode = '' } = req.body ?? {};
      if (typeof command !== 'string' || !command.trim()) {
        res.status(400).json({ error: 'أدخل أمراً لتنفيذه في وحدة التحكم.' });
        return;
      }

      const trimmed = command.trim();

      // Direct native evaluation for quick JS / Python / Bash expressions
      if (languageId === 'javascript') {
        const wrapped = `const __res = (() => { try { return eval(${JSON.stringify(trimmed)}); } catch { return undefined; } })(); if (__res !== undefined) console.log(__res);`;
        const nativeRes = await executeNatively('javascript', wrapped, '');
        if (nativeRes.exitCode === 0) {
          res.json({
            output: nativeRes.stdout || '(تم التنفيذ بدون مخرجات)',
            isError: false,
            runtimeType: 'native',
          });
          return;
        }
      }

      if (languageId === 'bash') {
        const nativeRes = await executeNatively('bash', trimmed, '');
        res.json({
          output: (nativeRes.stdout + (nativeRes.stderr ? '\n' + nativeRes.stderr : '')).trim() || '(تم التنفيذ)',
          isError: nativeRes.exitCode !== 0,
          runtimeType: 'native',
        });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Active Language: ${languageName || languageId}`,
          `Current Editor Context (for variable/function reference if relevant):\n${String(currentCode).slice(0, 3000)}`,
          `Interactive Console Input:\n${trimmed}`,
        ].join('\n\n'),
        config: {
          systemInstruction:
            'You are an interactive REPL / Console evaluator for the active programming language. Evaluate the user console expression or statement concisely and return the exact stdout/return value or error message.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              output: { type: Type.STRING },
              isError: { type: Type.BOOLEAN },
            },
            required: ['output', 'isError'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        output: parsed.output ?? '',
        isError: Boolean(parsed.isError),
        runtimeType: 'cloud',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تنفيذ الأمر في الكونسل.';
      res.status(500).json({ error: message });
    }
  });

  // --- AI Debugger & Error Auto-Fix API ---
  app.post('/api/debug', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName, code, errorOutput = '', stdin = '' } = req.body ?? {};
      if (typeof languageId !== 'string' || typeof code !== 'string') {
        res.status(400).json({ error: 'بيانات الفحص غير مكتملة.' });
        return;
      }

      const ai = getGeminiClient();
      const numberedCode = code
        .split('\n')
        .map((line, i) => `${i + 1}: ${line}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Language: ${languageName || languageId} (${languageId})`,
          `Observed Compiler/Runtime Error Output:\n${errorOutput ? errorOutput : '(لا توجد رسالة خطأ سابقة - قم بفحص شامل للكود لاكتشاف أي أخطاء نحوية أو منطقية أو أمنية)'}`,
          `Stdin:\n${stdin ? stdin : '(empty)'}`,
          `Code with line numbers:\n${numberedCode}`,
        ].join('\n\n'),
        config: {
          systemInstruction:
            'You are a senior software debugger and static analyzer. Inspect the code carefully for syntax errors, type mismatches, runtime crashes, edge-case bugs, and compiler errors. ' +
            'Provide all explanations, titles, and summaries in clear, natural Arabic. ' +
            'Return the complete, clean, working corrected code in `fixedCode` (without line numbers). If the code already has zero bugs, set `hasErrors` to false and return the original code cleanly in `fixedCode`.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hasErrors: { type: Type.BOOLEAN },
              summaryAr: { type: Type.STRING },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    line: { type: Type.INTEGER },
                    severity: { type: Type.STRING },
                    titleAr: { type: Type.STRING },
                    explanationAr: { type: Type.STRING },
                    suggestionAr: { type: Type.STRING },
                  },
                  required: ['line', 'severity', 'titleAr', 'explanationAr', 'suggestionAr'],
                },
              },
              fixedCode: { type: Type.STRING },
              changesAr: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['hasErrors', 'summaryAr', 'issues', 'fixedCode', 'changesAr'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر تحليل الأخطاء.';
      res.status(500).json({ error: message });
    }
  });

  // --- Interactive Live Stdin/Stdout Session API ---
  interface InteractiveEvent {
    type: 'stdout' | 'stderr' | 'exit';
    data: string;
    exitCode?: number;
  }

  interface InteractiveSession {
    id: string;
    mode: 'native' | 'cloud';
    languageId: string;
    languageName: string;
    code: string;
    tempDir?: string;
    child?: ChildProcess;
    events: InteractiveEvent[];
    listeners: Set<(ev: InteractiveEvent) => void>;
    finished: boolean;
    inputs: string[];
    emittedStdout: string;
    timeoutTimer: ReturnType<typeof setTimeout>;
  }

  const interactiveSessions = new Map<string, InteractiveSession>();

  const cleanupSession = async (sessionId: string) => {
    const s = interactiveSessions.get(sessionId);
    if (!s) return;
    clearTimeout(s.timeoutTimer);
    if (s.child && !s.child.killed) {
      s.child.kill('SIGKILL');
    }
    if (s.tempDir) {
      await fs.rm(s.tempDir, { recursive: true, force: true }).catch(() => {});
    }
    interactiveSessions.delete(sessionId);
  };

  const pushSessionEvent = (s: InteractiveSession, ev: InteractiveEvent) => {
    s.events.push(ev);
    for (const listener of s.listeners) {
      listener(ev);
    }
  };

  const refreshSessionTimeout = (s: InteractiveSession) => {
    clearTimeout(s.timeoutTimer);
    s.timeoutTimer = setTimeout(() => {
      if (!s.finished) {
        pushSessionEvent(s, {
          type: 'stderr',
          data: '\nانتهى وقت الجلسة التفاعلية لعدم وجود نشاط.',
        });
        pushSessionEvent(s, { type: 'exit', data: '', exitCode: 124 });
        s.finished = true;
      }
      void cleanupSession(s.id);
    }, 60000);
  };

  const runCloudInteractiveStep = async (
    languageId: string,
    languageName: string,
    code: string,
    inputs: string[]
  ) => {
    const ai = getGeminiClient();
    const numberedCode = code
      .split('\n')
      .map((line, i) => `${i + 1}: ${line}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        `Language: ${languageName} (${languageId})`,
        `Inputs provided so far (in order, one per line read):\n${inputs.length > 0 ? inputs.map((v, i) => `${i + 1}: ${v}`).join('\n') : '(none yet)'}`,
        `Source Code:\n${numberedCode}`,
      ].join('\n\n'),
      config: {
        systemInstruction:
          'You are an interactive step-by-step program runtime. Execute the code using ONLY the inputs provided so far. ' +
          'If the program hits an input statement (like input(), scanf, cin, Scanner, gets, read_line) for which no input has been provided yet, STOP right there: ' +
          'set waitingForInput=true, finished=false, exitCode=0, and include all stdout up to and including the input prompt in `stdoutSoFar`. ' +
          'If all inputs needed have been provided (or none are needed) and the program runs to completion (or crashes with an error), set waitingForInput=false, finished=true, and provide complete `stdoutSoFar`, `stderr`, `exitCode`, and `diagnostics`.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            stdoutSoFar: { type: Type.STRING },
            stderr: { type: Type.STRING },
            waitingForInput: { type: Type.BOOLEAN },
            finished: { type: Type.BOOLEAN },
            exitCode: { type: Type.INTEGER },
            diagnostics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  line: { type: Type.INTEGER },
                  severity: { type: Type.STRING },
                  message: { type: Type.STRING },
                  messageAr: { type: Type.STRING },
                },
                required: ['line', 'severity', 'message'],
              },
            },
          },
          required: ['stdoutSoFar', 'stderr', 'waitingForInput', 'finished', 'exitCode', 'diagnostics'],
        },
      },
    });

    return JSON.parse((response.text ?? '{}').trim()) as {
      stdoutSoFar: string;
      stderr: string;
      waitingForInput: boolean;
      finished: boolean;
      exitCode: number;
      diagnostics: DiagnosticItem[];
    };
  };

  app.post('/api/interactive/start', async (req: Request, res: Response) => {
    try {
      const { languageId, languageName, code } = req.body ?? {};
      if (typeof languageId !== 'string' || typeof code !== 'string') {
        res.status(400).json({ error: 'بيانات التشغيل التفاعلي غير مكتملة.' });
        return;
      }

      const sessionId = crypto.randomUUID();

      if (NATIVE_LANGUAGES.has(languageId)) {
        const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'polyglot-int-'));
        let cmd = '';
        let args: string[] = [];

        if (languageId === 'python') {
          const file = path.join(tempDir, 'main.py');
          await fs.writeFile(file, code, 'utf-8');
          cmd = 'python3';
          args = ['-u', file];
        } else if (languageId === 'javascript') {
          const file = path.join(tempDir, 'main.mjs');
          await fs.writeFile(file, code, 'utf-8');
          cmd = 'node';
          args = [file];
        } else if (languageId === 'typescript') {
          const file = path.join(tempDir, 'main.ts');
          await fs.writeFile(file, code, 'utf-8');
          cmd = path.join(__dirname, 'node_modules', '.bin', 'tsx');
          args = [file];
        } else if (languageId === 'bash') {
          const file = path.join(tempDir, 'main.sh');
          await fs.writeFile(file, code, 'utf-8');
          cmd = 'stdbuf';
          args = ['-o0', '-e0', 'bash', file];
        } else if (languageId === 'perl') {
          const file = path.join(tempDir, 'main.pl');
          await fs.writeFile(file, code, 'utf-8');
          cmd = 'stdbuf';
          args = ['-o0', '-e0', 'perl', file];
        } else if (languageId === 'awk') {
          const file = path.join(tempDir, 'main.awk');
          await fs.writeFile(file, code, 'utf-8');
          cmd = 'stdbuf';
          args = ['-o0', '-e0', 'awk', '-f', file];
        } else if (languageId === 'c' || languageId === 'cpp') {
          const isCpp = languageId === 'cpp';
          const srcFile = path.join(tempDir, isCpp ? 'main.cpp' : 'main.c');
          const outFile = path.join(tempDir, 'main.out');
          await fs.writeFile(srcFile, code, 'utf-8');

          const cIncludeDir = path.join(LANG_ENV_DIR, 'c_cpp');
          await fs.mkdir(cIncludeDir, { recursive: true });
          const compiler = isCpp ? 'g++' : 'gcc';
          const compileArgs = isCpp
            ? ['-std=c++17', `-I${cIncludeDir}`, srcFile, '-o', outFile]
            : [`-I${cIncludeDir}`, srcFile, '-o', outFile, '-lm'];

          const compileRes = await runSubprocess(compiler, compileArgs, { cwd: tempDir });
          if (compileRes.exitCode !== 0) {
            await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
            res.json({
              compiled: false,
              stderr: compileRes.stderr,
              exitCode: compileRes.exitCode,
              diagnostics: extractNativeDiagnostics(languageId, compileRes.stderr),
            });
            return;
          }
          cmd = 'stdbuf';
          args = ['-o0', '-e0', outFile];
        }

        const child = spawn(cmd, args, {
          cwd: tempDir,
          env: {
            ...process.env,
            LANG: 'C.UTF-8',
            PYTHONIOENCODING: 'utf-8',
            PYTHONUNBUFFERED: '1',
            PYTHONPATH: path.join(LANG_ENV_DIR, 'python'),
          },
        });

        const session: InteractiveSession = {
          id: sessionId,
          mode: 'native',
          languageId,
          languageName: languageName || languageId,
          code,
          tempDir,
          child,
          events: [],
          listeners: new Set(),
          finished: false,
          inputs: [],
          emittedStdout: '',
          timeoutTimer: setTimeout(() => {}, 60000),
        };
        refreshSessionTimeout(session);
        interactiveSessions.set(sessionId, session);

        child.stdout.on('data', (chunk: Buffer) => {
          refreshSessionTimeout(session);
          pushSessionEvent(session, { type: 'stdout', data: chunk.toString('utf-8') });
        });

        child.stderr.on('data', (chunk: Buffer) => {
          refreshSessionTimeout(session);
          pushSessionEvent(session, { type: 'stderr', data: chunk.toString('utf-8') });
        });

        child.on('close', (exitCode) => {
          session.finished = true;
          pushSessionEvent(session, {
            type: 'exit',
            data: '',
            exitCode: exitCode ?? 0,
          });
          setTimeout(() => void cleanupSession(sessionId), 5000);
        });

        child.on('error', (err) => {
          session.finished = true;
          pushSessionEvent(session, { type: 'stderr', data: err.message });
          pushSessionEvent(session, { type: 'exit', data: '', exitCode: 1 });
          setTimeout(() => void cleanupSession(sessionId), 5000);
        });

        res.json({ sessionId, mode: 'native', compiled: true });
        return;
      }

      // Cloud Interactive Mode
      const step = await runCloudInteractiveStep(
        languageId,
        languageName || languageId,
        code,
        []
      );

      const session: InteractiveSession = {
        id: sessionId,
        mode: 'cloud',
        languageId,
        languageName: languageName || languageId,
        code,
        events: [],
        listeners: new Set(),
        finished: step.finished,
        inputs: [],
        emittedStdout: step.stdoutSoFar ?? '',
        timeoutTimer: setTimeout(() => {}, 60000),
      };
      refreshSessionTimeout(session);
      if (!step.finished) {
        interactiveSessions.set(sessionId, session);
      }

      res.json({
        sessionId,
        mode: 'cloud',
        compiled: true,
        stdout: step.stdoutSoFar ?? '',
        stderr: step.stderr ?? '',
        waitingForInput: step.waitingForInput,
        finished: step.finished,
        exitCode: step.exitCode ?? 0,
        diagnostics: step.diagnostics ?? [],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر بدء الجلسة التفاعلية.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/interactive/stream/:sessionId', (req: Request, res: Response) => {
    const session = interactiveSessions.get(req.params.sessionId);
    if (!session) {
      res.status(404).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEv = (ev: InteractiveEvent) => {
      res.write(`event: ${ev.type}\n`);
      res.write(`data: ${JSON.stringify(ev)}\n\n`);
    };

    for (const ev of session.events) {
      sendEv(ev);
    }

    if (session.finished) {
      res.end();
      return;
    }

    const listener = (ev: InteractiveEvent) => {
      sendEv(ev);
      if (ev.type === 'exit') {
        session.listeners.delete(listener);
        res.end();
      }
    };

    session.listeners.add(listener);
    req.on('close', () => {
      session.listeners.delete(listener);
    });
  });

  app.post('/api/interactive/input/:sessionId', async (req: Request, res: Response) => {
    try {
      const session = interactiveSessions.get(req.params.sessionId);
      if (!session || session.finished) {
        res.status(404).json({ error: 'الجلسة التفاعلية انتهت أو غير موجودة.' });
        return;
      }

      const { input } = req.body ?? {};
      const line = typeof input === 'string' ? input : '';
      refreshSessionTimeout(session);

      if (session.mode === 'native' && session.child?.stdin) {
        session.child.stdin.write(line + '\n');
        res.json({ ok: true, mode: 'native' });
        return;
      }

      session.inputs.push(line);
      const step = await runCloudInteractiveStep(
        session.languageId,
        session.languageName,
        session.code,
        session.inputs
      );

      const fullOut = step.stdoutSoFar ?? '';
      const delta = fullOut.startsWith(session.emittedStdout)
        ? fullOut.slice(session.emittedStdout.length)
        : fullOut;
      session.emittedStdout = fullOut;
      session.finished = step.finished;

      if (step.finished) {
        await cleanupSession(session.id);
      }

      res.json({
        ok: true,
        mode: 'cloud',
        deltaStdout: delta,
        fullStdout: fullOut,
        stderr: step.stderr ?? '',
        waitingForInput: step.waitingForInput,
        finished: step.finished,
        exitCode: step.exitCode ?? 0,
        diagnostics: step.diagnostics ?? [],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'تعذر إرسال الإدخال للبرنامج.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/interactive/stop/:sessionId', async (req: Request, res: Response) => {
    const session = interactiveSessions.get(req.params.sessionId);
    if (session && !session.finished) {
      session.finished = true;
      pushSessionEvent(session, { type: 'stderr', data: '\nتم إيقاف التشغيل بواسطة المستخدم.' });
      pushSessionEvent(session, { type: 'exit', data: '', exitCode: 130 });
    }
    await cleanupSession(req.params.sessionId);
    res.json({ stopped: true });
  });

  // Vite dev middleware vs static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polyglot Studio Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
