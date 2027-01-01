import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { turnPoint, type Projection } from "./geo/projection";
import type { Heat } from "./heat";
import type { DrawnTrack } from "./render/cell";
import type { View } from "./render/frame";
import type { HeatReading } from "./render/heat";
import { createScene, type Scene } from "./render/scene";

/** Imperative access to the map, for per-frame updates that must not go through React state. */
export type MapHandle = { showTime(ms: number | null): void };

/**
 * The full-window map canvas. The canvas, its view and its event handling live in a Scene outside React; React
 * only hands it the map, and the tracks and the heat map, which must have been built for that map. Another map gets another Scene, which
 * opens on that map's home view, or on the same part of the map when only its
 * orientation differs.
 */
export function MapCanvas({
  map,
  tracks,
  heat,
  fadedTracks,
  onReading,
  ref,
}: {
  map: Projection;
  tracks: readonly DrawnTrack[];
  heat: Heat | null;
  /** Whether the whole window's faded tracks are drawn. */
  fadedTracks: boolean;
  /** Gets what the heat map says under the pointer, at every redraw; must keep its identity. */
  onReading: (reading: HeatReading | null) => void;
  ref?: Ref<MapHandle>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const left = useRef<{ map: Projection; view: View } | null>(null);

  useEffect(() => {
    let from: View | undefined;
    if (left.current?.map.name === map.name) {
      const { view, map: before } = left.current;
      const [x, y] = turnPoint([view.x, view.y], map.turn - before.turn);
      from = { x, y, px: view.px };
    }
    const scene = createScene(canvasRef.current!, map, from, onReading);
    sceneRef.current = scene;
    return () => {
      left.current = { map, view: scene.dispose() };
      sceneRef.current = null;
    };
  }, [map, onReading]);

  // Also for a new map, whose Scene starts without tracks.
  useEffect(() => sceneRef.current?.setTracks(tracks), [map, tracks]);
  useEffect(() => sceneRef.current?.setHeat(heat), [map, heat]);
  useEffect(() => sceneRef.current?.setFadedTracks(fadedTracks), [map, fadedTracks]);

  useImperativeHandle(ref, () => ({ showTime: (ms) => sceneRef.current?.setTime(ms) }), []);

  return <canvas id="map" ref={canvasRef} />;
}
