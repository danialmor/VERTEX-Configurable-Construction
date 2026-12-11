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

## 0.3.1 — Architectural Studio

The approved reference is still the target; the previous native renderer did not meet its visual fidelity. The default display now attempts a local Three.js r160 studio renderer with physically based surface materials, procedural color and bump textures, reflective environment lighting, directional soft shadows, warm interior lights, translucent X-ray structure, and a light architectural presentation with optional construction-system callouts. Three.js is vendored with its MIT license; no CDN runtime dependency is needed. The native WebGL and original 2D views remain fallbacks. All three profiles retain their existing illustrative dimensions, project codes and activity-gated geometry. Standard WebGL is selectable in Display settings.

The Studio materials are procedural, not photographic scans, and the model is still generated rather than an artist-authored photorealistic building asset. It is not yet a visual match to the approved render. The public website could not be opened from the verification environment; GPU rendering, actual shadow/glass appearance, mobile performance and a visual comparison are not verified. All 48 geometry-to-material partition tests passed, including finite values and no lost vertices; excavation-only produced soil geometry with no glazing. Release manifest and embedded history match, and the vendored library blob matches upstream r160. The existing project storage key remains unchanged.

Next quality work: inspect a real rendered screenshot before accepting visual parity; replace generic architectural primitives with reusable detailed assets for windows, furniture, vehicles, foliage, plant rooms and stairs, and use realistic, licensed texture maps. Keep the approved reference separate from actual-progress rendering. Do not mark the visual target complete until the owner can compare the actual live model against it.

## 0.4.0 — Rebuilt residential geometry and visible renderer diagnostics

The Residential X-Ray profile now uses an illustrative 32 × 14 m footprint and eight structural bays. New stage-gated front geometry includes projecting stone facade panels, recessed windows, deeper apartment balconies, outward glazed lift shaft, alternating staircase flights, lobby canopy and prominent exposed MEP risers. The other model profiles retain their dimensions. This is a geometry revision, not just a shading change. The same saved project identities and task IDs are retained. The toolbar identifies Studio versus Standard/2D fallback; failed Studio rendering exposes the error instead of silently appearing to be an upgrade. Script URLs are cache-versioned. A GitHub Actions browser QA workflow captures real desktop and tablet render screenshots and checks that Studio is active and preview leaves saved state intact. This workflow must actually complete before claiming browser validation. Local Chromium in the assistant environment does not expose WebGL. The earlier v0.3.1 Pages deployment succeeded according to GitHub Actions, but v0.4.0 deployment and browser QA are not yet verified. Geometry generation passed 16 residential floor/basement combinations; photorealistic parity is still unverified and is not claimed.
