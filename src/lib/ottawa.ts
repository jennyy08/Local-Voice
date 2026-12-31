export type Pin = { lat: number; lng: number };
export type Address = Pin & { address: string };
export type Ward = { name: string; councillor: string; url: string };
const maps = "https://maps.ottawa.ca/arcgis/rest/services/";
export const wardFinder = "https://ottawa.ca/findaward";

async function query(path: string, params: Record<string, string>) {
  const url = new URL(path, maps);
  url.search = new URLSearchParams({ ...params, f: "json" }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" });
  if (!response.ok) throw new Error("City lookup unavailable");
  const data = await response.json();
  if (data.error) throw new Error("City lookup unavailable");
  return data;
}

export async function searchAddress(street: string): Promise<Address[]> {
  const data = await query("addressLocator/GeocodeServer/findAddressCandidates", {
    Street: street.trim(), outSR: "4326", maxLocations: "4",
  });
  if (!Array.isArray(data.candidates)) throw new Error("Invalid address response");
  return data.candidates.flatMap((candidate: { address?: string; location?: { x: number; y: number }; score?: number }) => {
    const { address, location, score } = candidate ?? {};
    if (!location || typeof address !== "string" || !address.trim() || typeof score !== "number" || score < 80 ||
        !Number.isFinite(location.y) || !Number.isFinite(location.x) ||
        location.y < 44.9 || location.y > 45.6 || location.x < -76.4 || location.x > -75.2) return [];
    return [{ address, lat: location.y, lng: location.x }];
  });
}

export async function findWard(pin: Pin): Promise<Ward | null> {
  const data = await query("Wards/MapServer/0/query", {
    geometry: pin.lng + "," + pin.lat, geometryType: "esriGeometryPoint", inSR: "4326",
    spatialRel: "esriSpatialRelIntersects", outFields: "WARD_NUM,WARD_EN,COUNCILLOR,LINK_EN", returnGeometry: "false",
  });
  if (data.features?.length !== 1) return null;
  const fields = data.features[0]?.attributes;
  if (!fields?.WARD_NUM || !fields.WARD_EN || !fields.COUNCILLOR) return null;
  return {
    name: "Ward " + fields.WARD_NUM + " · " + fields.WARD_EN,
    councillor: fields.COUNCILLOR,
    url: /^https:\/\/ottawa\.ca\/ward\d+councillor$/.test(fields.LINK_EN) ? fields.LINK_EN : wardFinder,
  };
}
