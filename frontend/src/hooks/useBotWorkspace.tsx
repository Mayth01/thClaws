import { createContext, useContext } from "react";
import type { BotStatus } from "../components/BotRail";

/// Read-only view of the workspace host's bot list, provided by
/// `BotShell` (the only component that owns the polling loop and the
/// busy/unread flags). Consumers: `MobilePanelDrawer` → `AgentsSidebar`
/// — the mobile surface where the desktop rail is hidden.
///
/// `null` context = not a workspace host (single-bot `--serve`, or the
/// pre-decide paint) → consumers render nothing instead of a dead tab.

export type BotWorkspace = {
  bots: BotStatus[];
  active: string | null;
  /// Switch the visible bot (same path the rail's tap uses — IPC on
  /// desktop, local state + setActiveBot over the socket).
  select: (slug: string) => void;
  /// Open the workspace manager (add / remove / restart agents).
  openHost: () => void;
};

const BotWorkspaceContext = createContext<BotWorkspace | null>(null);

export const BotWorkspaceProvider = BotWorkspaceContext.Provider;

export function useBotWorkspace(): BotWorkspace | null {
  return useContext(BotWorkspaceContext);
}
