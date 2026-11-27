# mzpeakviewer — Handoff

> Unified mzPeak viewer (merge of mzPeakIV + mzPeakExplorer; imaging layer only for imaging
> files). Monorepo: `app/` (React shell + Tauri desktop), `packages/core` (Web Worker engine),
> `packages/ui-kit`, `packages/contracts`, vendored reader `vendor/mzpeakts` (git submodule).
> Older planning/orientation docs: `.planning/` (PROJECT, ROADMAP, STACK, BACKLOG), `CLAUDE.md`.

**Updated 2026-11-27.**

## 1. Goal right now

v0.9.10: conformance fixes after checking v0.9.9 against the mzPeak specification (d62f97c),
mzdata (1c03a6f) and the reference implementation HUPO-PSI/mzPeak (d094bc2). v0.9.9 could not
open ANY file from the current reference writer (array index "index" entry). Fixes are
COMMITTED, pushed and tagged v0.9.10 (2026-11-27); GitHub release left as CI draft (not published): see CHANGELOG.md [0.9.10]. Reports: scratchpad/upstream/report-*.md.

## 2. State

| | |
|---|---|
| Viewer | `main` @ `18a8575` (v0.9.9) + UNCOMMITTED v0.9.10 work: vendor/mzpeakts (merge of upstream 24037d9 + inferBufferFormat/accession/FileMetadata fixes, uncommitted in the submodule), packages/core (scanCoords, stats, browse, chrom, wavelength), new fixtures ref-*.mzpeak, tests reference-writer.golden + specGeometry. tauri.conf.json still 0.9.9 (bump before tagging). |
| Tests now | typecheck clean; core 311 pass + 10 known failures (legacy imaging fixture); contracts 69, ui-kit 18, app 65; mzpeakts 33; e2e 12 pass + 16 known. Corpus sweep re-running (scratchpad/compat/v10). |
| Web | GitHub Pages 0.9.9; mzpeak.org/view 0.9.7. |
| Toolchain | TS 7, Vitest 5, Vite 8.3; parquet-wasm = mzpeakts' custom 0.7.1; `resolve.dedupe` required. |
| Corpus | `~/Claude/mzpeak-example-data/data`, 200 files, all mzpeak-convert 0.17.2. |

## 3. Running jobs

Corpus sweep (background): output `scratchpad/compat/v10/sweep.jsonl`; expect 200/200 ok and the
strict probe check (point count + m/z range vs archive metadata) 168/168. Corpus server on :8903.

## 4. Decisions waiting on the user

1. Deploy 0.9.9 to mzpeak.org/view? (not asked yet; user only asked for release)
2. Publish the v0.9.10 GitHub release (draft from CI) and/or deploy to mzpeak.org/view? (not yet asked)
3. Open/retarget upstream PRs (public, in the user's name — always ask): mzpeakts PRs #1–#3 (#1 partly superseded by upstream's Numpress fix; SLOF/PIC still ours), grid `chunk_end` guard, PRs for vendored fixes.
4. Converter handoff (`~/Claude/mzPeak/output/converter-handoff-2026-10-04/HANDOFF-converter-sonar-grid-arrays.md`): SONAR quadrupole arrays null in `--tof-grid`; status unknown.

## 5. Next three steps

1. Collect the three reports; merge into one mismatch table for the user (severity: breaks
   reading / wrong values / cosmetic / not yet relevant). Checklist covered: archive + index
   (checksums, data_kind spellings), array index fields (new "index"), chunk encodings + grid
   models (MS:9999001/2 placeholders vs real terms, parameter order, chunk_end), Numpress,
   profile/centroid via number_of_data_points/number_of_peaks, metadata column names, **time
   units (viewer assumes `time` = minutes ×60)**, placeholder chromatogram, imaging profile
   (affine convention image_px→ms_px, 0-based image centres → 1-based MS centres;
   registration_quality assumed_full_extent / teach_points; pixel_size_source), ion mobility.
2. Propose fixes; implement only after the user agrees. Re-run gates: `npm run typecheck`,
   `npx vitest run packages --exclude '**/corpus/**'`, corpus sweep (below), e2e on a scratch build.
3. If upstream mzpeakts is merged: rebuild it (`cd vendor/mzpeakts/lib && npm ci && npm run build`)
   and re-run grid/numpress goldens + full corpus sweep.

## 6. How to run things

```bash
# corpus server + sweep (writes sweep.jsonl to CORPUS_OUT)
cd ~/Claude/mzpeak-example-data/data && npx -y http-server . -p 8903 --cors -s   # background
cd packages/core && CORPUS_URL=http://127.0.0.1:8903 CORPUS_DIR=$HOME/Claude/mzpeak-example-data/data \
  CORPUS_OUT=<dir> SWEEP_TIMEOUT_MS=180000 npx vitest run --config corpus/vitest.corpus.config.ts corpus/corpus-sweep.test.ts
# grid twin A/B: GRID_A=<url> GRID_B=<url> npx vitest run --config corpus/vitest.corpus.config.ts corpus/grid-ab.test.ts
# e2e against a scratch build (never build into app/dist):
cd app && env -u VITE_BASE npx vite build --outDir <scratch>/dist-test   # then playwright with a temp config on :4174
# dev preview: .claude/launch.json "app" (port 5173)
```

## 7. Rules that matter

- Push ONLY to `okohlbacher/mzpeakviewer` (viewer) and `okohlbacher/mzpeakts` (submodule);
  anything else needs an explicit interactive "yes". Commit/push only when asked.
- Release = commit, push, tag (`git describe` == `app/src-tauri/tauri.conf.json` version — bump
  it before tagging), wait for `desktop.yml`, verify the DMG (codesign/spctl/stapler), then
  `gh release edit vX --draft=false`. CHANGELOG.md entry per release.
- Commit footer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Don't use the computer (screen control) for validation; use the Browser pane / tests.
- mzPeak spec is unstable: version-detect, fail loud, degrade gracefully.

## 8. Files and hosts

- Viewer engine: `packages/core/src/engine/{open,spectrum,chrom,optical,structure,store}.ts`,
  `packages/core/src/reader/{grid,scanCoords}.ts`, `reader/explorer/{summary,browse,timeAxis,cv}.ts`.
- App views: `app/src/views/{Summary,Imaging,Chromatograms,Spectra,Structure}.tsx`.
- Reader: `vendor/mzpeakts/lib/src/{data,grid,array_index,store,metadata,numpress}.ts`.
- Converter: `~/Claude/mzPeak/mzPeakConverter` (okohlbacher/mzPeakConverter; BACKLOG.md,
  vendor-audit in `~/Claude/mzPeak/output/vendor-audit-2026-09-23/`, unsent message to Joshua Klein there).
- Signing secrets: `tools/set-apple-secrets.sh` (vault `~/Documents/Admin/Software Signing`).
- Hosts: GitHub only (Pages + Actions); mzpeak.org via the user's deploy script.
