// d3-geo-projection ships no type definitions and has no @types package; only the projection used here is declared.
declare module "d3-geo-projection" {
  import type { GeoProjection } from "d3-geo";
  export function geoPeirceQuincuncial(): GeoProjection;
}
