# Saint Industry

An interactive 3D city of AI and frontier-tech headquarters. Tap the Saint wordmark to enter, move through equations in ice light, then scroll through the glowing SAINT tunnel and clouds into the skyline. Explore, pin, and share a personal city. The official palette is Gunmetal & Ice: deep gunmetal black, raw architectural steel, crisp ice-silver glow, and pure white.

## Stack

- Vite
- Three.js
- GSAP
- TypeScript
- Postgres waitlist (`POST /api/waitlist`, public `GET /api/waitlist/count`)

All geometry, materials, clouds, stars, and the ground grid are procedural.

Social links live in `SAINT_SOCIAL_LINKS` and `SAINT_SOCIAL_GROUPS` in `src/socials.ts`.

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

GitHub Pages deploys automatically from `main` through `.github/workflows/deploy.yml`. The production site is served at `https://sadikibaraka14-hub.github.io/saint-industry/`.

Saint Industry is an independent visual directory and is not affiliated with the listed companies.
