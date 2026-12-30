import { OBLIQUE_LEE } from "./lee";
import { PEIRCE } from "./peirce";
import { atMeridian, turned, type Projection } from "./projection";

/** The maps the viewer offers, in the order the panel lists them, by the key a request names one with. */
export const MAPS = { lee: OBLIQUE_LEE, peirce: PEIRCE } as const satisfies Record<string, Projection>;

/** The key of a map in {@link MAPS}; plain data, unlike the map itself, so it can be posted to a worker. */
export type MapId = keyof typeof MAPS;

/** How a map is laid out: the longitude of its meridian and the turn of its plane, both in degrees. */
export type Orientation = { meridian: number; turn: number };

/** The map `id` in the given orientation. */
export const orientedMap = (id: MapId, { meridian, turn }: Orientation): Projection =>
  turned(atMeridian(MAPS[id], meridian), turn);
