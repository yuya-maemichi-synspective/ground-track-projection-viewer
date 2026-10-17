import type { Drawing, DrawRequest } from "./draw";

/** Computes drawings off the UI thread, one request at a time. */
export type DrawClient = {
  /**
   * Computes the drawing for a request. A later call supersedes this one: its computation is stopped and the
   * promise resolves to null, so a stale drawing never arrives. Rejects if the computation fails.
   */
  draw(request: DrawRequest): Promise<Drawing | null>;
  /** Stops any running computation, which then resolves to null; the client stays usable. */
  cancel(): void;
  /** Stops any running computation and releases the worker. */
  dispose(): void;
};

/** The part of Worker the client uses, so tests can stand in for it. */
export type WorkerLike = Pick<Worker, "postMessage" | "terminate" | "onmessage" | "onerror">;

const spawnDrawWorker = (): WorkerLike =>
  new Worker(new URL("./draw.worker.ts", import.meta.url), { type: "module", name: "draw" });

/**
 * Creates a client over a worker spawned on first use. A computation cannot be interrupted from outside, so a
 * superseded one is stopped by terminating its worker; the next request spawns a fresh one.
 */
export function createDrawClient(spawn: () => WorkerLike = spawnDrawWorker): DrawClient {
  let worker: WorkerLike | null = null;
  let settle: ((d: Drawing | null) => void) | null = null;

  const stop = () => {
    if (settle && worker) {
      // Detached first: a message the worker posted before it was terminated may still be delivered.
      worker.onmessage = worker.onerror = null;
      worker.terminate();
      worker = null;
      settle(null);
      settle = null;
    }
  };

  return {
    draw(request) {
      stop();
      const w = (worker ??= spawn());
      return new Promise<Drawing | null>((resolve, reject) => {
        settle = resolve;
        w.onmessage = (e: MessageEvent<Drawing>) => {
          settle = null;
          resolve(e.data);
        };
        w.onerror = (e: ErrorEvent) => {
          e.preventDefault();
          settle = null;
          w.terminate();
          worker = null;
          reject(new Error(e.message || "Track computation failed."));
        };
        w.postMessage(request);
      });
    },
    cancel: stop,
    dispose() {
      stop();
      worker?.terminate();
      worker = null;
    },
  };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { computeTracks, INITIAL_FORM, readForm } = await import("./draw");
  const { subpoint } = await import("./orbit/propagate");

  /** A worker that answers only when told to, recording what happened to it. */
  class FakeWorker implements WorkerLike {
    onmessage: Worker["onmessage"] = null;
    onerror: Worker["onerror"] = null;
    posted: DrawRequest[] = [];
    terminated = false;
    postMessage(request: DrawRequest) {
      this.posted.push(request);
    }
    terminate() {
      this.terminated = true;
    }
    answer() {
      // Through structuredClone, as postMessage would, so the drawing is checked to survive the copy.
      const data = structuredClone(computeTracks(this.posted.at(-1)!));
      this.onmessage?.call(this as unknown as Worker, new MessageEvent("message", { data }));
    }
    fail(message: string) {
      this.onerror?.call(this as unknown as Worker, new ErrorEvent("error", { message, cancelable: true }));
    }
  }
  const request = (readForm(INITIAL_FORM) as { request: DrawRequest }).request;
  const setup = () => {
    const workers: FakeWorker[] = [];
    const client = createDrawClient(() => {
      const w = new FakeWorker();
      workers.push(w);
      return w;
    });
    return { client, workers };
  };

  describe("createDrawClient", () => {
    it("delivers the drawing computed by the worker", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      workers[0].answer();
      expect((await p)?.status).toBe(computeTracks(request).status);
    });

    it("delivers element sets that still propagate after the copy", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      workers[0].answer();
      const [copied] = (await p)!.tracks;
      const [original] = computeTracks(request).tracks;
      const ms = request.t0ms + 1234_000;
      expect(subpoint(copied.rec, ms)).not.toBeNull();
      expect(subpoint(copied.rec, ms)).toEqual(subpoint(original.rec, ms));
    });

    it("reuses an idle worker", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      workers[0].answer();
      await p;
      void client.draw(request);
      expect(workers).toHaveLength(1);
      expect(workers[0].posted).toHaveLength(2);
    });

    it("stops a superseded computation and resolves it to null", async () => {
      const { client, workers } = setup();
      const first = client.draw(request);
      const second = client.draw({ ...request, hours: 1 });
      expect(workers[0].terminated).toBe(true);
      expect(await first).toBeNull();
      workers[1].answer();
      expect((await second)?.spanSec).toBe(3600);
    });

    it("ignores a drawing from a superseded worker that arrives late", async () => {
      const { client, workers } = setup();
      void client.draw(request);
      const second = client.draw({ ...request, hours: 1 });
      workers[0].answer();
      void client.draw({ ...request, hours: 2 });
      expect(workers[1].terminated).toBe(true);
      expect(await second).toBeNull();
    });

    it("rejects when the computation fails, and recovers with a fresh worker", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      workers[0].fail("boom");
      await expect(p).rejects.toThrow("boom");
      void client.draw(request);
      expect(workers).toHaveLength(2);
    });

    it("stops a running computation on cancel and stays usable", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      client.cancel();
      expect(workers[0].terminated).toBe(true);
      expect(await p).toBeNull();
      const q = client.draw(request);
      workers[1].answer();
      expect(await q).not.toBeNull();
    });

    it("stops a running computation on dispose", async () => {
      const { client, workers } = setup();
      const p = client.draw(request);
      client.dispose();
      expect(workers[0].terminated).toBe(true);
      expect(await p).toBeNull();
    });
  });
}
