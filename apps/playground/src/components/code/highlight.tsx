import type { ReactNode } from "react";

export type CodeLang = "ts" | "bash" | "json";

const KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "const",
  "let",
  "async",
  "await",
  "return",
  "if",
  "throw",
  "new",
  "true",
  "false",
  "null",
  "default",
  "function",
]);

const SHELL_KEYWORDS = new Set(["pnpm", "export", "npx", "curl"]);

const TS_TOKEN_RE =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)/g;

const SH_TOKEN_RE =
  /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\$[A-Z_]+|--[a-z-]+)|([A-Za-z_][\w-]*)/g;

const JSON_TOKEN_RE =
  /("(?:[^"\\]|\\.)*")(\s*:)|("(?:[^"\\]|\\.)*")|(-?\b\d+(?:\.\d+)?\b)|\b(true|false|null)\b/g;

const TOKEN_CLASS = {
  comment: "text-neutral-500 italic",
  string: "text-emerald-400",
  number: "text-amber-300",
  keyword: "text-[#FF854F]",
  fn: "text-sky-300",
  flag: "text-amber-300",
  key: "text-orange-300",
  plain: "",
} as const;

type TokenKind = keyof typeof TOKEN_CLASS;

function classifyTsWord(word: string, nextChar: string): TokenKind {
  if (KEYWORDS.has(word)) return "keyword";
  if (nextChar === "(" || /^[A-Z]/.test(word)) return "fn";
  return "plain";
}

function classifyTsOrBash(match: RegExpExecArray, lang: "ts" | "bash", line: string): TokenKind {
  if (match[1]) return "comment";
  if (match[2]) return "string";
  if (match[3]) return lang === "ts" ? "number" : "flag";
  const word = match[4] ?? "";
  if (lang === "bash") return SHELL_KEYWORDS.has(word) ? "keyword" : "plain";
  return classifyTsWord(word, line.charAt(match.index + word.length));
}

function highlightJsonLine(line: string): ReactNode[] {
  const re = new RegExp(JSON_TOKEN_RE);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    if (m.index > cursor) nodes.push(line.slice(cursor, m.index));
    if (m[1]) {
      nodes.push(
        <span key={m.index} className={TOKEN_CLASS.key}>
          {m[1]}
        </span>,
        m[2]
      );
    } else {
      const kind: TokenKind = m[3] ? "string" : m[4] ? "number" : "keyword";
      nodes.push(
        <span key={m.index} className={TOKEN_CLASS[kind]}>
          {m[0]}
        </span>
      );
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < line.length) nodes.push(line.slice(cursor));
  return nodes;
}

function highlightLine(line: string, lang: CodeLang): ReactNode[] {
  if (lang === "json") return highlightJsonLine(line);
  const re = new RegExp(lang === "ts" ? TS_TOKEN_RE : SH_TOKEN_RE);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    if (match.index > cursor) nodes.push(line.slice(cursor, match.index));
    const kind = classifyTsOrBash(match, lang, line);
    nodes.push(
      kind === "plain" ? (
        match[0]
      ) : (
        <span key={match.index} className={TOKEN_CLASS[kind]}>
          {match[0]}
        </span>
      )
    );
    cursor = match.index + match[0].length;
  }
  if (cursor < line.length) nodes.push(line.slice(cursor));
  return nodes;
}

export function HighlightedCode({
  code,
  lang,
  compact = false,
}: {
  code: string;
  lang: CodeLang;
  compact?: boolean;
}) {
  const lines = code.split("\n");
  const sizeCls = compact ? "text-[11.5px] leading-[1.68]" : "text-[12.5px] leading-[1.72]";
  return (
    <pre className={`font-mono text-neutral-200 ${sizeCls}`}>
      <code>
        {lines.map((line, idx) => (
          <div key={idx} className="min-h-[1.68em] whitespace-pre">
            {line.length > 0 ? highlightLine(line, lang) : " "}
          </div>
        ))}
      </code>
    </pre>
  );
}
