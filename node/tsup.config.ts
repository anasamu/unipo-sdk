import { cpSync } from 'node:fs';
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/katalog.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  target: 'es2022',
  platform: 'neutral',
  treeshake: true,
  // Data katalog per modul tetap berkas terpisah (dist/katalog-data/*.mjs) yang dimuat saat dipakai.
  external: [/^\.\/katalog-data\//],
  onSuccess: async () => cpSync('src/katalog-data', 'dist/katalog-data', { recursive: true }),
  // Dokumentasi tetap ada di .d.ts (untuk autocomplete); kode JS cukup tanpa komentar.
  esbuildOptions(o) {
    o.minifyWhitespace = true;
    o.minifySyntax = true;
    o.minifyIdentifiers = false;
    o.keepNames = true;
  },
});
