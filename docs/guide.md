# Boundary project guide

This is an independent study. All unit numbers, statuses, dimensions, roofs, parking, equipment, trees, terrain and fit-outs are illustrative. The regional map locates a public road junction. It gives no parcel boundary or travel time.

## How the site fits together

Astro renders one document. `src/pages/index.astro` orders the scenes, `src/components` supplies semantic HTML, and `src/styles/base.css` sets colour, type and spacing. `src/lib/app.ts` coordinates hash routes, focus, history and enquiry context. Hashes work on a fresh GitHub Pages visit because only the project root is requested.

| Fragment | Behaviour |
| --- | --- |
| `#development`, `#workshop` | Jump to the two buildings or compare empty and fitted views of A01 |
| `#units?building=B&basis=ground&min=4000` | Filter available ground-floor space |
| `#unit/A01` | Isolate and orbit a unit, lift or restore its roof |
| `#unit/A01/plan?level=mezzanine&measure=metric` | Open a measured, printable drawing |
| `#compare/A01+B03+A10` | Compare up to three records |
| `#clearance/A01`, `#location`, `#questions` | Check vertical space, nearby infrastructure and unresolved questions |
| `#enquire/A01+B03` | Prepare a printable question list without submitting contact information |

The opening loads a responsive still and a depth mask. `flight.ts` projects the measured door and entrances onto the same camera path as Blender. `reel.ts` uses a short, indexed video stream and up to nine cached frames. Browser video seeking is the fallback. The review edition uses the existing wide movie, whose parked vehicle is simpler than the newest still. Portrait uses two stills until a complete portrait film is encoded. Reduced motion and Save-Data use stills too.

`studio.ts` loads the Three.js viewer on demand. `model.ts` keeps named pivots for each bay, pauses offscreen, renders on change and uses a higher pixel budget at rest. The site plan, unit list and measured SVG drawings work independently of WebGL. Without JavaScript the schedule remains readable. `shortlist.ts` shares a URL or exposes a selectable link. `enquiry.ts` turns controlled choices into a temporary brief via `src/data/enquiry.ts`. There is no enquiry endpoint, CRM, contact field or saved personal profile.

## Replacing the concept with approved information

1. Obtain a dated survey and site plan, CAD or BIM model, elevations, sections, roof plan, area schedule and the measurement standard used for strata and usable areas. Confirm entrance, door, stair, service, column, equipment and clearance dimensions.
2. Request signed-off finishes, power, heating, ventilation, slab loads, sprinkler clearances, truck turning paths, parking, snow storage, strata boundaries, permitted uses and leasing restrictions. Confirm availability, release dates, fees, deposits, pricing, approvals and construction milestones separately.
3. Update `src/data/court.json` and validate through `resolveCourt` in `src/data/units.ts`. Keep stable IDs. A row has a front centre in feet, direction 0 or 180 degrees, depth, clear height and an ordered bay list. Each bay supplies width, door width and height, mezzanine footprint and status. Use [0,0] for no mezzanine. Width times depth gives nominal ground area, with the upper floor added once. These rectangles cannot represent irregular suites, nonstandard stairs or surveyed area exclusions. Extend the schema, drawing and geometry together for those cases.
4. The local origin is the front left corner. X follows the frontage, Y points inside and Z points up. Multiply feet by 0.3048 for Blender metres. glTF transforms this to X, Z, −Y. Retain `Unit_A01` and child names such as `A01_Floor`, `A01_Facade`, `A01_Walls`, `A01_Structure`, `A01_Roof` and optional `A01_Mezzanine`. Reconcile the SVG in `plan.ts`, section in `section.ts`, selection bounds, camera targets, workshop and court layout against the new source. The fitted room is specific to A01 and the film references A05 and B06.
5. Regenerate the model and imagery below. Check the dimension tests against approved figures, then review every plan, printed page, link and picked bay. An availability-only edit requires a static rebuild. For live inventory, adapt a versioned feed keyed by the same IDs and confirm status on the server before accepting requests.
6. Obtain branding and photography permissions, an approved broker contact, routing rules and a privacy and retention policy. Add a separately reviewed submission endpoint and consent flow before collecting information. The illustrative-mode guard and noindex policy are intentional. Revisit both only after project approval.

## Rebuilding assets

Normal web development uses the committed files. To regenerate sources, use portable Blender 4.5.9 LTS and a Python environment separate from Blender. The recorded Python version is 3.14. Run these commands from the project root in PowerShell. Point `BLENDER` to your own executable if its location differs.

```powershell
$env:BLENDER = "$env:LOCALAPPDATA\Tools\Blender\blender-4.5.9-windows-x64\blender.exe"
python -m venv .local\tools\venv
$py = '.local\tools\venv\Scripts\python.exe'
& $py -m pip install -r tools/requirements.txt
npm.cmd ci
npm.cmd run layout
& $py tools/materials.py
npm.cmd run model
& $py tools/render.py all --dry-run
```

`tools/materials.py` checks the hashes of downloaded environment, asphalt and sign sources. `npm run model` exports the web geometry, runs gltfpack and verifies every slab. Back up any hand edits to the generated scenes first. Only regenerate the shots that changed. A full movie is a long CPU job.

```powershell
& $py tools/render.py wide tall evening workshop vacant
& $py tools/render.py film-tall film-wide --threads 8 --resume
npm.cmd test
npm.cmd run check
npm.cmd run build
```

The first command writes packed `Boundary-Wide.blend`, `Boundary-Tall.blend`, `Boundary-Evening.blend`, `Boundary-Workshop.blend` and `Boundary-Shell.blend` under `.local/blender/`. Their sibling directories hold full-size PNGs. Use `--pack-only` to encode from existing images. The packed camera files include 145 keyed frames. Reuse `--resume` only for an unchanged scene and camera. Start a clean sequence after any change. The review workstation has partial replacement frames in `.local/blender/Flight-Tall/` and the original wide sequence in `.local/blender/film-wide/`.

The film command creates paired H.264 and JSON files in `src/assets/film/`. Keep each pair together. Each stream has 145 frames at 24 fps, eight-frame key intervals and no B-frames. `tools/tracks.py` checks the two camera layouts against Blender projection data. Review and commit the updated `public/views/`, `public/model/`, camera tracks and film pairs together. Leave raw sources, render caches and personal files outside Git.

## Map and credits

`python tools/map.py src/data/prince-george.json --cache .local/map-cache` regenerates the map from the City's open layers and OurAirports. A fresh cache downloads updated inputs. Check the resulting labels, licences and reference points before publishing. The SVG uses NAD83 / UTM zone 10N with ten metres per drawing unit.

- Contains information licensed under the [Open Government License – City of Prince George](https://pgmapinfo.princegeorge.ca/opendata/CityofPrinceGeorge_Open_Government_License_Open_Data.pdf). Runway data from [OurAirports](https://ourairports.com/data/).
- [Kloofendal Overcast Pure Sky](https://polyhaven.com/a/kloofendal_overcast_puresky) by Greg Zaal and [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) by Rob Tuytel are [CC0 resources from Poly Haven](https://polyhaven.com/license).
- Instrument Sans, Jost and Archivo are distributed under the SIL Open Font License. See [interface font notices](../public/fonts/OFL.txt) and [sign font notice](../public/fonts/archivo-OFL.txt).

## Checking a release

Use the built preview or an explicitly selected public URL. Browser checks write results to `.local/checks/`.

```powershell
npx.cmd playwright install --only-shell chromium
$env:BOUNDARY_URL = 'http://localhost:4321/boundary-industrial/'
node tools/qa/delivery.mjs
node tools/qa/journeys.mjs
node tools/qa/motion.mjs
node tools/qa/responsive.mjs
node tools/qa/accessibility.mjs
node tools/qa/performance.mjs
node tools/qa/performance.mjs --limited
npx.cmd playwright install firefox webkit
node tools/qa/engines.mjs
```

The delivery check compares local files with the selected deployment, including complete films and byte ranges. Responsive checks save screenshots for visual review. The performance test uses fresh Chromium contexts with cache disabled and observes 1.7 seconds beyond the opening load. The limited profile adds 100 ms latency and caps download at 500,000 bytes per second. These are laboratory observations. Browser emulation and axe scans leave physical device testing, screen reader review, real network conditions and final plan verification outstanding.
