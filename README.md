# Kondapudi Santhosh Kumar — Portfolio

Static single-page portfolio inspired by minimal dark-mode engineering sites (`sati01.github.io`), with a 3-way focus lens switcher (`All` / `Hardware` / `Vision & Data`).

No build step required.

## Structure

- `index.html` — All sections (`Work`, `Experience`, `Research`, `Skills`, `Education`, `Contact`)
- `assets/css/styles.css` — Dark navy-charcoal design tokens, lens accent themes, responsive & print stylesheets
- `assets/js/main.js` — Focus lens switcher (`?focus=hardware` / `?focus=vision`), project expander, email copy button
- `assets/img/pcb-bench.jpg` — Featured Corindus Robotics card visual
- `assets/img/favicon.svg` — `SK` monogram favicon
- `assets/cv/Kondapudi_Santhosh_Kumar_CV.pdf` — Downloadable CV

## Deploy to GitHub Pages

1. Create a public GitHub repository named `Santhoshk190.github.io`.
2. Push this directory's contents to the `main` branch:
   ```bash
   git push -u origin main
   ```
3. In GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / `/ (root)`)**.
4. Site goes live at `https://santhoshk190.github.io/`.

## Customizing

- **Add a headshot**: Place a square photo at `assets/img/headshot.jpg` and replace `.avatar-initials` in `index.html` with `<img src="assets/img/headshot.jpg" alt="Kondapudi Santhosh Kumar">`.
- **Update CV**: Replace `assets/cv/Kondapudi_Santhosh_Kumar_CV.pdf`.
- **Deep-link a focus view**: Share `?focus=hardware` or `?focus=vision`.
