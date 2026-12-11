# VERTEX project identity contract

## Source of truth
Read-only inspection of `danialmor/VERTEX`, `msp-bi/index.html` (DimProject, `dProjects`, `VX3D_SRC`, schedule upload validation, `projectIdentity`, `matchProject`) and `msp-bi/build3d.js` informed this implementation. The dashboard uses a 3–6 digit project code, e.g. `1001`, and groups schedule versions as `1001_YYYY-MM-DD.xlsx`. `VX3D_SRC` selects projects by `String(uid)` and matches `FILES.code`. The plugin separately supports alphanumeric registration codes and a technical UUID (`sourceId` / `ProjectId`). Do not treat either as an automatically verified DimProject code.

## Local model identity
`id`: existing internal simulator identifier, unchanged by renaming or assigning a code. `code`: exact DimProject code as a string, optional for unlinked models. `name`: local display name. Assign the actual code from the user's VERTEX dashboard; never auto-generate a registered code. Codes must be 3–6 Latin digits, locally unique; numerically equivalent codes with leading zeros cannot coexist, and the original string is preserved for exact dashboard matching. Old projects migrate to a blank code without changing activities or history. JSON export/import preserves codes and rejects duplicate assignments. The project dropdown and viewport display the code when assigned.

## Local API
`VERTEXConstruction.listProjects()` returns `{id, code, name, linked:false}` entries. `getProjectByCode(code)` returns a copy of the exact-matching local project or null. `selectProjectByCode(code)` selects the matching model or throws. Existing ID-based API remains intact. These are local browser interfaces only; no network authentication, cloud verification, or cross-origin synchronization has been added. An assigned code is not proof of an authorized connection.

## Future integration
Use tenant-scoped authenticated lookup of the canonical DimProject code before reading/writing project data. Retain the plugin UUID separately if required; do not merge on a display name or infer an identity from a filename without validation. Use explicit mapping and user confirmation for conflicts. Do not copy real project codes or private project data from the main repository into the public simulator. The main VERTEX repository has not been changed.
