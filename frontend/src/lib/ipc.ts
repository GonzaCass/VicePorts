declare global {
  interface Window {
    ipc?: { postMessage: (msg: string) => void };
    __vpResolve?: (id: number, resp: { ok: boolean; data?: unknown; error?: string }) => void;
    __vpEvent?: (kind: string, data: unknown) => void;
  }
}

let ipcSeq = 1;
const pending = new Map<
  number,
  { resolve: (v: unknown) => void; reject: (e: Error) => void }
>();
const listeners = new Set<(kind: string, data: unknown) => void>();

window.__vpResolve = (id, resp) => {
  const entry = pending.get(id);
  if (!entry) return;
  pending.delete(id);
  if (resp.ok) entry.resolve(resp.data);
  else entry.reject(new Error(resp.error || "Unknown IPC error"));
};

window.__vpEvent = (kind, data) => {
  for (const fn of listeners) {
    try {
      fn(kind, data);
    } catch (err) {
      console.error("Event listener error:", err);
    }
  }
};

export function invoke<T = unknown>(cmd: string, payload: unknown = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!window.ipc) {
      reject(new Error("WebView2 IPC bridge unavailable"));
      return;
    }
    const id = ipcSeq++;
    pending.set(id, {
      resolve: resolve as (v: unknown) => void,
      reject,
    });
    window.ipc.postMessage(JSON.stringify({ id, cmd, payload }));
  });
}

export function onBackendEvent(fn: (kind: string, data: unknown) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
