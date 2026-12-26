# Supabase browser client (vendored)

- Package: `@supabase/supabase-js`
- Version: `2.120.1`
- File: `supabase-js-2.120.1.js` (official UMD distribution)
- Source: https://registry.npmjs.org/@supabase/supabase-js/-/supabase-js-2.120.1.tgz
- License: MIT; see `SUPABASE-LICENSE.txt`.

Vendored locally so the single-file app and APK do not need to load a database SDK from a third-party CDN. Keep the version and license notice in sync when updating.

- Package: `@animateicons/vanilla`
- Version: `0.2.1`
- Bundle: `animateicons-onboarding.js` (tree-shaken `createIcon` and AnimateIcons shapes for the welcome CTA, round back button, guide timeline icons, animated storage cloud, account replay button, and SoloDone check mark)
- Entry source: `animateicons-onboarding.entry.js`
- Build: `npm i @animateicons/vanilla esbuild`, then `esbuild animateicons-onboarding.entry.js --bundle --minify --format=iife --target=es2020 --legal-comments=inline --outfile=animateicons-onboarding.js`
- Icons: Hugeicons `ChevronLeft`, `ChevronRight`, `Calendar01`, `BookOpen01`; Lucide `Repeat`, `ShoppingBasket`, `MessageSquareShare`, `ListOrdered`, `Cloud`.
- License and icon attributions: `ANIMATEICONS-LICENSE.txt`. The remaining onboarding pages use local HTML/CSS and the app's bundled icon shapes.
