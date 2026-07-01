// src/hooks/useTaskFeed.ts
//
// Subscribes to the mock's WebSocket stream and dispatches every event into
// the tasks slice. Buffering for "event references an unloaded task" lives
// in the reducer (taskEventReceived); this hook's job is just the socket
// lifecycle: connect, parse, dispatch, reconnect on drop.
"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "@/store/store";
import { taskEventReceived } from "@/store/tasksSlice";
import type { TaskFeedEvent } from "@/types/task";

export type FeedConnectionState =
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed";

const MAX_BACKOFF_MS = 15_000;
const BASE_BACKOFF_MS = 500;

function isTaskFeedEvent(value: unknown): value is TaskFeedEvent {
  if (typeof value !== "object" || value === null) return false;
  const kind = (value as { kind?: unknown }).kind;
  return (
    kind === "task.updated" ||
    kind === "task.assigned" ||
    kind === "annotation.created"
  );
}

export function useTaskFeed(url: string) {
  const dispatch = useDispatch<AppDispatch>();
  const [connectionState, setConnectionState] =
    useState<FeedConnectionState>("connecting");

  // Refs, not state, for anything the reconnect loop needs across renders
  // without re-triggering the effect.
  const attemptRef = useRef(0);
  const closedByUsRef = useRef(false);
  const socketRef = useRef<WebSocket | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    closedByUsRef.current = false;

    function connect() {
      setConnectionState(attemptRef.current === 0 ? "connecting" : "reconnecting");
      const ws = new WebSocket(url);
      socketRef.current = ws;

      ws.onopen = () => {
        attemptRef.current = 0;
        setConnectionState("open");
      };

      ws.onmessage = (event) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          // Malformed frame: drop it, don't crash the socket handler.
          return;
        }
        if (isTaskFeedEvent(parsed)) {
          dispatch(taskEventReceived(parsed));
        }
      };

      ws.onclose = () => {
        socketRef.current = null;
        if (closedByUsRef.current) {
          setConnectionState("closed");
          return;
        }
        // Exponential backoff with a ceiling, so a dead server doesn't
        // spin the tab into a reconnect storm.
        const delay = Math.min(
          MAX_BACKOFF_MS,
          BASE_BACKOFF_MS * 2 ** attemptRef.current
        );
        attemptRef.current += 1;
        setConnectionState("reconnecting");
        timeoutRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose fires right after onerror for WebSocket; the reconnect
        // logic lives there so we don't double-schedule it here.
      };
    }

    connect();

    return () => {
      closedByUsRef.current = true;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      socketRef.current?.close();
    };
  }, [url, dispatch]);

  return connectionState;
}
