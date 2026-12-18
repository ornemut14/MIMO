import { describe, expect, it } from "vitest";
import { distanceKm, fmtDistance, parseNear, provinceSlugFromName } from "./geo";

describe("ubicación", () => {
  it("calcula distancias reales (San Juan → Mendoza ≈ 150 km)", () => {
    const km = distanceKm({ lat: -31.5375, lng: -68.5364 }, { lat: -32.8895, lng: -68.8458 });
    expect(km).toBeGreaterThan(145);
    expect(km).toBeLessThan(160);
  });
  it("muestra la distancia en metros o kilómetros", () => {
    expect(fmtDistance(0.03)).toBe("a 100 m");
    expect(fmtDistance(0.42)).toBe("a 400 m");
    expect(fmtDistance(0.99)).toBe("a 1,0 km");
    expect(fmtDistance(2.34)).toBe("a 2,3 km");
    expect(fmtDistance(18.6)).toBe("a 19 km");
  });
  it("solo acepta coordenadas dentro de Argentina", () => {
    expect(parseNear("-31.535,-68.587")).toEqual({ lat: -31.535, lng: -68.587 });
    expect(parseNear("40.4,-3.7")).toBeNull();
    expect(parseNear("hola")).toBeNull();
  });
  it("reconoce los nombres de provincia de Georef", () => {
    expect(provinceSlugFromName("San Juan")).toBe("san-juan");
    expect(provinceSlugFromName("Tierra del Fuego, Antártida e Islas del Atlántico Sur")).toBe("tierra-del-fuego");
    expect(provinceSlugFromName("Ciudad Autónoma de Buenos Aires")).toBe("caba");
    expect(provinceSlugFromName("Buenos Aires")).toBe("buenos-aires");
  });
});
