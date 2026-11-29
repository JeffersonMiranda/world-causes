declare module "world-atlas/countries-110m.json" {
  import type { GeometryCollection, Topology } from "topojson-specification";

  const worldData: Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;

  export default worldData;
}
