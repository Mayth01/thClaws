import { useCallback, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { TodoSidebar } from "./TodoSidebar";
import { PlanSidebar } from "./PlanSidebar";
import { ResearchSidebar } from "./ResearchSidebar";
import { GoalSidebar } from "./GoalSidebar";
import { AgentsSidebar } from "./AgentsSidebar";
import { useBotWorkspace } from "../hooks/useBotWorkspace";

/// Mobile-only pull-down drawer for the right-edge panels (Goal /
/// Todo / Plan / Research) that on desktop render as fixed 240-300px
/// columns next to Chat — plus, since T1, the Agents list (the mobile
/// re-homing of the desktop rail; hidden ≥640px where the rail lives).
/// A phone screen is tall, not wide — a side column there just
/// squeezes Chat into a sliver — so on mobile these instead live here:
/// a slim always-visible tab strip directly under the top tab bar,
/// draggable down to reveal (default 50% of the screen height,
/// expandable to 85% — never the full screen, so Chat stays reachable
/// underneath) and up to hide.
///
/// All panels stay mounted at all times (just height-collapsed
/// when closed) so their IPC subscriptions (`chat_todo_update` etc.)
/// keep listening — that's what lets a fresh update auto pull the
/// drawer open even while it's closed. Each panel is the same
/// component used on desktop, rendered in `embedded` mode (see
/// TodoSidebar/PlanSidebar/ResearchSidebar/GoalSidebar) — same data
/// logic, no chrome duplication.

type PanelId = "todos" | "plan" | "research" | "goal" | "agents";

const PANELS: { id: PanelId; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "plan", label: "Plan" },
  { id: "research", label: "Research" },
  { id: "goal", label: "Goal" },
];

const CLOSED = 0;
const HALF = 50;
const EXPANDED = 85;
const SNAP_POINTS = [CLOSED, HALF, EXPANDED];

function nearestSnap(pct: number): number {
  let nearest = SNAP_POINTS[0];
  let best = Infinity;
  for (const p of SNAP_POINTS) {
    const d = Math.abs(p - pct);
    if (d < best) {
      best = d;
      nearest = p;
    }
  }
  return nearest;
}

export function MobilePanelDrawer() {
  const [heightPct, setHeightPct] = useState<number>(CLOSED);
  const [activeTab, setActiveTab] = useState<PanelId>("todos");
  // Panels that fired an update while a DIFFERENT tab was active and
  // the drawer was already open — a small dot on their tab instead of
  // yanking focus away from whatever the user is currently reading.
  const [unseen, setUnseen] = useState<Set<PanelId>>(new Set());
  // The Agents tab exists only in a workspace host (desktop keeps the
  // rail there — same data, different surface).
  const ws = useBotWorkspace();
  const tabs = ws ? [...PANELS, { id: "agents" as PanelId, label: "Agents" }] : PANELS;

  const contentRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ startY: number; startHeight: number } | null>(null);

  const commit = useCallback((pct: number) => {
    setHeightPct(nearestSnap(pct));
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = { startY: e.clientY, startHeight: heightPct };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || !contentRef.current) return;
    const deltaPct = ((e.clientY - dragging.current.startY) / window.innerHeight) * 100;
    const next = Math.max(CLOSED, Math.min(EXPANDED, dragging.current.startHeight + deltaPct));
    // Direct style mutation during drag (no React re-render per pixel of
    // movement) so the gesture stays smooth — transform/height changes
    // only hit React state once, on release, via commit().
    contentRef.current.style.height = `${next}vh`;
  };

  const onPointerUp = () => {
    if (!dragging.current || !contentRef.current) return;
    dragging.current = null;
    const current = parseFloat(contentRef.current.style.height) || CLOSED;
    commit(current);
  };

  const onPanelUpdate = useCallback(
    (panel: PanelId) => () => {
      setHeightPct((h) => {
        if (h === CLOSED) {
          setActiveTab(panel);
          return HALF;
        }
        return h;
      });
      setActiveTab((current) => {
        if (current !== panel) {
          setUnseen((prev) => new Set(prev).add(panel));
        }
        return current;
      });
    },
    [],
  );

  const selectTab = (panel: PanelId) => {
    setActiveTab(panel);
    setUnseen((prev) => {
      if (!prev.has(panel)) return prev;
      const next = new Set(prev);
      next.delete(panel);
      return next;
    });
    setHeightPct((h) => (h === CLOSED ? HALF : h));
  };

  const toggle = () => setHeightPct((h) => (h === CLOSED ? HALF : CLOSED));
  const isOpen = heightPct > 0;

  return (
    <div
      className="sm:hidden shrink-0"
      style={{
        background: "var(--bg-secondary)",
        borderBottom: isOpen ? "1px solid var(--border)" : "none",
      }}
    >
      {/* Handle + tab strip — always visible, drag target for the
          gesture, tap target for toggling and switching tabs. */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="flex items-center gap-1 px-2 select-none"
        style={{ height: "34px", touchAction: "none", cursor: "grab" }}
      >
        <button
          type="button"
          onClick={toggle}
          className="p-1 rounded shrink-0"
          style={{ color: "var(--text-secondary)" }}
          aria-label={isOpen ? "Hide panels" : "Show panels"}
        >
          <ChevronUp
            size={14}
            style={{ transform: isOpen ? "none" : "rotate(180deg)", transition: "transform 0.2s" }}
          />
        </button>
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectTab(p.id)}
              className="px-2 py-1 rounded text-[10px] uppercase tracking-wider shrink-0 relative"
              style={{
                background: isOpen && activeTab === p.id ? "var(--bg-tertiary)" : "transparent",
                color: isOpen && activeTab === p.id ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {p.label}
              {unseen.has(p.id) && (
                <span
                  className="absolute rounded-full"
                  style={{
                    width: "5px",
                    height: "5px",
                    top: "3px",
                    right: "3px",
                    background: "var(--accent)",
                  }}
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content — height-driven by drag/snap state. Panels stay
          mounted underneath even at height 0 so their subscriptions
          keep listening; overflow hidden means a closed drawer takes
          no visible/scrollable space. */}
      <div
        ref={contentRef}
        style={{
          height: `${heightPct}vh`,
          overflow: isOpen ? "auto" : "hidden",
          transition: dragging.current ? "none" : "height 0.2s ease",
        }}
      >
        <div style={{ height: "100%", display: activeTab === "todos" ? "block" : "none" }}>
          <TodoSidebar embedded onClose={() => setHeightPct(CLOSED)} onUpdate={onPanelUpdate("todos")} />
        </div>
        <div style={{ height: "100%", display: activeTab === "plan" ? "block" : "none" }}>
          <PlanSidebar embedded onClose={() => setHeightPct(CLOSED)} onUpdate={onPanelUpdate("plan")} />
        </div>
        <div style={{ height: "100%", display: activeTab === "research" ? "block" : "none" }}>
          <ResearchSidebar
            embedded
            onClose={() => setHeightPct(CLOSED)}
            onUpdate={onPanelUpdate("research")}
          />
        </div>
        <div style={{ height: "100%", display: activeTab === "goal" ? "block" : "none" }}>
          <GoalSidebar embedded onUpdate={onPanelUpdate("goal")} />
        </div>
        <div style={{ height: "100%", display: activeTab === "agents" ? "block" : "none" }}>
          <AgentsSidebar onClose={() => setHeightPct(CLOSED)} />
        </div>
      </div>
    </div>
  );
}
