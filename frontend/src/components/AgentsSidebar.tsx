import { AlertTriangle, Settings2 } from "lucide-react";
import { useBotWorkspace } from "../hooks/useBotWorkspace";

/// Agent switcher in the sidebar class (TodoSidebar/PlanSidebar shape):
/// vertical status list, `embedded` inside `MobilePanelDrawer` — the
/// mobile re-homing of `BotRail` (T1, fork-optimization plan §T1).
/// Carries everything the rail knew: bots.json order, active highlight,
/// per-bot finished-dot (solid = finished-unread, pulsing = busy) and
/// crash warning, tap-to-switch. Nothing dropped, only re-homed.
///
/// Desktop ≥640px keeps the rail; this renders only where the drawer
/// lives. No workspace host → renders nothing (the tab is hidden too).

export function AgentsSidebar({
  embedded = true,
  onClose,
}: {
  /// Drawer mode (only mode today): fills its container; the drawer's
  /// pull gesture owns show/hide, not this component.
  embedded?: boolean;
  /// Embedded only: selecting an agent also closes the drawer so the
  /// user lands straight in that agent's chat.
  onClose?: () => void;
}) {
  const ws = useBotWorkspace();
  if (!ws || !embedded) return null;

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: "var(--bg-secondary)" }}
    >
      <div
        className="flex items-center justify-between px-3 py-2 border-b shrink-0"
        style={{ borderColor: "var(--border)" }}
      >
        <div
          className="text-[10px] uppercase tracking-wider"
          style={{ color: "var(--text-secondary)" }}
        >
          Agents
        </div>
        <button
          type="button"
          onClick={ws.openHost}
          className="p-0.5 rounded hover:bg-white/10"
          style={{ color: "var(--text-secondary)" }}
          title="Workspace — add, remove or restart agents"
          aria-label="Workspace settings"
        >
          <Settings2 size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <ul className="px-2 py-2 space-y-1">
          {ws.bots.map((b) => {
            const isActive = b.slug === ws.active;
            const broken = b.state === "crash_looped";
            return (
              <li key={b.slug}>
                <button
                  type="button"
                  onClick={() => {
                    ws.select(b.slug);
                    onClose?.();
                  }}
                  className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left transition-colors"
                  style={{
                    background: isActive ? "var(--bg-tertiary)" : "transparent",
                  }}
                  aria-current={isActive ? "true" : undefined}
                >
                  <span
                    className="relative w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[11px] font-semibold"
                    style={{
                      background: isActive
                        ? "var(--accent)"
                        : "var(--bg-tertiary)",
                      color: isActive
                        ? "var(--accent-fg)"
                        : "var(--text-secondary)",
                    }}
                  >
                    {initials(b.name)}
                    {broken ? (
                      <AlertTriangle
                        size={10}
                        className="absolute -top-1 -right-1 text-[var(--warning)]"
                      />
                    ) : (b.unread || b.busy) && !isActive ? (
                      <span
                        className={
                          "absolute top-0 right-0 w-2 h-2 rounded-full bg-[var(--accent)] " +
                          (b.busy && !b.unread ? "animate-pulse" : "")
                        }
                      />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex flex-col">
                    <span
                      className="text-xs font-medium truncate"
                      style={{
                        color: isActive
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {b.name}
                    </span>
                    <span
                      className="text-[10px] truncate"
                      style={{ color: "var(--text-secondary)", opacity: 0.7 }}
                    >
                      {broken ? "crash-looped" : b.busy ? "working…" : b.state}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Two letters is enough to tell agents apart — same rule as the rail. */
function initials(name: string): string {
  const parts = name.split(/[-_\s]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}
