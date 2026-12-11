# WebGL model — 0.2.0

The existing simulator now defaults to a native WebGL renderer with an orthographic orbit camera. The original 2D renderer remains available via the 3D/2D view button and acts as a fallback if WebGL is unavailable. No external runtime dependencies are required.

## Geometry and controls

- Nominal basement footprint: 24 × 13 model metres, 3.15 m structural pitch. Upper floors are slightly inset. These are illustrative proportions, not engineering dimensions.
- Excavation, retention, foundation and floor frames are cumulative. The original activity IDs and local storage key are unchanged.
- Construction work packages generate modeled walls, finishes, pipes, electrical lines, elevator, stairs, parking details, landscaping and facade sections. Finishes that cover earlier finishes change visible material; this is not a BIM quantity model.
- Drag to orbit, wheel or +/- to zoom, Fit to reset. X-ray mode keeps front bays exposed, Ghost shows future structure, Reference opens the original design target.

## Validation

JavaScript syntax and finite, progressively increasing generated geometry passed all 16 combinations of 0–3 basements and 2, 3, 7 or 12 upper floors. The committed HTML and renderer were retrieved and checked. Actual browser shader compilation, interactive rendering, project persistence regression tests and live GitHub Pages deployment have not yet been verified. This is a geometric prototype, not photorealistic parity with the approved reference.

## Next visual work

Refine terrain and concrete materials, detailed architectural modules, lighting and glazing, realistic greenery and interior furniture; introduce independently addressable per-floor trade components and project dimensions. Keep the existing 2D fallback and saved data compatible.

## 0.3.0 — Detailed reference-oriented cutaway

The owner-approved visual target is a broad residential building with exposed blue structure and MEP on the left/center, detailed apartments, lift and stair core on the right, excavated soil and retaining piles, three configurable basement levels, parking, service equipment and rooftop landscaping. The embedded reference is preserved. The real WebGL model is generated from geometry, not a static rendering. Three profiles: Residential X-Ray (24 × 13 m, 3.15 m pitch), Compact Residence (18 × 11 m, 3.05 m pitch), Glass Residence (28 × 14 m, 3.45 m pitch). Profiles are illustrative and can independently use any supported floor counts. Profile IDs persist with the existing project code and progress. Completed-state preview never changes activity records and disables completion controls while active.

Detail includes vehicle geometry, translucent glazing, railings, furniture, landscape vegetation, layered soil, foundation pile details, mechanical risers, electrical conduits, staircase and elevator geometry, facade strips, roof equipment and a pergola. A directional shadow map is attempted when WebGL supports it; a simpler lighting pass remains as fallback. Interior warmth and emissive details are approximate, not physically based light transport. This does not yet reproduce the photorealistic reference exactly. Existing work package completion rules are preserved: trades appear after all structural levels are complete; per-floor trade status remains future work.

Validation: JavaScript syntax verified. 48 combinations (3 profiles × 0–3 basements × 2/3/7/12 upper floors) passed finite geometry and stage tests; largest tested model 120,114 triangles. Six mocked application interaction checks passed including non-mutating finished preview and return to actual progress. Live Pages verification failed and local Chromium did not expose WebGL in the test environment; actual shader compilation/rendering and iPad performance remain unverified. Next work is browser visual QA against reference, realistic texture assets, improved glass ordering, and per-floor trade controls.
