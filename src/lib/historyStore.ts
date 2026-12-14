import { AuditReport } from "@/types/audit";

const KEY = "reelaudit_history_v1";

export function loadHistory(): AuditReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAuditToHistory(report: AuditReport): AuditReport[] {
  if (typeof window === "undefined") return [];
  const current = loadHistory().filter((item) => item.id !== report.id);
  // Strip heavy base64 keyframes slightly if localStorage is tight; keep first 4 thumbnails
  const compact: AuditReport = {
    ...report,
    telemetry: {
      ...report.telemetry,
      keyframes: report.telemetry.keyframes.slice(0, 4),
    },
  };
  const next = [compact, ...current].slice(0, 20);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // If quota exceeded, store without keyframes
    const slim = next.map((r, i) =>
      i === 0 ? { ...r, telemetry: { ...r.telemetry, keyframes: [] } } : { ...r, telemetry: { ...r.telemetry, keyframes: [] } }
    );
    try {
      window.localStorage.setItem(KEY, JSON.stringify(slim));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteAuditFromHistory(id: string): AuditReport[] {
  if (typeof window === "undefined") return [];
  const next = loadHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getAuditById(id: string): AuditReport | null {
  return loadHistory().find((item) => item.id === id) || null;
}
