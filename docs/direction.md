# From landscape to loading bay

The first view needs to answer two questions at a glance. What kind of space is this, and where is it? A low northern skyline, an industrial facade and large lettering set the scene. The unit finder remains within one action. A buyer should never have to finish a film to read dimensions.

## Sequence

1. Start with daylight on a numbered row of bays. Layer large type behind a physical edge. Keep navigation in the quiet part of the sky.
2. Rise to show the court. Identify how a visitor and a truck approach the same unit. Show the open shell and an example fit-out with a recognisable entrance.
3. Hand control to the buyer. Link the whole property, individual shells, measured plan and comparison through unit IDs. A roof removal should make a physical difference clear.
4. Set the concept in the regional road network. Separate the site study from the map of actual streets.
5. Address unanswered questions. Offer a private preview of a request for drawings, terms and specifications.

## Design references

The supplied motion study demonstrated a useful sequence of overlapping type, a quiet hold, acceleration and local annotations. Reframe the shot for phones. Avoid expensive per-visitor video re-encoding and labels that can slide off the edge. No reference media or implementation is distributed here.

[111 West 57th](https://111w57.com/) aligns the identity to the tower while leaving the enquiry route visible. [Snøhetta](https://www.snohetta.com/) and [BIG](https://big.dk/) pair photography with a consistent editorial grid. [Pentagram's High Line](https://www.pentagram.com/work/the-high-line) connects graphics to physical wayfinding. Carry the orange entrance mark through the interface and make each small annotation serve a real purpose.

[Polestar](https://www.polestar.com/en-ca/polestar-4/) moves from a vehicle in context to a close study against a quiet field. [Porsche's Canadian catalogue](https://www.porsche.com/canada/en/models/) keeps variant specifications consistent. [Lusion](https://www.awwwards.com/sites/lusion-v3) and [Immersive Garden](https://www.immersive-g.com/) use scale and spatial continuity across sections. Retain that continuity, keep the browser scroll native and show useful information before loading interactive geometry.

## Engineering choices

- Render the first view using [Cycles sampling](https://docs.blender.org/manual/en/4.5/render/cycles/render_settings/sampling.html), [Principled materials](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/principled.html) and [colour management](https://docs.blender.org/manual/en/4.5/render/color_management.html). Protect [image discovery](https://web.dev/articles/optimize-lcp) so geometry cannot block the first paint.
- Follow [Blender glTF axes](https://docs.blender.org/manual/en/4.5/addons/import_export/scene_gltf2.html) and keep selectable components named during [mesh optimization](https://meshoptimizer.org/gltf/). [KTX2](https://threejs.org/docs/pages/KTX2Loader.html) is useful for large texture sets. For simple model surfaces prefer material colours and avoid a separate texture decoder.
- Account for [colour spaces](https://threejs.org/manual/pages/color-management.html), [environment lighting](https://threejs.org/docs/pages/PMREMGenerator.html) and [the cost of shadows](https://threejs.org/manual/pages/shadows.html). Batch repeating geometry, limit pixel counts, [render on demand](https://threejs.org/manual/pages/rendering-on-demand.html) and [dispose of resources](https://threejs.org/manual/pages/cleanup.html) as the viewer closes.
- Use native links and controls, respect [reduced motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), provide [alternatives to dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) and manage [modal focus](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). Test actual routes against the [GitHub Pages project path](https://docs.astro.build/en/guides/deploy/github/).
