# Model 03 — Reference Cutaway
Status: Hunyuan 3D v3.1 Pro generated an original textured GLB. Original binary upload verified (commit 805ba82); visual approval and stage integration remain pending. Do not list as a selectable completed model before asset validation.

## Visual target
Owner reference supplied December 11, 2026: wide residential architectural cutaway with exactly seven upper residential floors, one ground/pilotis level and three basement parking/service floors. Preserve existing Model 01 and Model 02. Do not replace the target with a generic primitive building or a flat image. The visible front and side composition, scale relationships, materials and details are acceptance criteria. Hidden sides and dimensions cannot be determined precisely from one image; document assumptions and obtain approval if exact geometry is needed.

## Reconstruction
- Left stone facade with dark glazing, exposed masonry and adjacent translucent cyan structural frame.
- Blue/red mechanical risers, yellow electrical conduits, visible plant and equipment.
- Central and right apartment bays with warm lighting, realistic furniture, glass railings and detailed finishes.
- Continuous illuminated glass lift shaft, exposed alternating stair flights.
- Landscaped pilotis level and roof garden with pergolas, plantings and rooftop equipment.
- Three open parking levels with cars, yellow markings, red service equipment, soil cutaway, retaining piles/anchors and foundation piles.
- Keep annotation labels outside the exported texture and mesh; VERTEX generates its own world-anchored tags.

## Deliverables and validation
Use an image-to-3D tool for reference reconstruction if available (fal Hunyuan 3D / Pixal3D / Tripo candidates, not yet tested). Check mesh integrity and texture fidelity against the reference. A generated single mesh is not a construction simulator. Split/remodel in Blender as needed, with separate named glTF nodes for site, excavation, retention, foundation, each structural level, walls, frames, mechanical, electrical, individual finishes, stair, lift, parking, courtyard, facade, glazing, fit-out and roof. Use existing VERTEX activity IDs, including structure:B3/B2/B1/G/L1…L7; retain local project identifiers. Make reusable level modules for configurable floor counts. Use fixed origin, metre-scale geometry, shared PBR materials, GLB with embedded textures, and optimize for tablet WebGL. Integrate only after visual review and stage visibility checks. Do not claim exact 3D reconstruction or photorealistic parity solely from a successful mesh-generation call.

## Generated asset and import
- Engine: Hunyuan 3D v3.1 Pro; Normal mode, PBR enabled, target 500,000 faces.
- Original generated GLB: 65,230,784 bytes; preview PNG: 196,198 bytes (provider-reported).
- Destination: `assets/models/model-03/model.glb`, `preview.png`, `asset.json`.
- GitHub Actions workflow `Import Model 03 asset` downloads, validates GLB header/JSON and PNG signature, computes SHA-256, records mesh/node/material counts and commits the binaries to main. Run: https://github.com/danialmor/VERTEX-Configurable-Construction/actions/runs/48742386445.
- Upload verified via successful Actions run, push logs and asset.json. The GLB contains one mesh, one node, one material and three images. Version 0.5.2 adds a separate preview-only Settings card and original GLB viewer. Vertical reveal uses a clipping plane; this does not create independent construction layers. Independent stage components, geometric accuracy and actual browser appearance are not yet verified.
