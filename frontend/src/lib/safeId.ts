/// Correlation/trace id for IPC round trips — safe on ANY origin.
///
/// `crypto.randomUUID()` is secure-context-only (HTTPS/localhost). The
/// webchat is served over plain HTTP on a Tailscale IP
/// (http://100.102.113.118:8444), where `randomUUID` is `undefined` and a
/// bare call throws — and inside async handlers (`void upload(...)`) that
/// TypeError vanishes: the long-paste-to-_uploads path, image paste/drop,
/// and terminal ids all silently did nothing there. Four call sites
/// (confirm, files, mcp-app, model-picker) already hand-rolled fallbacks;
/// this is the one shared helper, so no call site has to know.
export function safeId(prefix = ""): string {
  const raw =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}-${raw}` : raw;
}
