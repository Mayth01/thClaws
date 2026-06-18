/**
 * RunningChip — header indicator that an agent turn is in flight.
 *
 * Shows nothing when idle. When busy, shows a pulsing dot, elapsed
 * time, and the last `[i/N] subject — verdict` progress line the
 * engine extracted from the text stream. Click to attach to the
 * running session (sends `/load <id>` through the normal shell
 * input path).
 *
 * Companion to `useBusyState` — see dev-plan/36.
 */
import { useEffect, useState } from "react";
import { send } from "../hooks/useIPC";
import { useBusyState } from "../hooks/useBusyState";

function fmtElapsed(startedAtMs: number): string {
  const s = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return `${m}m${rem}s`;
  const h = Math.floor(m / 60);
  return `${h}h${m % 60}m`;
}

export function RunningChip() {
  const { busy, sessionId, startedAtMs } = useBusyState();
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [busy]);

  const elapsed = startedAtMs ? fmtElapsed(startedAtMs) : "";
  const onClick = () => {
    if (sessionId) {
      send({ type: "shell_input", text: `/load ${sessionId}` });
    }
  };

  return (
    <button
      onClick={onClick}
      title={
        sessionId
          ? `Running ${elapsed} — session ${sessionId} — click to attach`
          : busy
            ? "Agent running"
            : "Idle"
      }
      className="running-chip flex items-center gap-1.5 rounded text-xs font-medium"
      style={{
        background: busy
          ? "rgba(95, 179, 179, 0.15)"
          : "rgba(128, 128, 128, 0.08)",
        color: busy ? "var(--accent, #5fb3b3)" : "#555",
        border: busy
          ? "1px solid rgba(95, 179, 179, 0.45)"
          : "1px solid rgba(128, 128, 128, 0.15)",
        cursor: sessionId ? "pointer" : "default",
        padding: "1px 6px",
        minWidth: 24,
        justifyContent: "center",
      }}
    >
      <span
        className="running-chip-dot"
        style={{
          display: "inline-block",
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: "currentColor",
          animation: busy ? "running-chip-pulse 1.6s ease-in-out infinite" : "none",
        }}
      />
      {elapsed}
    </button>
  );
}
