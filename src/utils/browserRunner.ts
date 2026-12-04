export interface DiagnosticItem {
  line: number;
  column?: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  messageAr?: string;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
  durationExactMs?: number;
  runtimeType: 'native' | 'browser' | 'cloud';
  diagnostics: DiagnosticItem[];
  previewHtml?: string;
  tableData?: {
    columns: string[];
    rows: string[][];
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function injectIframeConsoleBridge(html: string): string {
  const bridge = `<script>
(function(){
  const send = (type, args) => {
    try {
      parent.postMessage({ source: 'polyglot-preview', type: type, text: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
    } catch(e) {}
  };
  const origLog = console.log;
  const origErr = console.error;
  const origWarn = console.warn;
  console.log = function(){ send('log', Array.from(arguments)); origLog.apply(console, arguments); };
  console.error = function(){ send('error', Array.from(arguments)); origErr.apply(console, arguments); };
  console.warn = function(){ send('warn', Array.from(arguments)); origWarn.apply(console, arguments); };
  window.onerror = function(msg, src, line, col){
    send('error', [msg + ' (line ' + line + ':' + col + ')']);
  };
  window.addEventListener('keydown', function(e){
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space',' '].includes(e.key)) {
      e.preventDefault();
    }
  }, { passive: false });
  window.addEventListener('pointerdown', function(){ window.focus(); });
})();
</script>`;

  if (html.includes('<head>')) {
    return html.replace('<head>', '<head>' + bridge);
  }
  return bridge + html;
}

function renderSimpleMarkdownToHtml(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let inList = false;

  for (const raw of lines) {
    if (raw.trim().startsWith('```')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      if (!inCodeBlock) {
        out.push('<pre style="background:#0f172a;color:#e2e8f0;padding:14px;border-radius:8px;overflow:auto;direction:ltr;text-align:left;"><code>');
        inCodeBlock = true;
      } else {
        out.push('</code></pre>');
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      out.push(escapeHtml(raw) + '\n');
      continue;
    }

    let line = escapeHtml(raw);
    line = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    line = line.replace(/`([^`]+)`/g, '<code style="background:rgba(148,163,184,0.2);padding:2px 6px;border-radius:4px;direction:ltr;">$1</code>');

    if (line.startsWith('### ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3 style="margin:14px 0 6px;font-size:1.1rem;font-weight:700;">${line.slice(4)}</h3>`);
    } else if (line.startsWith('## ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2 style="margin:18px 0 8px;font-size:1.3rem;font-weight:700;border-bottom:1px solid #334155;padding-bottom:6px;">${line.slice(3)}</h2>`);
    } else if (line.startsWith('# ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h1 style="margin:0 0 12px;font-size:1.65rem;font-weight:700;">${line.slice(2)}</h1>`);
    } else if (line.trim().startsWith('- ')) {
      if (!inList) { out.push('<ul style="padding-inline-start:20px;margin:8px 0;">'); inList = true; }
      out.push(`<li style="margin:4px 0;">${line.trim().slice(2)}</li>`);
    } else if (line.trim() === '') {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push('<div style="height:8px"></div>');
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p style="margin:6px 0;line-height:1.7;">${line}</p>`);
    }
  }

  if (inList) out.push('</ul>');
  if (inCodeBlock) out.push('</code></pre>');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;background:#1e293b;color:#f1f5f9;padding:24px;margin:0;}</style></head>
<body>${out.join('\n')}</body>
</html>`;
}

export function runInBrowser(languageId: string, code: string, stdin: string): ExecutionResult {
  const start = performance.now();

  if (languageId === 'html') {
    return {
      stdout: 'تم بناء الصفحة وتشغيل المعاينة الحية في المتصفح.',
      stderr: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      runtimeType: 'browser',
      diagnostics: [],
      previewHtml: injectIframeConsoleBridge(code),
    };
  }

  if (languageId === 'css') {
    const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><style>${code}</style></head>
<body style="margin:0;padding:24px;background:#0f172a;font-family:system-ui,sans-serif;">
  <div class="preview-box">
    <h2>معاينة أنماط CSS3 الحية</h2>
    <p>يتم تطبيق قواعد التنسيق الخاصة بك مباشرة على هذا العنصر.</p>
    <span class="preview-badge">CSS Active</span>
  </div>
</body>
</html>`;
    return {
      stdout: 'تم تطبيق تنسيقات CSS3 بنجاح في نافذة المعاينة.',
      stderr: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      runtimeType: 'browser',
      diagnostics: [],
      previewHtml: html,
    };
  }

  if (languageId === 'svg') {
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#1e293b;padding:20px;">
  ${code}
</body>
</html>`;
    return {
      stdout: 'تم عرض رسم SVG بنجاح.',
      stderr: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      runtimeType: 'browser',
      diagnostics: [],
      previewHtml: html,
    };
  }

  if (languageId === 'markdown') {
    return {
      stdout: 'تم تحويل مستند Markdown وعرضه في تبويب المعاينة.',
      stderr: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      runtimeType: 'browser',
      diagnostics: [],
      previewHtml: renderSimpleMarkdownToHtml(code),
    };
  }

  if (languageId === 'json') {
    try {
      const parsed = JSON.parse(code);
      const formatted = JSON.stringify(parsed, null, 2);
      const keys = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed).length : 0;
      return {
        stdout: `JSON صالح (عدد العناصر/المفاتيح الرئيسية: ${keys})\n\n${formatted}`,
        stderr: '',
        exitCode: 0,
        durationMs: Math.round(performance.now() - start),
        runtimeType: 'browser',
        diagnostics: [],
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ في صيغة JSON';
      return {
        stdout: '',
        stderr: `JSON Parse Error: ${msg}`,
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        runtimeType: 'browser',
        diagnostics: [{ line: 1, severity: 'error', message: msg, messageAr: 'صيغة JSON غير صالحة' }],
      };
    }
  }

  if (languageId === 'xml') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, 'application/xml');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) {
      const errText = parseErr.textContent || 'XML Syntax Error';
      return {
        stdout: '',
        stderr: errText,
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        runtimeType: 'browser',
        diagnostics: [{ line: 1, severity: 'error', message: errText, messageAr: 'خطأ في بنية XML' }],
      };
    }
    const rootTag = doc.documentElement.tagName;
    return {
      stdout: `مستند XML سليم نحوياً.\nالعنصر الجذري: <${rootTag}>\nعدد العناصر الفرعية: ${doc.documentElement.children.length}`,
      stderr: '',
      exitCode: 0,
      durationMs: Math.round(performance.now() - start),
      runtimeType: 'browser',
      diagnostics: [],
    };
  }

  if (languageId === 'regex') {
    try {
      const pattern = code.trim();
      const re = new RegExp(pattern, 'g');
      const target = stdin || 'تواصل عبر dev@polyglot.io أو admin@studio.org ورقم 2026';
      const matches = Array.from(target.matchAll(re));
      const lines = matches.map((m, idx) => `#${idx + 1}: "${m[0]}" (index: ${m.index ?? 0})`);
      return {
        stdout:
          matches.length > 0
            ? `تم العثور على ${matches.length} تطابق:\n${lines.join('\n')}`
            : 'لم يتم العثور على أي تطابق مع النص المدخل.',
        stderr: '',
        exitCode: 0,
        durationMs: Math.round(performance.now() - start),
        runtimeType: 'browser',
        diagnostics: [],
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعبير نمطي غير صالح';
      return {
        stdout: '',
        stderr: `Regex Error: ${msg}`,
        exitCode: 1,
        durationMs: Math.round(performance.now() - start),
        runtimeType: 'browser',
        diagnostics: [{ line: 1, severity: 'error', message: msg, messageAr: 'خطأ في صياغة التعبير النمطي' }],
      };
    }
  }

  return {
    stdout: '',
    stderr: 'Unsupported browser runtime',
    exitCode: 1,
    durationMs: 0,
    runtimeType: 'browser',
    diagnostics: [],
  };
}

export function isBrowserGameCode(languageId: string, code: string): boolean {
  if (languageId !== 'javascript') return false;
  return /\b(document|window|requestAnimationFrame|getContext|HTMLCanvasElement|addEventListener)\b/.test(
    code
  );
}

export function runJsGameInBrowser(code: string): ExecutionResult {
  const start = performance.now();
  const hasCreateCanvas = /createElement\s*\(\s*['"]canvas['"]\s*\)/.test(code) || /getElementById/.test(code);
  const defaultCanvas = hasCreateCanvas
    ? ''
    : '<canvas id="gameCanvas" width="760" height="440" style="max-width:100%;max-height:92vh;border-radius:12px;border:1px solid rgba(168,85,247,0.35);background:#0d081c;"></canvas>';

  const html = injectIframeConsoleBridge(`<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: radial-gradient(circle at top, #1f0e3d 0%, #070410 100%);
      color: #f8fafc;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    canvas { outline: none; display: block; }
  </style>
</head>
<body>
  ${defaultCanvas}
  <script>
    try {
      const canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
      const ctx = canvas ? canvas.getContext('2d') : null;
      ${code.replace(/<\/script>/gi, '<\\/script>')}
    } catch (err) {
      console.error(err && err.stack ? err.stack : String(err));
    }
  </script>
</body>
</html>`);

  const exact = Number((performance.now() - start).toFixed(2));
  return {
    stdout: 'تم تشغيل اللعبة / السكربت التفاعلي في نافذة المعاينة الحية.',
    stderr: '',
    exitCode: 0,
    durationMs: Math.round(exact),
    durationExactMs: exact,
    runtimeType: 'browser',
    diagnostics: [],
    previewHtml: html,
  };
}

