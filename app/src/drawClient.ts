import type { DrawChunk, DrawEnd, DrawMessage, DrawRequest, DrawStart } from "./draw";

/** Computes drawings off the UI thread, one request at a time. */
export type DrawClient = {
  /**
   * Computes the drawing for a request, handing its start and each chunk to `onPart` as they arrive; the promise
   * resolves to the end. A later call supersedes this one: its computation is stopped, no further part arrives
   * and the promise resolves to null. Rejects if the computation fails.
   */
  draw(request: DrawRequest, onPart: (part: DrawStart | DrawChunk) => void): Promise<DrawEnd | null>;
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
  let settle: ((end: DrawEnd | null) => void) | null = null;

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
    draw(request, onPart) {
      stop();
      const w = (worker ??= spawn());
      return new Promise<DrawEnd | null>((resolve, reject) => {
        settle = resolve;
        w.onmessage = (e: MessageEvent<DrawMessage>) => {
          if (e.data.kind !== "end") return onPart(e.data);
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
  const { computeDrawing, INITIAL_FORM, readForm } = await import("./draw");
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
      // Through structuredClone, as postMessage would, so the messages are checked to survive the copy.
      for (const m of computeDrawing(this.posted.at(-1)!))
        this.onmessage?.call(this as unknown as Worker, new MessageEvent("message", { data: structuredClone(m) }));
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
    // Every part handed to the client's callback, from any request.
    const parts: (DrawStart | DrawChunk)[] = [];
    const draw = (r: DrawRequest) => client.draw(r, (part) => parts.push(part));
    return { client, workers, parts, draw };
  };
  const statusOf = (r: DrawRequest) => [...computeDrawing(r)].flatMap((m) => (m.kind === "end" ? [m.status] : []))[0];

  describe("createDrawClient", () => {
    it("hands over the start and each chunk, then resolves to the end", async () => {
      const { draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      expect((await p)?.status).toBe(statusOf(request));
      expect(parts.map((m) => m.kind)).toEqual(["start", ...Array(6).fill("chunk")]);
    });

    it("delivers element sets that still propagate after the copy", async () => {
      const { draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      const [copied] = (parts[0] as DrawStart).heads;
      const [original] = (computeDrawing(request).next().value as DrawStart).heads;
      const ms = request.t0ms + 1234_000;
      expect(subpoint(copied.rec, ms)).not.toBeNull();
      expect(subpoint(copied.rec, ms)).toEqual(subpoint(original.rec, ms));
    });

    it("reuses an idle worker", async () => {
      const { draw, workers } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      void draw(request);
      expect(workers).toHaveLength(1);
      expect(workers[0].posted).toHaveLength(2);
    });

    it("stops a superseded computation and resolves it to null", async () => {
      const { draw, workers } = setup();
      const first = draw(request);
      const second = draw({ ...request, hours: 1 });
      expect(workers[0].terminated).toBe(true);
      expect(await first).toBeNull();
      workers[1].answer();
      expect((await second)?.status).toBe(statusOf({ ...request, hours: 1 }));
    });

    it("ignores a drawing from a superseded worker that arrives late", async () => {
      const { draw, workers, parts } = setup();
      void draw(request);
      const second = draw({ ...request, hours: 1 });
      workers[0].answer();
      expect(parts).toEqual([]);
      void draw({ ...request, hours: 2 });
      expect(workers[1].terminated).toBe(true);
      expect(await second).toBeNull();
    });

    it("rejects when the computation fails, and recovers with a fresh worker", async () => {
      const { draw, workers } = setup();
      const p = draw(request);
      workers[0].fail("boom");
      await expect(p).rejects.toThrow("boom");
      void draw(request);
      expect(workers).toHaveLength(2);
    });

    it("stops a running computation on cancel and stays usable", async () => {
      const { client, draw, workers } = setup();
      const p = draw(request);
      client.cancel();
      expect(workers[0].terminated).toBe(true);
      expect(await p).toBeNull();
      const q = draw(request);
      workers[1].answer();
      expect(await q).not.toBeNull();
    });

    it("stops a running computation on dispose", async () => {
      const { client, draw, workers } = setup();
      const p = draw(request);
      client.dispose();
      expect(workers[0].terminated).toBe(true);
      expect(await p).toBeNull();
    });
  });
}
