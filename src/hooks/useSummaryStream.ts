// src/hooks/useSummaryStream.ts
//
// The mock's /summary endpoint is real SSE (Content-Type: text/event-stream),
// so EventSource is the right primitive — it parses the `data:`/`event:`
// framing for us instead of us hand-rolling a fetch+ReadableStream parser.
//
// Each `data:` payload is a JSON-encoded markdown chunk (see server.js —
// it wraps each chunk in JSON.stringify because chunks contain newlines).
// A final `event: done` frame signals completion.
"use client";

import { useEffect, useRef, useState } from "react";

export type SummaryStatus = "idle" | "streaming" | "done" | "error";

export function useSummaryStream(taskId: string | null, apiBase: string) {
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<SummaryStatus>("idle");
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    // Always tear down the previous stream first — this IS the "switching
    // tasks mid-stream cancels the old one" requirement. Without this, a
    // slow chunk from task A could land after the user has selected task B
    // and get appended to B's summary.
    esRef.current?.close();
    esRef.current = null;
    setContent("");

    if (!taskId) {
      setStatus("idle");
      return;
    }

    setStatus("streaming");
    const es = new EventSource(`${apiBase}/api/tasks/${taskId}/summary`);
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const chunk: string = JSON.parse(event.data);
        setContent((prev) => prev + chunk);
      } catch {
        // Malformed frame — ignore it, keep the stream alive for the rest.
      }
    };

    es.addEventListener("done", () => {
      setStatus("done");
      es.close();
    });

    es.onerror = () => {
      // EventSource auto-reconnects by default on transient errors, which
      // we don't want here (the server-side stream is a one-shot job, not
      // a durable channel) — close it explicitly and surface the error.
      setStatus("error");
      es.close();
    };

    return () => {
      es.close();
    };
  }, [taskId, apiBase]);

  return { content, status };
}
