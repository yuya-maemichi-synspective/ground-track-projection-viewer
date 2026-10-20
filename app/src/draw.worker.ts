import { createComputation, type Computation, type DrawCommand } from "./draw";

// One request to draw, then requests to extend its range; every message is posted as soon as it is computed. A
// superseded request is ended by terminating this worker, not by a message.
let computation: Computation | null = null;
self.onmessage = (e: MessageEvent<DrawCommand>) => {
  const cmd = e.data;
  if (cmd.kind === "draw") {
    computation = createComputation(cmd.request);
    for (const m of computation.window()) self.postMessage(m);
  } else if (computation) for (const m of computation.ensure(cmd.untilMs)) self.postMessage(m);
};
