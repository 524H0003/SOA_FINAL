import {
  createHighlighterCore,
  type GrammarState,
  type HighlighterCore,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

// Add the languages you need. Each one loads the first time it is used.
const languages = {
  bash: () => import("shiki/langs/shellscript.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

type LanguageName = keyof typeof languages;
type LanguageLoader = () => ReturnType<(typeof languages)["bash"]>;

const languageKeyMap = new Map<string, LanguageName>([
  ["bash", "bash"],
  ["css", "css"],
  ["diff", "diff"],
  ["html", "html"],
  ["javascript", "javascript"],
  ["json", "json"],
  ["jsx", "jsx"],
  ["markdown", "markdown"],
  ["python", "python"],
  ["sql", "sql"],
  ["tsx", "tsx"],
  ["typescript", "typescript"],
  ["yaml", "yaml"],
]);

const aliasMap = new Map<string, LanguageName>([
  ["js", "javascript"],
  ["md", "markdown"],
  ["py", "python"],
  ["sh", "bash"],
  ["shell", "bash"],
  ["shellscript", "bash"],
  ["ts", "typescript"],
  ["yml", "yaml"],
  ["zsh", "bash"],
]);

function getLanguageLoader(lang: LanguageName): LanguageLoader {
  switch (lang) {
    case "bash":
      return languages.bash;
    case "css":
      return languages.css;
    case "diff":
      return languages.diff;
    case "html":
      return languages.html;
    case "javascript":
      return languages.javascript;
    case "json":
      return languages.json;
    case "jsx":
      return languages.jsx;
    case "markdown":
      return languages.markdown;
    case "python":
      return languages.python;
    case "sql":
      return languages.sql;
    case "tsx":
      return languages.tsx;
    case "typescript":
      return languages.typescript;
    case "yaml":
      return languages.yaml;
  }
}

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighterCore({
    themes: [
      import("shiki/themes/github-light.mjs"),
      import("shiki/themes/github-dark.mjs"),
    ],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });

  return highlighter;
}

function getLanguage(language: string): LanguageName | "ansi" | null {
  const name = language.toLowerCase();

  if (name === "ansi") {
    return name;
  }

  return languageKeyMap.get(name) ?? aliasMap.get(name) ?? null;
}

function applyTokenStyle(
  el: HTMLSpanElement | null,
  htmlStyle?: Record<string, string>,
) {
  if (!el || !htmlStyle) {
    return;
  }
  for (const [prop, val] of Object.entries(htmlStyle)) {
    el.style.setProperty(prop, val);
  }
}

/**
 * Loads a language and returns a highlighter for it, or null for a language
 * that is not listed.
 * @param language - The language identifier (e.g., "typescript", "python", "bash")
 * @returns A highlighter object with a highlight function, or null if language is not supported
 */
export async function loadHighlighter(language: string) {
  const lang = getLanguage(language);

  if (!lang) {
    return null;
  }

  const shiki = await getHighlighter();

  if (lang !== "ansi" && !shiki.getLoadedLanguages().includes(lang)) {
    await shiki.loadLanguage(getLanguageLoader(lang));
  }

  return {
    // Returns one React node per line, and the grammar state after the last
    // line. Pass that state back to continue where the code left off.
    highlight(code: string, state?: GrammarState) {
      const tokenize = (text: string) =>
        shiki.codeToTokens(text, {
          lang,
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
          grammarState: state,
        }).tokens;

      // ANSI has no grammar state, so each line is tokenized on its own and
      // gets the same colors whether it arrives in one piece or streams.
      const tokens =
        lang === "ansi"
          ? code.split("\n").flatMap((line) => tokenize(line))
          : tokenize(code);

      return {
        lines: tokens.map((line) =>
          line.map((token, index) => (
            <span
              key={index}
              ref={(el) => applyTokenStyle(el, token.htmlStyle)}
              className="text-(--shiki-light) dark:text-(--shiki-dark)"
            >
              {token.content}
            </span>
          )),
        ),
        state: shiki.getLastGrammarState(tokens),
      };
    },
  };
}

/**
 * Returns highlighted code as React nodes, or null for a language that is not listed.
 * @param code - The source code to highlight
 * @param language - The language identifier (e.g., "typescript", "python", "bash")
 * @returns Array of React nodes representing highlighted lines,
 *   or null if language is not supported
 */
export async function highlightCode(code: string, language: string) {
  const highlighter = await loadHighlighter(language);

  return highlighter ? highlighter.highlight(code).lines : null;
}
