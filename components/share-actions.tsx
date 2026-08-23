"use client";

import { useState } from "react";

export function ShareActions({ summary }: { summary: string }) {
  const [copied, setCopied] = useState(false);
  const href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(summary)}`;

  async function copySummary() {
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
      const copied = document.execCommand("copy");
      textArea.remove();
      setCopied(copied);
      if (copied) window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="share-actions">
      <a href={href} target="_blank" rel="noreferrer" className="share-primary">Share on X</a>
      <button type="button" onClick={copySummary}>{copied ? "Copied" : "Copy Market Check"}</button>
      <span className="sr-only" aria-live="polite">{copied ? "Market check copied to clipboard" : ""}</span>
    </div>
  );
}
