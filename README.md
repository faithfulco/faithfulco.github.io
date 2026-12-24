# Faithful Chiagoziem Onwuegbuche — professional portfolio

[faithfulo.com](https://faithfulo.com)

This repository contains the complete current website, built with static
HTML, CSS, vanilla JavaScript, Node.js and Python. No application server,
npm install or external website generator is required.

## Source structure

- `portfolio-source/` — maintainable code, content, local media and tests.
- `portfolio-source/README.md` — detailed editing and maintenance guide.
- `.github/workflows/publish.yaml` — automated tests and GitHub Pages deployment.

## Preview and test locally

From the repository root (use fresh output directories):

```sh
node portfolio-source/build-production.js review
python3 portfolio-source/test-production.py review --review
node portfolio-source/test-contact-production.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory review
```

Open http://localhost:8080. The review is not intended for public hosting
and cannot submit to Formspree.

Edit files in a feature branch and run the documented checks. GitHub Pages
publishes the approved build on main. Preserve the custom domain and HTTPS.
Only publish authorised content and images. Never commit credentials, private
CVs, confidential research, enquiry submissions or generated review files.
Preserve asset, font and third-party attribution/licence notices.
