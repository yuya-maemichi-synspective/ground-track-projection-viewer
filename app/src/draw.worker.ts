import { computeTracks, type DrawRequest } from "./draw";

// One request in, one drawing out; a superseded request is ended by terminating this worker, not by a message.
self.onmessage = (e: MessageEvent<DrawRequest>) => self.postMessage(computeTracks(e.data));
