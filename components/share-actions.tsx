"use client";

import { useState } from "react";

export function ShareActions({ summary }: { summary: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(summary)}`;

  async function copySummary() {
    setManual(false);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = summary;
      textArea.setAttribute("readonly", "");
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        const success = document.execCommand("copy");
        setCopied(success);
        setManual(!success);
        if (success) window.setTimeout(() => setCopied(false), 1800);
      } catch {
        setManual(true);
      } finally {
        textArea.remove();
      }
    }
  }

  return (
    <div>
      <div className="share-actions">
        <a href={href} target="_blank" rel="noreferrer" className="share-primary">
          Share on X
        </a>
        <button type="button" onClick={copySummary}>
          {copied ? "Copied" : "Copy Market Check"}
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? "Market check copied to clipboard" : ""}
        </span>
      </div>
      {manual && (
        <label className="manual-copy" role="status">
          자동 복사가 차단됐습니다. 직접 복사해 주세요.
          <textarea readOnly value={summary} onFocus={(event) => event.target.select()} rows={7} />
        </label>
      )}
    </div>
  );
}
