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
