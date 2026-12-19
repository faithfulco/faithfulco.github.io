# Faithful Onwuegbuche — public portfolio

This directory contains the maintainable portfolio source. Its build overlays only
the new homepage and the /portfolio/ namespace on Hugo's existing public output.
Legacy Hugo content, assets, and publication URLs are retained.

## Build and update

Run `node portfolio-source/build-production.js public` after the existing Hugo
build. The GitHub Pages workflow does this automatically before it uploads its
artifact. No additional npm dependencies are required.

- `data.js`, `articles.js`, `case-studies.js`: portfolio content.
- `site.js`, `site.css`, `template.html`: interface and design.
- `assets.json`, `assets/`, `portrait.jpg`: public images and source metadata.
- `land.geojson`: Natural Earth base map.
- `citations.json`, `engagement.json`: dated snapshots of public metrics.
- `refresh_metrics.py`: optional manual public-metric refresh; no scheduled refresh or tokens.
- `build-production.js`: renders 36 static routes, shared assets and a sitemap,
  including URL aliases for the publication and CV sections.

The contact and CV request forms prepare email drafts; they do not submit or
store personal information. Private CV files are not included. Research notes
retain their original content; planned articles remain labelled as planned.

For rollback, revert the portfolio deployment commit and rebuild the original
Hugo site. Existing source and history have not been removed.
