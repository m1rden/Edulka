# Supabase browser client (vendored)

- Package: `@supabase/supabase-js`
- Version: `2.120.1`
- File: `supabase-js-2.120.1.js` (official UMD distribution)
- Source: https://registry.npmjs.org/@supabase/supabase-js/-/supabase-js-2.120.1.tgz
- License: MIT; see `SUPABASE-LICENSE.txt`.

Vendored locally so the single-file app and APK do not need to load a database SDK from a third-party CDN. Keep the version and license notice in sync when updating.

- Package: `@animateicons/vanilla`
- Version: `0.2.1`
- Bundle: `animateicons-chevron-right.js` (tree-shaken `createIcon` + Huge `ChevronRight` used on the welcome button)
- Entry source: `animateicons-chevron-right.entry.js`
- Build: `npm i @animateicons/vanilla esbuild`, then `esbuild animateicons-chevron-right.entry.js --bundle --minify --format=iife --target=es2020 --legal-comments=inline --outfile=animateicons-chevron-right.js`
- License and Hugeicons attribution: `ANIMATEICONS-LICENSE.txt`.
