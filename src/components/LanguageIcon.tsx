import React from 'react';

interface LanguageIconProps {
  languageId: string;
  size?: 'sm' | 'md' | 'lg';
}

interface IconStyle {
  label: string;
  bg: string;
  fg: string;
  border: string;
  shape?: 'shield' | 'circle' | 'hex' | 'square' | 'terminal';
}

const LANGUAGE_ICON_MAP: Record<string, IconStyle> = {
  python: { label: 'Py', bg: 'from-sky-500 to-amber-400', fg: '#ffffff', border: 'border-sky-400/50', shape: 'circle' },
  javascript: { label: 'JS', bg: 'from-amber-400 to-yellow-500', fg: '#1e1b08', border: 'border-yellow-300/60' },
  typescript: { label: 'TS', bg: 'from-blue-500 to-blue-700', fg: '#ffffff', border: 'border-blue-400/50' },
  c: { label: 'C', bg: 'from-indigo-500 to-blue-700', fg: '#ffffff', border: 'border-indigo-400/50', shape: 'hex' },
  cpp: { label: 'C++', bg: 'from-blue-600 to-indigo-800', fg: '#ffffff', border: 'border-blue-400/50', shape: 'hex' },
  java: { label: 'Jv', bg: 'from-orange-500 to-red-600', fg: '#ffffff', border: 'border-orange-400/50' },
  csharp: { label: 'C#', bg: 'from-violet-600 to-purple-800', fg: '#ffffff', border: 'border-purple-400/50', shape: 'hex' },
  go: { label: 'Go', bg: 'from-cyan-400 to-teal-600', fg: '#042f2e', border: 'border-cyan-300/60' },
  rust: { label: 'Rs', bg: 'from-orange-600 to-stone-800', fg: '#ffffff', border: 'border-orange-400/50', shape: 'circle' },
  php: { label: 'php', bg: 'from-indigo-500 to-purple-700', fg: '#ffffff', border: 'border-indigo-300/50' },
  ruby: { label: 'Rb', bg: 'from-rose-500 to-red-700', fg: '#ffffff', border: 'border-rose-400/50', shape: 'hex' },
  swift: { label: 'Sw', bg: 'from-orange-500 to-rose-600', fg: '#ffffff', border: 'border-orange-400/50' },
  kotlin: { label: 'Kt', bg: 'from-purple-500 to-orange-500', fg: '#ffffff', border: 'border-purple-400/50' },
  dart: { label: 'Dt', bg: 'from-cyan-500 to-blue-700', fg: '#ffffff', border: 'border-cyan-400/50' },
  scala: { label: 'Sc', bg: 'from-red-500 to-rose-700', fg: '#ffffff', border: 'border-red-400/50' },
  r: { label: 'R', bg: 'from-blue-500 to-slate-700', fg: '#ffffff', border: 'border-blue-400/50', shape: 'circle' },
  julia: { label: 'Jl', bg: 'from-purple-500 to-emerald-600', fg: '#ffffff', border: 'border-purple-400/50', shape: 'circle' },
  perl: { label: 'Pl', bg: 'from-sky-600 to-indigo-800', fg: '#ffffff', border: 'border-sky-400/50' },
  lua: { label: 'Lua', bg: 'from-blue-600 to-indigo-900', fg: '#ffffff', border: 'border-blue-400/50', shape: 'circle' },
  bash: { label: '>_', bg: 'from-emerald-500 to-slate-800', fg: '#ffffff', border: 'border-emerald-400/50', shape: 'terminal' },
  powershell: { label: 'PS', bg: 'from-blue-600 to-slate-900', fg: '#ffffff', border: 'border-blue-400/50', shape: 'terminal' },
  html: { label: '5', bg: 'from-orange-500 to-red-600', fg: '#ffffff', border: 'border-orange-400/50', shape: 'shield' },
  css: { label: '3', bg: 'from-sky-500 to-blue-700', fg: '#ffffff', border: 'border-sky-400/50', shape: 'shield' },
  sql: { label: 'SQL', bg: 'from-teal-500 to-cyan-700', fg: '#ffffff', border: 'border-teal-400/50' },
  graphql: { label: 'GQL', bg: 'from-pink-500 to-fuchsia-700', fg: '#ffffff', border: 'border-pink-400/50', shape: 'hex' },
  haskell: { label: 'λ', bg: 'from-purple-600 to-indigo-900', fg: '#ffffff', border: 'border-purple-400/50' },
  elixir: { label: 'Ex', bg: 'from-purple-500 to-fuchsia-800', fg: '#ffffff', border: 'border-purple-400/50' },
  erlang: { label: 'Er', bg: 'from-red-600 to-rose-900', fg: '#ffffff', border: 'border-red-400/50' },
  clojure: { label: 'Clj', bg: 'from-emerald-500 to-blue-700', fg: '#ffffff', border: 'border-emerald-400/50', shape: 'circle' },
  fsharp: { label: 'F#', bg: 'from-sky-500 to-indigo-700', fg: '#ffffff', border: 'border-sky-400/50' },
  ocaml: { label: 'ML', bg: 'from-amber-500 to-orange-700', fg: '#ffffff', border: 'border-amber-400/50' },
  zig: { label: 'Zig', bg: 'from-amber-500 to-yellow-600', fg: '#1c1917', border: 'border-amber-300/60' },
  nim: { label: 'Nim', bg: 'from-yellow-400 to-amber-600', fg: '#1c1917', border: 'border-yellow-300/60' },
  crystal: { label: 'Cr', bg: 'from-slate-600 to-zinc-900', fg: '#ffffff', border: 'border-slate-400/50', shape: 'hex' },
  vlang: { label: 'V', bg: 'from-sky-500 to-indigo-700', fg: '#ffffff', border: 'border-sky-400/50' },
  dlang: { label: 'D', bg: 'from-red-600 to-rose-800', fg: '#ffffff', border: 'border-red-400/50' },
  solidity: { label: 'Sol', bg: 'from-slate-500 to-indigo-900', fg: '#ffffff', border: 'border-slate-400/50', shape: 'hex' },
  nasm: { label: 'ASM', bg: 'from-emerald-600 to-zinc-900', fg: '#ffffff', border: 'border-emerald-400/50', shape: 'terminal' },
  fortran: { label: 'F90', bg: 'from-purple-600 to-violet-900', fg: '#ffffff', border: 'border-purple-400/50' },
  cobol: { label: 'COB', bg: 'from-blue-700 to-slate-900', fg: '#ffffff', border: 'border-blue-400/50' },
  pascal: { label: 'Pas', bg: 'from-teal-600 to-emerald-800', fg: '#ffffff', border: 'border-teal-400/50' },
  ada: { label: 'Ada', bg: 'from-sky-600 to-blue-900', fg: '#ffffff', border: 'border-sky-400/50' },
  prolog: { label: 'Pro', bg: 'from-orange-500 to-amber-800', fg: '#ffffff', border: 'border-orange-400/50' },
  lisp: { label: '(λ)', bg: 'from-fuchsia-600 to-purple-900', fg: '#ffffff', border: 'border-fuchsia-400/50' },
  scheme: { label: 'Scm', bg: 'from-rose-600 to-purple-800', fg: '#ffffff', border: 'border-rose-400/50' },
  racket: { label: 'Rkt', bg: 'from-red-500 to-blue-700', fg: '#ffffff', border: 'border-red-400/50', shape: 'circle' },
  groovy: { label: 'Grv', bg: 'from-cyan-600 to-sky-800', fg: '#ffffff', border: 'border-cyan-400/50' },
  objectivec: { label: 'Obj', bg: 'from-orange-500 to-slate-800', fg: '#ffffff', border: 'border-orange-400/50' },
  vbnet: { label: 'VB', bg: 'from-indigo-500 to-violet-800', fg: '#ffffff', border: 'border-indigo-400/50' },
  matlab: { label: 'Mat', bg: 'from-amber-500 to-red-700', fg: '#ffffff', border: 'border-amber-400/50' },
  tcl: { label: 'Tcl', bg: 'from-teal-500 to-slate-800', fg: '#ffffff', border: 'border-teal-400/50' },
  awk: { label: 'Awk', bg: 'from-emerald-600 to-teal-900', fg: '#ffffff', border: 'border-emerald-400/50', shape: 'terminal' },
  coffeescript: { label: 'Cf', bg: 'from-amber-700 to-stone-900', fg: '#ffffff', border: 'border-amber-500/50' },
  elm: { label: 'Elm', bg: 'from-cyan-500 to-teal-700', fg: '#ffffff', border: 'border-cyan-400/50' },
  purescript: { label: 'PS', bg: 'from-slate-700 to-zinc-900', fg: '#ffffff', border: 'border-slate-500/50' },
  haxe: { label: 'Hx', bg: 'from-orange-500 to-amber-600', fg: '#ffffff', border: 'border-orange-400/50' },
  vala: { label: 'Val', bg: 'from-violet-500 to-purple-800', fg: '#ffffff', border: 'border-violet-400/50' },
  odin: { label: 'Odn', bg: 'from-blue-600 to-cyan-800', fg: '#ffffff', border: 'border-blue-400/50' },
  gleam: { label: 'Glm', bg: 'from-pink-400 to-fuchsia-600', fg: '#ffffff', border: 'border-pink-300/60' },
  mojo: { label: 'Mj', bg: 'from-orange-500 to-red-600', fg: '#ffffff', border: 'border-orange-400/50' },
  verilog: { label: 'Vlg', bg: 'from-emerald-600 to-cyan-800', fg: '#ffffff', border: 'border-emerald-400/50' },
  vhdl: { label: 'VHD', bg: 'from-teal-600 to-indigo-800', fg: '#ffffff', border: 'border-teal-400/50' },
  svg: { label: 'SVG', bg: 'from-amber-400 to-orange-600', fg: '#1c1917', border: 'border-amber-300/60' },
  markdown: { label: 'M↓', bg: 'from-slate-600 to-slate-900', fg: '#ffffff', border: 'border-slate-400/50' },
  json: { label: '{}', bg: 'from-amber-500 to-teal-700', fg: '#ffffff', border: 'border-amber-400/50' },
  yaml: { label: 'YML', bg: 'from-rose-500 to-purple-700', fg: '#ffffff', border: 'border-rose-400/50' },
  xml: { label: '<>', bg: 'from-orange-500 to-sky-700', fg: '#ffffff', border: 'border-orange-400/50' },
  regex: { label: '.*', bg: 'from-fuchsia-500 to-violet-700', fg: '#ffffff', border: 'border-fuchsia-400/50' },
  batch: { label: 'BAT', bg: 'from-slate-600 to-zinc-900', fg: '#ffffff', border: 'border-slate-400/50', shape: 'terminal' },
  smalltalk: { label: 'ST', bg: 'from-indigo-500 to-sky-700', fg: '#ffffff', border: 'border-indigo-400/50', shape: 'circle' },
};

export const LanguageIcon: React.FC<LanguageIconProps> = ({ languageId, size = 'sm' }) => {
  const style = LANGUAGE_ICON_MAP[languageId] ?? {
    label: languageId.slice(0, 2).toUpperCase(),
    bg: 'from-purple-500 to-indigo-700',
    fg: '#ffffff',
    border: 'border-purple-400/50',
  };

  const dims =
    size === 'lg'
      ? 'h-8 w-8 text-[11px]'
      : size === 'md'
        ? 'h-6 w-6 text-[10px]'
        : 'h-5 w-5 text-[9px]';

  const radius =
    style.shape === 'circle'
      ? 'rounded-full'
      : style.shape === 'shield'
        ? 'rounded-t-md rounded-b-xl'
        : 'rounded-md';

  return (
    <span
      dir="ltr"
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br ${style.bg} ${dims} ${radius} border ${style.border} font-mono font-bold tracking-tighter shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_6px_rgba(0,0,0,0.3)] select-none`}
      style={{ color: style.fg }}
    >
      {style.label}
    </span>
  );
};
