# Faithful Onwuegbuche — portfolio source

Professional portfolio for https://faithfulo.com. The current website uses
static HTML, CSS and vanilla JavaScript generated with Node.js and Python.
There is no npm dependency, framework, database or application server.

This is the maintainable source, not the generated website. Keep content in
the source files and rebuild after editing. GitHub Pages publishes the result
of an approved GitHub Actions build.

## Local development

Requires Node.js (a supported LTS release) and Python 3. The core build and
tests use the standard libraries only. From this directory:

```sh
node build-production.js ../review
python3 test-production.py ../review --review
node test-contact-production.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory ../review
```

Use a fresh output directory for every build (or clear only generated local output yourself). Visit http://localhost:8080. Use the navigation to inspect individual pages.
The private review is non-indexable and cannot submit enquiries to Formspree.
Noindex is not access control; do not upload review builds to public hosting.

For a portable offline visual preview:

```sh
python3 build.py ../preview.html
node test_preview.js ../preview.html
```

The offline HTML uses hash navigation and an email-draft workflow. It is for
inspection, not publication. For a production-style SEO validation without
network delivery or a live deployment:

```sh
node build-production.js ../seo-test --verify
python3 test-production.py ../seo-test
```

Never deploy a review or verification build. Generate the public site only
after release approval, with the publication settings described below.

## Source map and everyday edits

| File | Purpose |
| --- | --- |
| `data.js` | Profile, public contact links, roles, skills, news, publications, awards, project summaries |
| `site.js` | Page rendering, navigation, filters, theme, gallery and interactive map |
| `site.css`, `production.css` | Typography, colour tokens, layouts, responsive and accessibility rules |
| `template.html` | Shared document shell for offline preview |
| `experience-details.js` | Stable experience anchors, employer links, technical focus |
| `case-studies.js` | Detailed flagship projects |
| `articles.js` | Articles, identifiers, metadata and body content |
| `gallery.json`, `gallery/` | Gallery order, captions, alternative text, photographs |
| `portrait.jpg`, `assets.js` | Source portrait and local media records |
| `fonts/`, `web-assets/` | Local fonts, licences and generated optimised web assets |
| `citations.json`, `engagement.json`, `land.geojson` | Dated metric and geography snapshots |
| `build-production.js`, `production-support.js` | Static routes, SEO metadata, privacy page, fingerprinted assets |
| `contact-production.js` | Production enquiry review, AJAX delivery, error handling and confirmation |
| `release-config.json` | Canonical domain, public form ID, release/date flags and approved articles |
| `test_preview.js`, `test-contact-production.js`, `test-production.py` | Automated regression and release checks |

For example, to change homepage section order, edit the section calls in
`home()` in `site.js`. To add a blog, add a uniquely identified article in
`articles.js`, check its factual and citation content, add its ID to
`approvedArticles` after approval and run the checks. Preserve existing route
identifiers and published links.

Logo frames are defined together in `site.css` (role-logo and org-logo).
Keep logo images inside fixed-size flex containers with object-fit: contain;
the mobile homepage uses a separate fixed-width grid track for the logo and
a flexible track for copy. Do not reintroduce a broad .role > div flex rule.
Social SVGs use their existing bounded links. Original logos retain their
proportions; the NCI asset's transparent border is accommodated with
reduced frame padding.

For experience entries keep `data.js` and `experience-details.js` aligned by
role. Use official HTTPS organisation links. Keep a distinction between
demonstrated per-role skills and related CV skills. Do not add unpublished
employer results or restricted research.

## Photographs, typography and other assets

Use the owner-approved photos and preserve credits. Add accurate alternative
text and intrinsic dimensions to gallery records. `GALLERY_INTERVAL` in
`site.js` controls the five-second carousel cadence.

Rebuild optimised assets only when media changes:

```sh
python3 prepare_assets.py
./make-social-card.sh
```

These optional tasks require Pillow, ImageMagick and Python fontTools as
applicable. The retained owner-provided media records use local files, not remote personal-site links. The checked-in optimised assets are sufficient for the core
website build. Self-hosted Crimson Text and DM Sans fonts include their
licences. Asset fingerprinting, lazy loading and size checks are built in.

## Contact and CV enquiries

The production contact page provides general enquiries, CV requests, and
speaking engagements in one form. It validates fields, prepares a private
review, and sends a POST request to the configured Formspree endpoint only
when the visitor explicitly chooses Send enquiry. A success receipt includes
a direct email alternative. It acknowledges the submission, not actual
delivery to the owner's inbox; Formspree may hold over-limit submissions.
Unconfirmed requests retain the review and copy/open-email options. No
automatic retries occur. Keep the direct mail link and no-JavaScript contact
option available. Private CVs are not distributed as public downloads.

The Formspree form ID is public and not a secret. Do not add an account
password, API key, or service SDK. Keep the project restricted to faithfulo.com,
review the spam folder and Over Limit folder, monitor the allowance, and
remove enquiry records when no longer needed. See the private handover for
the integration test record and detailed provider checklist.

## Security and privacy

- The production builder uses a restrictive Content Security Policy,
  self-hosted scripts, styles and assets, and script integrity metadata.
  The review/verification modes disallow external network form submission.
  A live build allows AJAX connections only to the configured Formspree origin.
- Use escaped, safe links and text for all user-controlled values. Form data is
  never logged or stored by site code. Formspree and email are external services
  and the privacy page explains their involvement.
- Never commit secrets, private CVs, confidential research, incoming enquiries,
  or unapproved material to the public repository. The `.gitignore` helps
  prevent mistakes but is not a substitute for reviewing all files and history.
- The optional metrics refresh uses environment variables for credentials.
  Link to external sites with safe URL handling and appropriate rel attributes.
- Keep the release checks running and review dependency and hosting security
  separately. Automated checks are not a penetration test or accessibility
  certification.

## Metrics updates

Google Scholar headline figures (151 citations, h-index 7, i10-index 6) were
owner-confirmed in December 2026. The homepage rounds citations to 150+.
Map, trends and citing publications use the separate dated OpenAlex snapshot.
Null or unavailable data must not be reported as zero. The optional refresh
retains the last verified snapshot if a source is unavailable.

```sh
# Set OPENALEX_API_KEY securely in the shell if needed.
# Optional GITHUB_TOKEN: keep it in the shell/secret store, never in source.
python3 refresh_metrics.py --source github --source zenodo --source openalex --dry-run
python3 refresh_metrics.py --source github --source zenodo --source openalex
```

Review new values and source dates before committing. Do not run scheduled
network refreshes without testing credentials, validation and quotas.

## Publication and rollback

The canonical domain is `https://faithfulo.com`. Keep the existing Pages
custom-domain setting, HTTPS and DNS. Deploy the generated HTML from GitHub
Actions, not from this directory directly. The standalone build is the entire website. Always generate into an empty or new output directory; the builder refuses to overlay existing files.

For the first release, use the accompanying deployment runbook. A live build
requires `releaseApproved: true`, a real `publishedDate`, and verified
Formspree if its ID is present. The current prepared candidate records
provider verification but leaves publication approval false. Once the release
is approved, maintain stable URLs, run the full checks and make changes in
a feature branch before merging to main. For rollback use a Git revert of
the release commit; do not reset history or change DNS to undo a code update.

Relevant official documentation:
- https://docs.github.com/en/pages
- https://help.formspree.io/
- https://help.openalex.org/
