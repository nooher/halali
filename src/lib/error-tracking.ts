// error-tracking.ts — minimal local-only error capture. No external service:
// Halali runs offline by design, so errors are logged to console + kept in a
// small in-memory ring buffer for an eventual diagnostics view.

interface CapturedError {
  message: string;
  stack?: string;
  context?: Record<string, unknown>;
  timestamp: number;
}

const MAX_ENTRIES = 50;
let buffer: CapturedError[] = [];

export function captureError(error: Error, context?: Record<string, unknown>): void {
  buffer.push({ message: error.message, stack: error.stack, context, timestamp: Date.now() });
  if (buffer.length > MAX_ENTRIES) buffer = buffer.slice(-MAX_ENTRIES);
  console.error(error, context);
}

export function initErrorTracking(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (e) => captureError(e.error instanceof Error ? e.error : new Error(e.message)));
  window.addEventListener('unhandledrejection', (e) => {
    const reason = e.reason instanceof Error ? e.reason : new Error(String(e.reason));
    captureError(reason, { unhandledRejection: true });
  });
}

export function getRecentErrors(): CapturedError[] {
  return [...buffer];
}
