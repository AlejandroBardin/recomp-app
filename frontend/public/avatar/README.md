# Renders del avatar

Los renders son **opcionales y personales**: este repositorio no incluye
ninguno. Sin archivos, la app dibuja un héroe SVG neutro que evoluciona con tu
progreso.

Si querés usar tus propios PNG:

1. Seguí la especificación y los nombres de [`ASSET_MAP.md`](../../../ASSET_MAP.md).
2. Dejalos en esta carpeta.
3. Regenerá el índice:

   ```bash
   cd frontend
   npm run avatar:manifest
   ```

4. Commiteá los PNG **y** `manifest.json`.

Nunca subas fotos de una persona real (ni tuyas) al repositorio.
