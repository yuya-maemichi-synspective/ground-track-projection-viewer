import type { WorkerLike } from "./drawClient";
import type { Heat, HeatRequest } from "./heat";

/** Computes heat maps off the UI thread, only the newest of those waiting. */
export type HeatClient = {
  /**
   * Computes a heat map and hands it to `onHeat`. While another is being computed this one waits, and it is replaced by
   * a later one, so a fleet that grows faster than its heat map is computed never builds up a queue. The request is
   * made only when its turn comes.
   */
  request(make: () => HeatRequest, onHeat: (heat: Heat) => void): void;
  /** Stops any computation; nothing is left running. */
  dispose(): void;
};

type Job = { make: () => HeatRequest; onHeat: (heat: Heat) => void };

const spawnHeatWorker = (): WorkerLike<HeatRequest> =>
  new Worker(new URL("./heat.worker.ts", import.meta.url), { type: "module", name: "heat" });

/** Creates a client whose worker starts with the first request. A worker that fails is replaced at the next request. */
export function createHeatClient(spawn: () => WorkerLike<HeatRequest> = spawnHeatWorker): HeatClient {
  let worker: WorkerLike<HeatRequest> | null = null;
  let running: Job | null = null;
  let waiting: Job | null = null;

  const stop = () => {
    if (worker) {
      worker.onmessage = worker.onerror = null;
      worker.terminate();
    }
    worker = running = null;
  };
  const next = () => {
    const job = waiting;
    if (running || !job) return;
    waiting = null;
    if (!worker) {
      worker = spawn();
      worker.onmessage = (e: MessageEvent<Heat>) => {
        const done = running;
        running = null;
        done?.onHeat(e.data);
        next();
      };
      worker.onerror = () => {
        stop();
        next();
      };
    }
    running = job;
    worker.postMessage(job.make());
  };

  return {
    request(make, onHeat) {
      waiting = { make, onHeat };
      next();
    },
    dispose() {
      waiting = null;
      stop();
    },
  };
}

if (import.meta.vitest) {
  const { describe, expect, it, vi } = import.meta.vitest;
  const setup = () => {
    const workers: (WorkerLike<HeatRequest> & { posted: number[] })[] = [];
    const client = createHeatClient(() => {
      const posted: number[] = [];
      const w = {
        posted,
        onmessage: null,
        onerror: null,
        postMessage: (r: HeatRequest) => void posted.push(r.sigma),
        terminate: vi.fn(),
      };
      workers.push(w);
      return w;
    });
    const got: number[] = [];
    // The smoothing radius tells the requests apart.
    const ask = (sigma: number) => client.request(() => ({ sigma }) as HeatRequest, () => got.push(sigma));
    const answer = () => workers.at(-1)!.onmessage!.call({} as Worker, new MessageEvent("message", { data: {} }));
    return { client, workers, got, ask, answer };
  };

  describe("createHeatClient", () => {
    it("starts no worker before the first request", () => {
      expect(setup().workers).toHaveLength(0);
    });

    it("computes one at a time and, of those waiting, only the newest", () => {
      const { workers, got, ask, answer } = setup();
      [1, 2, 3].forEach(ask);
      expect(workers[0].posted).toEqual([1]);
      answer();
      expect(workers[0].posted).toEqual([1, 3]);
      answer();
      expect(got).toEqual([1, 3]);
    });

    it("replaces a worker that failed", () => {
      const { workers, got, ask, answer } = setup();
      ask(1);
      workers[0].onerror!.call({} as Worker, new Event("error") as ErrorEvent);
      ask(2);
      answer();
      expect(workers).toHaveLength(2);
      expect(got).toEqual([2]);
    });

    it("stops the worker on dispose", () => {
      const { client, workers, ask } = setup();
      ask(1);
      client.dispose();
      expect(workers[0].terminate).toHaveBeenCalled();
    });
  });
}
