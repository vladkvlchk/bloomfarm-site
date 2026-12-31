"use client";

import { useEffect, useState } from "react";
import { PROMPT } from "../prompt";
import { CheckIcon, CopyIcon } from "./icons";
import s from "./CopyPrompt.module.css";

/** The clipboard API needs https and the reader's consent. Without them, the old way through a hidden field works. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position:fixed;opacity:0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  }
}

export function CopyPrompt({ label, className }: { label: string; className: string }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");

  useEffect(() => {
    if (state === "ready") return;
    const timer = setTimeout(() => setState("ready"), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => setState((await copy(PROMPT)) ? "copied" : "failed")}
      >
        {/* both labels keep their place, so the button does not change its width */}
        <span className={s.labels} data-state={state}>
          <span className={s.ready} aria-hidden={state !== "ready"}>
            <CopyIcon />
            {label}
          </span>
          <span className={s.done} aria-hidden={state === "ready"}>
            {state === "failed" ? (
              "Copy it from the page"
            ) : (
              <>
                <CheckIcon />
                Paste it to your agent
              </>
            )}
          </span>
        </span>
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "The prompt is copied." : state === "failed" ? "The browser did not allow the copy." : ""}
      </span>
    </>
  );
}
