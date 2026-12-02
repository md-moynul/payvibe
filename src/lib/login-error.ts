export function formatRemainingDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(1, Math.ceil(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
}

export function formatLoginErrorMessage(code?: string | null): string {
  if (typeof code === "string") {
    if (code.startsWith("ip_rate_limited:")) {
      const seconds = Number(code.slice("ip_rate_limited:".length));
      if (Number.isFinite(seconds) && seconds > 0) {
        return `Too many login attempts from this IP address. Please try again in ${formatRemainingDuration(seconds)}.`;
      }
      return "Too many login attempts from this IP address. Please try again later.";
    }
  }

  return "Invalid email or password.";
}
