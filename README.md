# Harshit Gangwar Portfolio

This is a static website. The deployable files are in `dist/`, with Three.js, GSAP, and the display font served locally.

To preview the site from this directory, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and open `http://127.0.0.1:8000/`. Open it through the server so the browser can load the Three.js modules.

Edit the portfolio content and project details in `dist/index.html`, the visual styles in `dist/style.css`, and the hero scene in `dist/scene.js`. The contact and project interactions, plus GSAP scroll transitions, are in `dist/site.js`.
