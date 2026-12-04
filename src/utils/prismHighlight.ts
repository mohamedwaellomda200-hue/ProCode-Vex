import Prism from './prismInit';

import 'prismjs/components/prism-python';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';
import 'prismjs/components/prism-ruby';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-dart';
import 'prismjs/components/prism-scala';
import 'prismjs/components/prism-r';
import 'prismjs/components/prism-julia';
import 'prismjs/components/prism-perl';
import 'prismjs/components/prism-lua';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-powershell';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-graphql';
import 'prismjs/components/prism-haskell';
import 'prismjs/components/prism-elixir';
import 'prismjs/components/prism-erlang';
import 'prismjs/components/prism-clojure';
import 'prismjs/components/prism-fsharp';
import 'prismjs/components/prism-ocaml';
import 'prismjs/components/prism-zig';
import 'prismjs/components/prism-nim';
import 'prismjs/components/prism-crystal';
import 'prismjs/components/prism-v';
import 'prismjs/components/prism-d';
import 'prismjs/components/prism-solidity';
import 'prismjs/components/prism-nasm';
import 'prismjs/components/prism-fortran';
import 'prismjs/components/prism-cobol';
import 'prismjs/components/prism-pascal';
import 'prismjs/components/prism-ada';
import 'prismjs/components/prism-prolog';
import 'prismjs/components/prism-lisp';
import 'prismjs/components/prism-scheme';
import 'prismjs/components/prism-racket';
import 'prismjs/components/prism-groovy';
import 'prismjs/components/prism-objectivec';
import 'prismjs/components/prism-basic';
import 'prismjs/components/prism-vbnet';
import 'prismjs/components/prism-matlab';
import 'prismjs/components/prism-tcl';
import 'prismjs/components/prism-awk';
import 'prismjs/components/prism-coffeescript';
import 'prismjs/components/prism-elm';
import 'prismjs/components/prism-purescript';
import 'prismjs/components/prism-haxe';
import 'prismjs/components/prism-vala';
import 'prismjs/components/prism-odin';
import 'prismjs/components/prism-verilog';
import 'prismjs/components/prism-vhdl';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-regex';
import 'prismjs/components/prism-batch';
import 'prismjs/components/prism-smalltalk';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function highlightCode(code: string, prismKey: string): string {
  const grammar = Prism.languages[prismKey] || Prism.languages.clike || Prism.languages.javascript;
  if (!grammar) {
    return escapeHtml(code);
  }
  try {
    return Prism.highlight(code, grammar, prismKey);
  } catch {
    return escapeHtml(code);
  }
}
