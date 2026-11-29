# Harshit Gangwar Portfolio

This is a static website. GitHub Pages serves `docs/` from the `main` branch. Three.js, GSAP, and the display font are served locally.

To preview the site from this directory, run `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and open `http://127.0.0.1:8000/`. Open it through the server so the browser can load the Three.js modules.

Edit the portfolio content and project details in `docs/index.html`, the visual styles in `docs/style.css`, and the hero scene in `docs/scene.js`. The contact and project interactions, plus GSAP scroll transitions, are in `docs/site.js`.
