// GOLDEN: files written by the CURRENT mzPeak reference implementation (HUPO-PSI/mzPeak d094bc2,
// 2026-11-23, its sample files copied as test/fixtures/ref-*.mzpeak). v0.9.9 opened none of them:
// every array index now starts with a `buffer_format: "index"` entry (spec schema/array_index.json),
// the m/z spacing model column is `polynomial_delta_coordinate_interpolation` (MS:1003821), and
// file-level metadata lives only in mzpeak_index.json.
import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { openEngineFile } from "./open";
import { readEngineSpectrum } from "./spectrum";
import { engineChromatogramList } from "./chrom";

const open = async (name: string) => {
  const b = await readFile(fileURLToPath(new URL(`../../test/fixtures/${name}`, import.meta.url)));
  return openEngineFile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, name);
};

describe("reference-writer files (array index with an 'index' entry)", () => {
  it.each([
    ["ref-small.mzpeak", 48],
    ["ref-grid.mzpeak", 9],
    ["ref-imaging.mzpeak", 9],
    ["ref-has-uv.mzpeak", 212],
  ])("%s opens and decodes spectrum 0", async (name, n) => {
    const ef = await open(name);
    expect(ef.stats.numSpectra).toBe(n);
    const s = await readEngineSpectrum(ef.reader, 0);
    expect(s.mz.length).toBeGreaterThan(0);
    expect(s.mz.every(Number.isFinite)).toBe(true);
  }, 60000);

  it("m/z nulls are filled from the MS:1003821 spacing model (no point is dropped)", async () => {
    // spectrum 0 of `small` stores 13,589 points, 2,376 of them with a null m/z (interpolated).
    const ef = await open("ref-small.mzpeak");
    const s = await readEngineSpectrum(ef.reader, 0);
    expect(s.mz.length).toBe(13589);
  }, 60000);

  it("file-level metadata is read from mzpeak_index.json", async () => {
    const ef = await open("ref-small.mzpeak");
    expect(ef.reader.fileMetadata?.instrumentConfigurations.length).toBeGreaterThan(0);
  }, 60000);

  it("chromatogram type is read from the MS:1000626 param value", async () => {
    const ef = await open("ref-small.mzpeak");
    expect(engineChromatogramList(ef.reader)[0]?.typeAccession).toBe("MS:1000235"); // TIC
  }, 60000);
});
