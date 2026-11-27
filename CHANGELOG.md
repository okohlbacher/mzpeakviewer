# Changelog

All notable changes to mzPeakViewer are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/).

## [0.9.10] — 2026-11-27

### Fixed

- **Files written to the current mzPeak specification open again.** Every array index now
  starts with a `buffer_format: "index"` entry (spec `schema/array_index.json`; reference writer
  since 2026-10-24); v0.9.9 refused every such file ("index is not a recognized buffer format").
  Vendored mzpeakts merged with upstream `24037d9`, plus the layout inference skipping the entry.
- **m/z spacing model** `polynomial_delta_coordinate_interpolation` (MS:1003821): null m/z are
  filled again (found by name and, as the spec asks, by accession via the column mapping);
  before, profile points around gaps were dropped.
- **File-level metadata from `mzpeak_index.json`** (the spec's only place for it now), falling
  back per block to the Parquet key-value store; a block that doesn't parse is left empty.
- **Imaging geometry from `scan_settings_list`** (IMS:1000042/43 extent, IMS:1000046/47 pixel
  size), as the spec and the reference writer store it; spec-named `position_x`/`position_y`
  columns are recognised.
- **Stored chromatogram time units** come from the array index (minutes, seconds,
  milliseconds) instead of always assuming minutes.
- **Chromatogram type** read from the MS:1000626 parameter value (reference writer) and the flat
  `chromatogram_type` column — the TIC was unlabelled on such files.
- Wavelength unit MS:1000814 is counts per second, not absorbance; the index array (MS:1003870)
  is no longer listed as an array encoding.

### Tests

- `reference-writer.golden.test.ts`: the reference implementation's own sample files
  (`ref-*.mzpeak`, HUPO-PSI/mzPeak d094bc2) open and decode; spacing-model fill, index metadata,
  chromatogram type. `specGeometry.test.ts`: scan_settings_list geometry, chromatogram units.

## [0.9.9] — 2026-10-12

### Fixed

- **Runs without retention times (imaging, e.g. imzML) plot against the spectrum index.**
  Every spectrum's time is 0 in such archives, so TIC/XIC points all stacked at x = 0 and a
  chromatogram click could not pick a spectrum. Without a time axis the spectrum index
  (acquisition order) is the chromatogram x everywhere, labelled as such; the RT range shows "—".
- **Structure stayed empty after viewing an optical image.** The member list waited behind the
  full download of a 172 MB whole-slide image; it no longer queues behind reader work.
- **Optical images.** TIFF is read with geotiff.js through range reads of the archive member
  and the largest pyramid level that fits the display limit is shown — an Aperio `.svs`
  (34,199 × 22,614 px, JPEG 2000) now shows its 1,024 × 677 level after reading 1.6 of
  172 MB, and the `.tif` beside it renders. Embedded PNG/JPEG images decode (natively); their
  pixel size is checked from the header before decoding.
- **Imaging views show the true extent of the MS data**, cropped to the occupied pixels, rather
  than the declared canvas with the tissue in a corner. The overlay places optical images with
  their registration affine (or, unregistered, over the declared extent).
- **The converter's placeholder chromatogram row** (a run without chromatograms) is no longer
  listed or counted as a chromatogram.

### Changed

- **Summary: image registration instead of "Detection confidence".** MS pixel size and its
  source, each image's registration to the MS grid (registered or only laid over it, scale,
  uneven stretch), and how images relate to one another.
- **Vendored mzpeakts merged with upstream main (`db47999`):** Joshua Klein's grid support
  replaces our own grid decoder, and his Numpress fix (the same 64-bit Linear fix as our PR #1);
  our SLOF/PIC decoding stays on top. Its declaration build is pinned to its own TypeScript.
- **Dependencies:** TypeScript 7.0, Vitest 5, Vite 8.3, React 19.3, zip.js 2.23, apache-arrow
  21.2, hyparquet 1.31, Playwright 1.64, Tauri 2.12 (JS packages and Rust crates); geotiff 3.0.5
  added. parquet-wasm stays on mzpeakts' custom 0.7.1 build (page index).
- The app and test builds resolve zip.js, apache-arrow, parquet-wasm and arrow-js-ffi to ONE
  copy: mzpeakts is compiled from source and its own install carries separate copies, and a
  zip.js 2.23 reader handed to zip.js 2.8 failed every HTTP read.

## [0.9.8] — 2026-10-03

### Changed

- **Vendored mzpeakts merged with upstream `feature/metadata_refactor` (`91e3ce5`).** Three
  commits by Joshua Klein: more activation visitors (`dissociation_method` and
  `collision_energy` as columns of the activation struct, which mzpeak-convert ≥0.14.0
  writes), opt-in SHA-512 archive checksum verification (`checkArchiveIntegrity`; adds the
  `js-sha512` dependency; the viewer does not call it yet), and refreshed test data. No change
  to what the viewer shows: the whole example corpus opened with identical results before and
  after the merge.

### Tests

- `corpus/grid-ab.test.ts` takes its XIC targets from the data (the base peak of three
  spectra across the run) instead of fixed m/z values that missed most files.

## [0.9.7] — 2026-09-26

### Added

- **timsTOF files in the grid layout open.** The reference writer (HUPO-PSI/mzPeak `e62e18c`)
  and mzpeak-convert ≥0.13.0 store timsTOF peaks with the coordinate grid chunk encoding
  (`MS:1003826`): integer indices in a per-row `{grid_type, parameters, indices}` column that
  carries its own m/z and ion-mobility model, with real m/z in the chunk bounds. Every spectrum
  read of such a file failed with `Unknown chunk encoding: MS:1003826` — which, since the corpus
  was reconverted with 0.13.0, was every timsTOF file in it. The vendored mzpeakts now decodes
  the grid (timsTOF m/z incl. the `C2`/`C3`/`C4` terms, TIMS 1/K0, and the generic linear and
  square-root grids; an unknown model fails loud). Checked against non-grid twins of the same
  runs (PXD059079 2485 and the spec's diaPASEF pair): identical point counts, intensities and
  XICs, m/z within 1.1e-9 ppm, 1/K0 within 5e-16.

### Fixed

- **Ion mobility on grid files.** Struct columns have no leaf schema index, and the reader's
  visited-column check keyed them all as `null`, so the 1/K0 grid column was skipped.

### Tests

- `grid.golden.test.ts` (in `npm test`): the spec's `diaPASEF.grid.mzpeak` as fixture, every
  spectrum checked against values from its point-layout twin, plus the grid-model contracts.
- `corpus/grid-ab.test.ts` (opt-in): any grid archive against its non-grid twin, every spectrum
  plus XICs.
- Whole example corpus, old reader vs new: 193 → 200 of 200 files open; all 193 previously
  readable files give identical results.

## [0.9.6] — 2026-09-15

### Fixed

- **macOS builds are now Developer ID signed and notarized.** No earlier release was:
  the desktop workflow signs only when `APPLE_CERTIFICATE` is set, and that secret (plus
  its password, the keychain password and the notarization password) had never been
  added, so every build since v0.6.0 logged "macOS signing DISABLED" and shipped an
  ad-hoc-signed app that Gatekeeper rejects. The secrets are now set from the signing
  vault by `tools/set-apple-secrets.sh` (values via STDIN, never printed; refuses a
  malformed notary password, an identity/team mismatch or a `.p12` that does not open).
  No application code changes.

## [0.9.5] — 2026-09-14

### Fixed

- **Dual-stored files: both representations are now first-class — Summary, selection and
  navigation.** A file that stores every spectrum twice (profile in `spectra_data`,
  centroid in `spectra_peaks`) was presented as profile-only: the Summary counted only the
  DECLARED representation, the Spectra navigator paged scans (13,200 on a Shimadzu
  LCMS-9030 run instead of 2×13,200), and centroids were reachable only through a
  per-spectrum "Signal" preference whose visibility depended on a flag set during a read.
  Root cause: which representations each spectrum STORES was never computed at open.
  The engine now derives it from the metadata counts — `number_of_data_points > 0` ⇔ in
  the profile facet, `number_of_peaks > 0` ⇔ in the centroid facet, both columns required
  (verified row-for-row against actual facet contents on 157 corpus files and the legacy
  nested fixtures, 0 mismatches) — and ships a per-spectrum bitmask
  (`BrowseIndex.facets`, `STORED_PROFILE | STORED_CENTROID`) plus
  `FileStats.storedRepresentation` / `storedPerLevel`. The Summary shows
  "N profile · N centroid — each of N scans stored as both" (file panel, per MS level,
  sidebar), and spectrum counts are records (2 per dual-stored scan). The Spectra view
  navigates spectrum RECORDS (`app/src/recordIndex.ts`: key = index·2 + representation,
  profile before centroid per scan) with a **Representation** filter (All / Profile /
  Centroid, with counts) modeled on the MS-level filter; switching keeps the same scan.
  A dual-stored record is read explicitly in its representation; `?sig=` now selects the
  filter. Files storing a single representation, and files without count columns
  (including the deprecated nested layout), keep one-record-per-spectrum navigation
  unchanged. The old read-time "Signal" preference and its hidden re-read are removed.

### Tests

- **Canonical e2e guard `app/e2e/representations.spec.ts`** (built viewer, real worker +
  WASM) pinning the three reported symptoms on a dual-stored fixture — Summary shows both
  representations, 2×N records to click through (profile then centroid per scan), the
  Representation filter selects and keeps the scan — plus `?sig=` and centroid-declared
  deep links over HTTP range reads, and a single-representation negative control. Proven
  to guard: 6/6 pass on this release, 5/6 fail on v0.9.4 on exactly the reported symptoms
  (count 3 instead of 6, `#1/3` navigation, no representation identified). Unit guards:
  `core/src/reader/explorer/stored-representation.test.ts` (count-column rule on both
  layouts, half-pair fallback, real fixtures) and `app/src/recordIndex.test.ts`.
- **Corpus sweep harness `packages/core/corpus/corpus-sweep.test.ts`** (opt-in): drives the
  engine over the example corpus via HTTP range reads — open, a signal-bearing spectrum,
  both facets of dual-stored files, DIA windows. 200/200 reconverted corpus files pass.
- Known, pre-existing and unchanged by this release: 16 e2e failures (identical set on
  v0.9.4 — legacy fixtures) and 10 core golden failures (legacy nested `imaging.mzpeak`,
  P3-33).

## [0.9.4] — 2026-09-03

### Added

- **Spectra view: export the displayed spectrum as a SEQUEST `.dta` file.** A `⭳ .dta`
  action in the points footer saves the spectrum EXACTLY as displayed — on a dual-stored
  file the Signal toggle decides which facet is written, and the filename records it
  (`<stem>.spec<N>.<facet>.dta`). Header follows the SEQUEST convention:
  `MH+ = mz·z − (z−1)·1.00727646688` from the selected-ion m/z + charge when the file
  records them, the isolation-window target with the standard `z = 1` assumption for DIA,
  and the conventional `0 1` placeholder for precursor-less spectra (MS1); an empty
  spectrum refuses with a message rather than writing an empty file. Desktop saves through
  the native dialog + `fs` plugin (anchor downloads are inert in WKWebView; new scoped
  `fs:allow-write-file` capability — the USER names the path), web uses a blob download.
  `spectrumMetaTree` now also carries `selectedIons`: mzpeakts materialises selected ions
  at RECORD level (not inside `precursors`) and the tree omitted them despite its wire doc
  always promising "precursor / selected-ion" — the metadata panel gains them too, and the
  export reads its precursor from there. New `app/src/dta.ts` + 9 tests pinning the header
  math, precursor extraction across nested/flat spellings, formatting and filenames;
  verified in-browser on the Shimadzu corpus (blank-centroid MS2 → `452.5 1` + 12,299
  pairs; HEK dual spectrum 1050 exports both facets, 3,145-pair profile / 391-pair
  centroid, with a real selected-ion header).

- **Viewer (mzPeakViewer `packages/core`): ims-compact m/z from the per-spectrum exact linear pair.**
  When `ims_calibration` declares `per_spectrum: "tof_c0,tof_c1"` (the converter's C2 = 0 TDF
  ModelType-1 lane) and a spectrum's `*_tof_c0` / `*_tof_c1` metadata cells are finite (c1 ≠ 0 —
  the 0 mzpeakts materialises for a NULL f64 cell is a chord row), the engine reconstructs
  `m/z = (tof_c0 + tof_c1·tof)²` for that spectrum instead of the run-wide chord `(a + b·tof)²`;
  every other spectrum, and every archive without `per_spectrum`, stays on the chord exactly as
  before. `engine/spectrum.ts`: `ImsCalibration` gains `perSpectrum` / `exactPerSpectrum` /
  `spectrumCoeffs`; new `resolveImsCalibration(reader, index)` (suffix lookup shared with the
  SciEX sqrt grid via `spectrumNumBySuffix`), `imsTofToMz`, `imsMzExact`; `mzFromTof` prefers the
  bound pair. Applied on every ims-compact tof → m/z path: `readCentroids` (Layout A, the
  per-scan-delta cumsum guard kept in front of the map), `readDataArrays` (Layout B
  `m/z-chunked`), `readSpectrumFacet` / `reader/arrays.ts` / `reader/explorer/browse.ts`
  (`getSpectrumArrays`), and the XIC: `engine/chrom.ts gridXicResolver` now also returns a
  per-spectrum axis map for an ims-compact file (`browse.ts XicAxisMap`), so `extractChromatogram`
  windows the `tof` axis per row (per-scan deltas cumsum'd, reset on each 1/K0 change) instead of
  handing mzpeakts an m/z window it cannot apply to a facet with no `mz` column. No UI reads
  `ims_calibration.exact` today; `imsMzExact(cal)` is exported for one that does. Tests:
  `engine/spectrum.test.ts` ("ims-compact per-spectrum exact linear calibration", BigInt-safe
  tof, null / 0 / NaN cells → chord, per-scan-delta + chunked + facet reader) and
  `engine/chrom-ims-xic.test.ts` (XIC window on the decoded tof, exact vs chord per spectrum,
  TIC unchanged); `engine/ims-corpus-smoke.test.ts` (gated on `MZPEAK_IMS_ARCHIVE`) on the
  per-spectrum PXD059079 2485 archive: 3,994 spectra, every probed spectrum binds its pair
  (all-or-nothing asserted), each pair re-derived from `vendor_mz_calibration` + `_tdf_t1` to
  2.2e-16 relative, max |pair/chord − 1| = 4.1e-6, spectrum 0 (572,322 peaks) at m/z
  100.0211–1699.9991 matching an independent pyarrow reconstruction digit for digit (the chord
  would put its base peak at 524.3010 instead of 524.3022, −2.3 ppm), XIC window sum = the
  spectrum's own in-window sum.
- **Viewer, review follow-ups (2026-09-03).** (1) The pair's trigger now matches the vendored
  Rust reader's: without a valid `ims_calibration.per_spectrum` key the engine still binds the
  pair when BOTH default `*_tof_c0` / `*_tof_c1` spectra-metadata columns exist
  (`readImsCalibration`, `perSpectrumSource: "per_spectrum" | "columns"`), so a hand-edited or
  stamp-only archive (columns present, key gone — e.g. a `per_spectrum`-stripped index JSON)
  reconstructs the same m/z in the viewer as through `mzpeak-convert ARCHIVE -o x.mzML`; a
  `per_spectrum` key naming other columns still wins, and one column alone never binds a half
  pair. A genuinely chord-only archive (no key, no columns — every `C2 ≠ 0` run and every archive
  from a pre-change converter) is unchanged. (2) An `exact_per_spectrum` archive that leaves a
  spectrum on the chord (null / NaN / 0 cell — a half-written or truncated metadata facet; the
  converter's lane is all-or-nothing) is no longer silent: `resolveImsCalibration` warns once per
  reader on the console and counts it (`imsPairUnboundCount(reader)`, for a UI badge; the corpus
  smoke asserts 0). (3) ims-compact XIC on a legacy `per-scan-delta` archive whose bulk stream
  carries no 1/K0 array now yields a GAP for that spectrum (`browse.ts sumGridWindow` returns
  null) instead of mapping raw deltas as if absolute — the summer's "never a false value" rule;
  `absolute` and `m/z-chunked` encodings are untouched. Tests updated/added in
  `engine/spectrum.test.ts` (columns-only trigger, half pair, foreign key names, warn-once +
  count) and `engine/chrom-ims-xic.test.ts` (no-1/K0 gap, columns-without-key lane, a chord-only
  fixture with NO columns); the corpus smoke re-run on the per-spectrum 2485 archive (flat and
  `--ims-chunked`), on the key-stripped copy (now binds all 200 probed pairs via the columns, none
  claimed exact) and on a genuine chord-only archive (a `C2 ≠ 0` copy of 2485.d: no key, no
  columns, 0 bound, chord path). Not done (follow-ups): a whole-run m/z-windowed XIC on an
  ims-compact archive streams the entire peaks facet (mzpeakts has no tof-range pushdown for a
  facet without an `mz` column; ~6.6 s / 1.5 GB on 2485.mzpeak in node) — bound the read by a tof
  range or the `--ims-chunked` chunk index; no UI surfaces `imsMzExact` / `imsPairUnboundCount`.

### Fixed

- **Grid (lattice) facets: resolved per facet, with the grid axis authoritative.** A
  Shimadzu archive can carry two grids at once — the profile facet's sqrt
  `tof_calibration` and the centroid facet's `mz_calibration` lattice — so block
  precedence is now per facet (centroids prefer `mz_calibration`, profile prefers
  `tof_calibration`), falling back to the other block only when the preferred one is
  absent; a present-but-malformed block resolves to null instead of silently
  reconstructing through the wrong grid, and readers that cannot resolve a grid throw
  rather than reporting zeros. Two bugs this exposed: mzpeakts materialises a gridded
  row's null-filled m/z column as a Float64Array of ZEROS, so gating the grid branch on
  the m/z array being absent returned all-zero spectra; and XIC over a grid facet found
  no m/z column at all, returning zero intensity for every gridded spectrum. Integer axes
  arrive as BigInt and are coerced before arithmetic. The non-engine readers
  (`harvestDataArraysOrNull` for imaging, the explorer browse path) read `centroids[i].mz`
  verbatim and saw 0/null on a lattice-centroid archive — both now decode through the
  engine's per-facet resolver, and the 0n-vs-real-mz decision is per ROW on both facets so
  a fallback f64 spectrum inside a lattice facet reads from `mz` while a gridded row reads
  from the axis, regardless of which came first.
- **mz-grid codec: divide by the scale, the exact form.** `k/1e9` and `k*1e-9` disagree on
  ~40 % of lattice values, and division is the correct one: 1e9 is representable in
  IEEE-754 but 1e-9 is not, so `k/scale` is correctly rounded while `k*(1/scale)` inherits
  the reciprocal's error. Measured on a real lattice archive (216,742 Shimadzu centroids),
  dividing reproduces every source m/z bit-for-bit while multiplying is off by up to
  1.1e-13 Da on 85,706 of them. This reverses the direction taken mid-cycle, which had
  aligned the viewer with a reference reader that multiplied; that reader now divides, and
  the archive documents `mz = tof_index / scale`.
