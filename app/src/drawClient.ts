import type { DrawChunk, DrawCommand, DrawEnd, DrawMessage, DrawRequest, DrawStart } from "./draw";

/** Computes drawings off the UI thread, one request at a time. */
export type DrawClient = {
  /**
   * Computes the drawing for a request, handing its start and each chunk to `onPart` as they arrive; the promise
   * resolves to the end of the window, and chunks asked for with {@link DrawClient.ensure} keep arriving after it.
   * A later call supersedes this one: its computation is stopped, no further part arrives and, if the window was
   * still computing, the promise resolves to null. Rejects if the window's computation fails.
   */
  draw(request: DrawRequest, onPart: (part: DrawStart | DrawChunk) => void): Promise<DrawEnd | null>;
  /** Asks the current computation to extend its computed range until it reaches `untilMs` (Unix ms). */
  ensure(untilMs: number): void;
  /**
   * Stops a computation whose window is still computing, which then resolves to null; one past its window keeps
   * extending the drawing it made. The client stays usable.
   */
  cancel(): void;
  /** Stops any computation; nothing is left running. */
  dispose(): void;
};

/** The part of Worker a client uses to post messages of type M, so tests can stand in for it. */
export type WorkerLike<M = DrawCommand> = Pick<Worker, "terminate" | "onmessage" | "onerror"> & { postMessage(message: M): void };

const spawnDrawWorker = (): WorkerLike =>
  new Worker(new URL("./draw.worker.ts", import.meta.url), { type: "module", name: "draw" });

/**
 * Creates a client that spawns a worker per request. A computation cannot be interrupted from outside, and a
 * worker past its window may still hold requests to extend it, so a superseded one is stopped by terminating its
 * worker.
 */
export function createDrawClient(spawn: () => WorkerLike = spawnDrawWorker): DrawClient {
  let worker: WorkerLike | null = null;
  let settle: ((end: DrawEnd | null) => void) | null = null;

  const stop = () => {
    if (worker) {
      // Detached first: a message the worker posted before it was terminated may still be delivered.
      worker.onmessage = worker.onerror = null;
      worker.terminate();
      worker = null;
    }
    settle?.(null);
    settle = null;
  };

  return {
    draw(request, onPart) {
      stop();
      const w = (worker = spawn());
      return new Promise<DrawEnd | null>((resolve, reject) => {
        settle = resolve;
        w.onmessage = (e: MessageEvent<DrawMessage>) => {
          if (e.data.kind !== "end") return onPart(e.data);
          settle = null;
          resolve(e.data);
        };
        w.onerror = (e: ErrorEvent) => {
          e.preventDefault();
          w.onmessage = w.onerror = null;
          w.terminate();
          worker = null;
          // A failure past the window ends the extension; the drawing keeps what arrived.
          if (!settle) return;
          settle = null;
          reject(new Error(e.message || "Track computation failed."));
        };
        w.postMessage({ kind: "draw", request } satisfies DrawCommand);
      });
    },
    ensure(untilMs) {
      worker?.postMessage({ kind: "ensure", untilMs } satisfies DrawCommand);
    },
    cancel() {
      if (settle) stop();
    },
    dispose: stop,
  };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { createComputation, INITIAL_FORM, readForm } = await import("./draw");
  const { subpoint } = await import("./orbit/propagate");

  /** A worker that answers only when told to, recording what happened to it. */
  class FakeWorker implements WorkerLike {
    onmessage: Worker["onmessage"] = null;
    onerror: Worker["onerror"] = null;
    posted: DrawCommand[] = [];
    terminated = false;
    private computation: ReturnType<typeof createComputation> | null = null;
    private answered = 0;
    postMessage(cmd: DrawCommand) {
      this.posted.push(cmd);
    }
    terminate() {
      this.terminated = true;
    }
    /** Answers every command posted since the last answer, as the worker would. */
    answer() {
      for (const cmd of this.posted.slice(this.answered)) {
        if (cmd.kind === "draw") this.computation = createComputation(cmd.request);
        const messages = cmd.kind === "draw" ? this.computation!.window() : this.computation!.ensure(cmd.untilMs);
        // Through structuredClone, as postMessage would, so the messages are checked to survive the copy.
        for (const m of messages)
          this.onmessage?.call(this as unknown as Worker, new MessageEvent("message", { data: structuredClone(m) }));
      }
      this.answered = this.posted.length;
    }
    fail(message: string) {
      // Node has no ErrorEvent global before 25, so the message is added to a plain Event.
      const e = Object.assign(new Event("error", { cancelable: true }), { message }) as ErrorEvent;
      this.onerror?.call(this as unknown as Worker, e);
    }
  }
  // The sample cut to 3 h, which keeps the chunk counts small.
  const request = { ...(readForm(INITIAL_FORM) as { request: DrawRequest }).request, hours: 3 };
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
  const statusOf = (r: DrawRequest) =>
    [...createComputation(r).window()].flatMap((m) => (m.kind === "end" ? [m.status] : []))[0];

  describe("createDrawClient", () => {
    it("hands over the start and each chunk, then resolves to the end", async () => {
      const { draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      expect((await p)?.status).toBe(statusOf(request));
      expect(parts.map((m) => m.kind)).toEqual(["start", ...Array(6).fill("chunk")]);
    });

    it("hands over the chunks that extend the range after the end", async () => {
      const { client, draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      client.ensure(request.t0ms + 4 * 3600_000);
      workers[0].answer();
      // The window ends 3 h in, so reaching 4 h takes two more chunks.
      expect(parts.filter((m) => m.kind === "chunk")).toHaveLength(8);
    });

    it("delivers element sets that still propagate after the copy", async () => {
      const { draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      const [copied] = (parts[0] as DrawStart).heads;
      const [original] = (createComputation(request).window().next().value as DrawStart).heads;
      const ms = request.t0ms + 1234_000;
      expect(subpoint(copied.rec, ms)).not.toBeNull();
      expect(subpoint(copied.rec, ms)).toEqual(subpoint(original.rec, ms));
    });

    it("starts a fresh worker for every request, so no extension of an earlier one arrives", async () => {
      const { client, draw, workers, parts } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      client.ensure(request.t0ms + 4 * 3600_000);
      void draw(request);
      expect(workers[0].terminated).toBe(true);
      const before = parts.length;
      workers[0].answer();
      expect(parts).toHaveLength(before);
      expect(workers[1].posted).toEqual([{ kind: "draw", request }]);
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

    it("rejects when the computation fails, and recovers with a fresh worker", async () => {
      const { draw, workers } = setup();
      const p = draw(request);
      workers[0].fail("boom");
      await expect(p).rejects.toThrow("boom");
      void draw(request);
      expect(workers).toHaveLength(2);
    });

    it("drops the worker when an extension fails, keeping what arrived", async () => {
      const { client, draw, workers } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      workers[0].fail("boom");
      expect(workers[0].terminated).toBe(true);
      client.ensure(request.t0ms + 4 * 3600_000);
      expect(workers[0].posted).toHaveLength(1);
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

    it("keeps extending past the window on cancel", async () => {
      const { client, draw, workers } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      client.cancel();
      client.ensure(request.t0ms + 4 * 3600_000);
      expect(workers[0].terminated).toBe(false);
      expect(workers[0].posted).toHaveLength(2);
    });

    it("stops a computation on dispose, even past its window", async () => {
      const { client, draw, workers } = setup();
      const p = draw(request);
      workers[0].answer();
      await p;
      client.dispose();
      expect(workers[0].terminated).toBe(true);
    });
  });
}
