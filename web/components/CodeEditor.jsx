"use client";

import { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { useTheme } from "next-themes";
import { useLanguage } from "@/components/LanguageContext";
import { emit, on } from "@/lib/socket";

function protectMathBrackets(expression) {
  return expression.replaceAll("[", "\\lbrack ").replaceAll("]", "\\rbrack ");
}

function withMathDelimiters(source) {
  return source
    .replace(/\\+\[([\s\S]*?)\\+\]/g, (_, expression) => `\n$$\n${protectMathBrackets(expression.trim())}\n$$\n`)
    .replace(/\\+\(([\s\S]*?)\\+\)/g, (_, expression) => `$${protectMathBrackets(expression.trim())}$`);
}

function formatMarkdown(source) {
  return withMathDelimiters(source);
}

function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const fromNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node;
    if (el.classList.contains("katex") || el.classList.contains("katex-display")) {
      const tex = el.querySelector("annotation[encoding='application/x-tex']");
      if (!tex) return "";
      const display = el.classList.contains("katex-display") || el.querySelector(".katex-display");
      const expression = tex.textContent.trim();
      return display ? `\n$$\n${expression}\n$$\n` : `$${expression}$`;
    }
    if (el.tagName === "PRE") {
      return `\n\`\`\`python\n${el.innerText.replace(/\n$/, "")}\n\`\`\`\n`;
    }
    if (el.tagName === "BR") return "\n";
    const inner = [...el.childNodes].map(fromNode).join("");
    if (/^H[1-6]$/.test(el.tagName)) return `\n${"#".repeat(Number(el.tagName[1]))} ${inner.trim()}\n`;
    if (el.tagName === "P") return `\n${inner.trim()}\n`;
    if (el.tagName === "LI") return `\n- ${inner.trim()}`;
    if (el.tagName === "STRONG" || el.tagName === "B") return `**${inner}**`;
    if (el.tagName === "EM" || el.tagName === "I") return `*${inner}*`;
    if (el.tagName === "CODE") return `\`${inner}\``;
    return inner;
  };

  return fromNode(doc.body).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export default function CodeEditor() {
  const [code, setCode] = useState("// Start writing your code...");
  const { language, preview } = useLanguage();
  const { resolvedTheme } = useTheme();

  const debounceRef = useRef(null);
  const remoteCodeRef = useRef(null);

  const handleChange = (value) => {
    const next = value || "";
    setCode(next);

    if (remoteCodeRef.current === next) {
      remoteCodeRef.current = null;
      return;
    }

    clearTimeout(debounceRef.current);

    const debounceMs = Number(process.env.NEXT_PUBLIC_CODE_DEBOUNCE_MS) || 10;

    debounceRef.current = setTimeout(() => {
      emit("code:change", next);
    }, debounceMs);
  };

  useEffect(() => {
    const onUpdate = (next) => {
      if (typeof next !== "string") return;
      remoteCodeRef.current = next;
      setCode(next);
    };

    const unsubscribe = on("code:update", onUpdate);

    return () => {
      clearTimeout(debounceRef.current);
      unsubscribe();
    };
  }, []);

  const markdown = language === "markdown";
  const markdownRef = useRef(markdown);
  markdownRef.current = markdown;

  const onMount = (editor) => {
    editor.getDomNode()?.addEventListener(
      "paste",
      (event) => {
        if (!markdownRef.current) return;
        const html = event.clipboardData?.getData("text/html") || "";
        if (!html.includes("katex") && !html.includes("<pre")) return;
        event.preventDefault();
        event.stopPropagation();
        const text = htmlToMarkdown(html);
        editor.executeEdits("paste-markdown", [
          { range: editor.getSelection(), text, forceMoveMarkers: true },
        ]);
      },
      true,
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 [&_.monaco-editor]:cursor-default [&_.monaco-editor_.view-lines]:cursor-default [&_.monaco-editor_.view-line]:cursor-default">
        {markdown && preview ? (
          <div
            className="markdown-preview h-full overflow-auto bg-background p-6 text-foreground"
            style={{ fontSize: Number(process.env.FONT_SIZE_FOR_PREVIEW) || 16 }}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {formatMarkdown(code)}
            </ReactMarkdown>
          </div>
        ) : (
        <Editor
          height="100%"
          width="100%"
          language={language}
          value={code}
          onMount={onMount}
          onChange={handleChange}
          theme={resolvedTheme === "light" ? "light" : "vs-dark"}
          options={{
            minimap: {
              enabled: false,
            },
            fontSize: 14,
            automaticLayout: true,
            wordWrap: "on",
          }}
        />
        )}
      </div>
    </div>
  );
}