import { createHeatComputation, type HeatRequest } from "./heat";

// One heat map per request, in order.
const compute = createHeatComputation();
self.onmessage = (e: MessageEvent<HeatRequest>) => self.postMessage(compute(e.data));
