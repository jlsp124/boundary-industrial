# BOUNDARY

An independent architectural concept for industrial condominiums in Prince George, British Columbia. This is a design demonstration. It does not represent an approved development, a developer's sales office or an offering of real estate.

[Open Boundary](https://jlsp124.github.io/boundary-industrial/)

Explore [the court](https://jlsp124.github.io/boundary-industrial/#development), compare [the empty shell and workshop](https://jlsp124.github.io/boundary-industrial/#workshop), or go straight to [A01](https://jlsp124.github.io/boundary-industrial/#unit/A01). The 20 sample bays share one schedule across the model, drawings and unit finder. Enquiries generate a local checklist. Nothing is sent to a broker.

- [Research and buyer decisions](docs/research.md)
- [Creative direction and engineering references](docs/direction.md)
- [Architecture, Blender workflow, credits, replacement data and release checks](docs/guide.md)

## Local development

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`, then visit [the project path](http://localhost:4321/boundary-industrial/). In Windows PowerShell, `npm.cmd` is an alternative to `npm`.

`npm test` checks the schedule, routes, drawings, model and film index. `npm run check` checks Astro and TypeScript. `npm run build` produces a static site in `dist/`. Run `npm run preview` to serve that build.

## Deployment

The Pages source is GitHub Actions. Each push to `main` builds from the lockfile and publishes only `dist/`. The deploy job has separate Pages and OIDC permissions. Set the origin and project path in `astro.config.mjs` when moving the site.

## Rights

Original design, code and artwork are reserved to their respective authors. Third-party software remains under its own terms. Public visibility does not grant a licence to reuse project artwork or branding.
