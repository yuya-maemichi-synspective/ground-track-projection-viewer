import { computeDrawing, type DrawRequest } from "./draw";

// One request in, its messages out as each is computed; a superseded request is ended by terminating this worker,
// not by a message.
self.onmessage = (e: MessageEvent<DrawRequest>) => {
  for (const m of computeDrawing(e.data)) self.postMessage(m);
};
