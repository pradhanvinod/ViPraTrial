# Original Source Assets Directory

Place all downloaded raw 3D models (`.glb`, `.gltf`, `.fbx`, `.obj`, `.blend`, `.usdz`), source textures, brand logo vectors, and license files here.

**Rules:**
1. Never delete, overwrite, or rename original downloaded assets placed here.
2. Files in `assets-source/` are never served directly by `apps/web/public/`.
3. Optimized runtime web builds (Draco `.glb`, WebP/KTX2 textures, `.webp` fallback posters) are exported to `apps/web/public/models/` and `apps/web/public/posters/`.
4. Existing 2D moodboard/reference images in root `3dImages/` are preserved untouched for Phase 0 audit accountability.
