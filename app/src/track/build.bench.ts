import { test } from "vitest";
import { MAPS } from "../geo/maps";
import { epochMs, propagate, toSatRec } from "../orbit/propagate";
import { parseTle, SAMPLE_TLE } from "../orbit/tle";
import { buildChunk, chunkRanges, type Window } from "./build";

// The worker's whole job at the largest window measured so far: 48 h × 1 s for the three sample satellites, cut
// into chunks as the worker cuts them. Each benchmark covers every chunk of every satellite, so its time is the
// worker's time for that stage of one request.
const recs = parseTle(SAMPLE_TLE).map((t) => {
  const rec = toSatRec(t);
  if (typeof rec === "string") throw new Error(rec);
  return rec;
});
const w: Window = { t0ms: Math.max(...recs.map(epochMs)), dt: 1, markInterval: 600 };
const ranges = chunkRanges(w, 0, w.t0ms + 48 * 3600_000);

test("worker, 48 h × 1 s, three satellites", async ({ bench }) => {
  const samples = ranges.flatMap(([from, to]) => recs.map((rec) => propagate(rec, w.t0ms, w.dt, from, to)));
  const parts = ranges.map((range) => recs.map((rec) => buildChunk(rec, MAPS.peirce, w, range)));
  await bench.compare(
    bench("propagate (SGP4 and geodetic)", () => {
      for (const [from, to] of ranges) for (const rec of recs) propagate(rec, w.t0ms, w.dt, from, to);
    }),
    bench("runs, Peirce (projection and cuts)", () => {
      for (const s of samples) MAPS.peirce.runs(s.points);
    }),
    bench("runs, oblique Lee (projection and unfolding)", () => {
      for (const s of samples) MAPS.lee.runs(s.points);
    }),
    bench("buildChunk, Peirce (all of a chunk)", () => {
      for (const range of ranges) for (const rec of recs) buildChunk(rec, MAPS.peirce, w, range);
    }),
    bench("structuredClone (posting the chunks)", () => {
      for (const p of parts) structuredClone(p);
    }),
    // A pass takes up to seconds, so five keep the run under a minute.
    { time: 0, iterations: 5, warmupTime: 0, warmupIterations: 1 },
  );
});
