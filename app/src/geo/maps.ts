import { OBLIQUE_LEE } from "./lee";
import { PEIRCE } from "./peirce";
import type { Projection } from "./projection";

/** The maps the viewer offers, in the order the panel lists them, by the key a request names one with. */
export const MAPS = { lee: OBLIQUE_LEE, peirce: PEIRCE } as const satisfies Record<string, Projection>;

/** The key of a map in {@link MAPS}; plain data, unlike the map itself, so it can be posted to a worker. */
export type MapId = keyof typeof MAPS;
