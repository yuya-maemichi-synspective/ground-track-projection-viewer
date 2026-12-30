import { useImperativeHandle, useRef, type Ref } from "react";
import { HEAT_TOP, type HeatReading } from "./render/heat";

/** Imperative access to the legend's reading, which follows the pointer and must not go through React state. */
export type LegendHandle = { showReading(reading: HeatReading | null): void };

const HINT = "Point at the map to read a value.";

const degrees = (v: number, positive: string, negative: string) =>
  `${Math.abs(v).toFixed(1)}°${v < 0 ? negative : positive}`;

/** The heat map's color scale, what it covers, and the density under the pointer. */
export function HeatLegend({
  satellites,
  heldMs,
  computing,
  ref,
}: {
  satellites: number;
  /** The length of the range the heat map covers, in ms. */
  heldMs: number;
  computing: boolean;
  ref?: Ref<LegendHandle>;
}) {
  const reading = useRef<HTMLParagraphElement>(null);
  useImperativeHandle(
    ref,
    () => ({
      showReading(r) {
        reading.current!.textContent = r
          ? `${degrees(r.lat, "N", "S")} ${degrees(r.lon, "E", "W")}: ${r.density.toFixed(2)}×`
          : HINT;
      },
    }),
    [],
  );
  return (
    <section id="legend" aria-label="Fleet density scale">
      <strong>Fleet density</strong>
      <p>
        {computing
          ? "Computing…"
          : `${satellites} satellite${satellites === 1 ? "" : "s"}, ${+(heldMs / 3600_000).toFixed(1)} h`}
      </p>
      <div className="scale" />
      <div className="ticks">
        <span>0</span>
        <span>1× even spread</span>
        <span>≥ {HEAT_TOP}×</span>
      </div>
      <p>
        <i className="ring" /> singular point of the map
      </p>
      <p ref={reading}>{HINT}</p>
    </section>
  );
}
