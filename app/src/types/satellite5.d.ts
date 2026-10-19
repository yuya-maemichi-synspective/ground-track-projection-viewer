// satellite.js 5 (installed as "satellite5" for the parity test) ships a global-style declaration of the module
// "satellite.js", which would replace version 7's types throughout the app. tsconfig.app.json maps "satellite5"
// here instead, and only the calls the test makes are declared.
export type EciVec3<T> = { x: T; y: T; z: T };
export type SatRec = object;
export function twoline2satrec(line1: string, line2: string): SatRec;
export function propagate(rec: SatRec, date: Date): { position: EciVec3<number> | false };
export function gstime(date: Date): number;
export function eciToGeodetic(eci: EciVec3<number>, gmst: number): { longitude: number; latitude: number };
