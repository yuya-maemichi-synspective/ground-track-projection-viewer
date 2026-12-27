import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { PEIRCE } from "./geo/peirce";
import type { DrawnTrack } from "./render/cell";
import { createScene, type Scene } from "./render/scene";

/** Imperative access to the map, for per-frame updates that must not go through React state. */
export type MapHandle = { showTime(ms: number | null): void };

/**
 * The full-window map canvas. The canvas, its view and its event handling live in a Scene outside React; React
 * only hands it the tracks.
 */
export function MapCanvas({ tracks, ref }: { tracks: readonly DrawnTrack[]; ref?: Ref<MapHandle> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);

  useEffect(() => {
    const scene = createScene(canvasRef.current!, PEIRCE);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => sceneRef.current?.setTracks(tracks), [tracks]);

  useImperativeHandle(ref, () => ({ showTime: (ms) => sceneRef.current?.setTime(ms) }), []);

  return <canvas id="map" ref={canvasRef} />;
}
