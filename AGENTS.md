# Development instructions

- Use English for all UI, code documentation and repository documentation.
- This is a standalone repository; do not modify the main VERTEX repository without explicit authorization.
- Preserve the existing working simulator and project state compatibility when upgrading the visual engine.
- Use the embedded reference as the visual target; do not claim photorealistic parity unless verified.
- Maintain a fixed coordinate system and independently addressable construction components.
- Validate browser behavior, multiple basement and floor configurations, sequential completion, undo and project switching before claiming a feature is complete.
- Never commit tokens, credentials or private project data.
- For every user-visible release, increment the semantic version, update VERSION.json and CHANGELOG.md, and synchronize the embedded release manifest in index.html. Record only verified changes and disclose testing limitations. Publish the release metadata and corresponding application build together when possible. Keep the release notification storage key separate from project data.
- Follow PROJECT-IDENTITY.md for project identification and future VERTEX integration. The actual DimProject code is a string distinct from the local model ID and plugin UUID. Never generate or claim a verified VERTEX code automatically; use tenant-scoped authentication before live integration.
- Visual changes must be checked using actual browser-rendered screenshots and active renderer diagnostics. Geometry counts and successful deployment alone do not prove visual improvement. Never claim reference parity from code or tests alone.
