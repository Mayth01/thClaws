import { useEffect, useRef, useState } from "react";
import { send, subscribe } from "../hooks/useIPC";

// ── types ────────────────────────────────────────────────────────────

interface AgentInfo {
  name: string;
  status: string;   // "idle" | "active" | "working" | "paused" | "stopped"
  task: string | null;
}

// ── helpers ──────────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  working: "var(--warning)",
  active:  "var(--accent)",
  idle:    "var(--text-secondary)",
  paused:  "#888",
  stopped: "#e57373",
};

function statusColor(s: string): string {
  return STATUS_COLOR[s] ?? "var(--text-secondary)";
}

function isLive(s: string): boolean {
  return s === "working" || s === "active";
}

function isPaused(s: string): boolean {
  return s === "paused";
}

// ── JibiBlob ─────────────────────────────────────────────────────────
// Small animated blob that wiggles when the agent is active and idles
// otherwise. "Jibi" = tiny alive indicator.

const JIBI_STYLE = `
@keyframes jibi {
  0%   { transform: rotate(0deg)   scale(1);    }
  20%  { transform: rotate(-8deg)  scale(1.15); }
  40%  { transform: rotate(8deg)   scale(0.9);  }
  60%  { transform: rotate(-5deg)  scale(1.1);  }
  80%  { transform: rotate(4deg)   scale(0.95); }
  100% { transform: rotate(0deg)   scale(1);    }
}
@keyframes jibipause {
  0%, 100% { opacity: 0.4; }
  50%       { opacity: 0.7; }
}
`;

function JibiBlob({ status }: { status: string }) {
  const live    = isLive(status);
  const paused  = isPaused(status);

  const style: React.CSSProperties = {
    display: "inline-block",
    width: 14,
    height: 14,
    borderRadius: "40% 60% 55% 45% / 50% 45% 55% 50%",
    background: statusColor(status),
    flexShrink: 0,
    animation: live
      ? "jibi 0.7s ease-in-out infinite"
      : paused
      ? "jibipause 1.5s ease-in-out infinite"
      : "none",
    opacity: live ? 1 : paused ? 0.5 : 0.35,
    transition: "background 0.3s, opacity 0.3s",
  };

  return <span style={style} />;
}

// ── AgentRow ─────────────────────────────────────────────────────────

function AgentRow({ agent }: { agent: AgentInfo }) {
  const isLead = agent.name === "lead";

  function handlePause() {
    send({ type: "team_pause", agent: agent.name });
  }
  function handleResume() {
    send({ type: "team_resume", agent: agent.name });
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        padding: "6px 8px",
        borderBottom: "1px solid var(--border)",
      }}
    >
      {/* Top row: blob + name + status badge + buttons */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <JibiBlob status={agent.status} />

        <span
          style={{
            flex: 1,
            fontSize: 11,
            fontWeight: 500,
            color: isLead ? "var(--accent)" : "var(--text-primary)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {isLead ? "lead" : agent.name}
        </span>

        <span
          style={{
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            color: statusColor(agent.status),
            opacity: 0.85,
          }}
        >
          {agent.status}
        </span>

        {/* Pause / Resume — not shown for lead (can't pause yourself) */}
        {!isLead && (
          <div style={{ display: "flex", gap: 3 }}>
            {!isPaused(agent.status) ? (
              <button
                onClick={handlePause}
                title={`Pause ${agent.name}`}
                style={{
                  padding: "1px 5px",
                  borderRadius: 3,
                  fontSize: 9,
                  background: "var(--bg-tertiary)",
                  color: "var(--text-secondary)",
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  lineHeight: 1.6,
                }}
              >
                ⏸
              </button>
            ) : (
              <button
                onClick={handleResume}
                title={`Resume ${agent.name}`}
                style={{
                  padding: "1px 5px",
                  borderRadius: 3,
                  fontSize: 9,
                  background: "var(--accent-dim)",
                  color: "var(--accent-fg)",
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  lineHeight: 1.6,
                }}
              >
                ▶
              </button>
            )}
          </div>
        )}
      </div>

      {/* Task subtitle */}
      {agent.task && (
        <div
          style={{
            fontSize: 10,
            color: "var(--text-secondary)",
            paddingLeft: 20,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={agent.task}
        >
          {agent.task}
        </div>
      )}
    </div>
  );
}

// ── TeamStatusSidebar ─────────────────────────────────────────────────

export function TeamStatusSidebar() {
  const [agents, setAgents]     = useState<AgentInfo[]>([]);
  const [hasTeam, setHasTeam]   = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const styleInjected = useRef(false);

  // Inject CSS keyframes once
  useEffect(() => {
    if (styleInjected.current) return;
    styleInjected.current = true;
    const tag = document.createElement("style");
    tag.textContent = JIBI_STYLE;
    document.head.appendChild(tag);
  }, []);

  // Poll team_list every 2 s + subscribe to team_status push
  useEffect(() => {
    function handleMsg(msg: Record<string, unknown>) {
      if (msg.type !== "team_status") return;
      setHasTeam(Boolean(msg.has_team));
      if (!Array.isArray(msg.agents)) return;
      setAgents(
        (msg.agents as Record<string, unknown>[]).map((a) => ({
          name:   String(a.name   ?? "?"),
          status: String(a.status ?? "idle"),
          task:   a.task ? String(a.task) : null,
        }))
      );
    }
    const unsub = subscribe(handleMsg);
    send({ type: "team_list" });
    const id = setInterval(() => send({ type: "team_list" }), 2000);
    return () => { unsub(); clearInterval(id); };
  }, []);

  if (!hasTeam || agents.length === 0) return null;

  // Put lead first, sort rest alphabetically
  const sorted = [...agents].sort((a, b) => {
    if (a.name === "lead") return -1;
    if (b.name === "lead") return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div
      style={{
        width: collapsed ? 28 : 180,
        minWidth: collapsed ? 28 : 180,
        display: "flex",
        flexDirection: "column",
        borderLeft: "1px solid var(--border)",
        background: "var(--bg-secondary)",
        transition: "width 0.15s ease, min-width 0.15s ease",
        overflow: "hidden",
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "5px 8px",
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-tertiary)",
          flexShrink: 0,
          cursor: "pointer",
        }}
        onClick={() => setCollapsed((v) => !v)}
        title={collapsed ? "Expand team status" : "Collapse team status"}
      >
        {!collapsed && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              color: "var(--text-secondary)",
            }}
          >
            Team
          </span>
        )}
        <span
          style={{
            fontSize: 11,
            color: "var(--text-secondary)",
            marginLeft: collapsed ? "auto" : 0,
            marginRight: collapsed ? "auto" : 0,
            lineHeight: 1,
          }}
        >
          {collapsed ? "›" : "‹"}
        </span>
      </div>

      {/* Agent list */}
      {!collapsed && (
        <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
          {sorted.map((agent) => (
            <AgentRow key={agent.name} agent={agent} />
          ))}
        </div>
      )}
    </div>
  );
}
