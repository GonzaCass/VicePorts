import type { PortId } from "./types";

export const PORTWATCH_URL = "https://portwatch-vi.xyz/lab/";
export const BOGDY_BENCHMARKS_URL = "https://victorybogdy.com/en/benchmarks";

type PortFacts = {
  gpu: string;
  lab?: { score: number; fps: number };
  fg?: { displayed: number; rendered: number; setup: string };
};

// PortWatch VI Lab snapshot, 2026-12-25 22:52 UTC. Baseline uses ray tracing and no FG.
export const PORT_FACTS: Record<PortId, PortFacts> = {
  bogdy: {
    gpu: "gpuBogdy",
    lab: { score: 94.7, fps: 30.1 },
    fg: { displayed: 59.5, rendered: 29.8, setup: "v3.1.0 · RX 9070 · 4K · FSR Balanced · RT" },
  },
  lmb: { gpu: "gpuLmb", lab: { score: 93.9, fps: 28 } },
  coroq: { gpu: "gpuCoroq", lab: { score: 92.7, fps: 27 } },
  darner: { gpu: "gpuDarner", lab: { score: 92.4, fps: 27.7 } },
  suspect: { gpu: "gpuSuspect", lab: { score: 91.6, fps: 25.5 } },
  rdna: { gpu: "gpuRdna", lab: { score: 90.8, fps: 32.8 } },
  continued: { gpu: "gpuContinued" },
  tequila: { gpu: "gpuTequila" },
  vipt: { gpu: "gpuVipt" },
  cnf: { gpu: "gpuLarpCity", lab: { score: 86.2, fps: 22.7 } },
  hustler: { gpu: "gpuHustler" },
  vodka: { gpu: "gpuVodka", lab: { score: 93.6, fps: 29 } },
  dagorhir: { gpu: "gpuUnlisted" },
  gimzzy: { gpu: "gpuUnlisted" },
};
