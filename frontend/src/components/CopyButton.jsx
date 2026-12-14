import { useState } from "react";

export default function CopyButton({
  text,
  label = "Copy link",
  className = "btn btn-secondary btn-sm",
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked: fall back to a manual copy box
      window.prompt("Copy this link:", text);
    }
  };

  return (
    <button type="button" className={className} onClick={copy}>
      {copied ? "Copied" : label}
    </button>
  );
}
