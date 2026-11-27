// Spec conformance (mzPeak specification d62f97c): imaging grid geometry is a CV-parameter block
// in ONE `scan_settings_list` entry, file-level metadata lives in mzpeak_index.json, and a stored
// chromatogram's time array keeps the unit its array index declares.
import { describe, it, expect } from "vitest";
import { readGridGeometry } from "./scanCoords";
import { getStoredChromatogram } from "./explorer/browse";

const param = (accession: string, value: number) => ({ accession, name: accession, value });

describe("imaging geometry from scan_settings_list (index metadata)", () => {
  it("reads IMS:1000042/43 extent and IMS:1000046/47 pixel size by accession", () => {
    const reader = {
      store: {
        fileIndex: {
          metadata: {
            scan_settings_list: [
              { id: "s0", parameters: [] },
              { id: "s1", parameters: [param("IMS:1000042", 735), param("IMS:1000043", 259), param("IMS:1000046", 20), param("IMS:1000047", 25)] },
            ],
          },
        },
      },
    };
    const g = readGridGeometry(reader as never)!;
    expect(g.pixelCount).toEqual({ x: 735, y: 259 });
    expect(g.pixelSizeUm).toEqual({ x: 20, y: 25 });
    expect(g.pixelSizeSource).toBe("declared");
  });
  it("no geometry anywhere → null", () => {
    expect(readGridGeometry({ store: { fileIndex: { metadata: {} } } } as never)).toBeNull();
  });
});

describe("stored chromatogram time unit", () => {
  const reader = (unit: string | null) => ({
    getChromatogram: async () => ({ id: "TIC", dataArrays: { "time array": [1, 2], "intensity array": [5, 6] } }),
    _chromatogramDataReader: { arrayIndex: { entries: [{ arrayTypeCURIE: "MS:1000595", unitCURIE: unit }] } },
  });
  it.each([
    ["UO:0000031", [60, 120]], // minutes (spec default)
    [null, [60, 120]],
    ["UO:0000010", [1, 2]], // seconds — mzML chromatograms keep their unit
    ["UO:0000028", [0.001, 0.002]],
  ])("unit %s → seconds", async (unit, want) => {
    const c = await getStoredChromatogram(reader(unit) as never, 0);
    expect(Array.from(c!.time)).toEqual(want);
  });
});
