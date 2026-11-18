# Studio direction studies

Two interactive alternatives for the same eight published prompts. `Volume` pairs each task with a material study. A two-stage optical shutter connects it to the prompt identity. `Cadence` features the framing and planning tasks above an index. Its document opens first, with one active parameter. Both have a light appearance and a phone layout.

## Run the comparison locally

From the repository root, use the pinned toolchain and the installed Playwright Chromium browser.

```sh
node design/studio-lab/build.ts /tmp/prompt-library-studio-review
node design/studio-lab/capture.ts /tmp/prompt-library-studio-review
node design/studio-lab/verify.ts /tmp/prompt-library-studio-review
```

Open `/tmp/prompt-library-studio-review/etudes-initiales.html` for the original comparison, or `index.html` for the compact revision. The same directory can be served over localhost. The capture step writes 45 actual browser views across the three prototypes. On a fresh build the reference link opens the original Ray.so page. The delivered review package includes a separate annotated photographic moodboard, comparison with the previous site, recordings and measured evidence.

The builder reads the Markdown and compiles the published catalogue using the same domain code as Astro. The studies reuse search, public favorite identifiers, field definitions, substitution, workshop passage selection and three daisyUI primitives. The standalone workshop bundle loads on first use. These files are outside the public route tree.

## Interaction scope

- Search by title, aliases, description or body. Category and favorite filters intersect. The arrow keys move through results, Enter opens a prompt, and Ctrl/Cmd K focuses search. Returning to the catalogue restores context and focus.
- Edit a field, select its linked occurrence in the document, retouch the text or enter reading mode. Clipboard confirmation follows a successful write. Denied access selects the complete prepared text in a modal. Answers stay in page memory for the lifetime of the prototype. Local preferences contain public IDs, appearance and the optional vibration preference.
- In the workshop, select a passage of the editable example, associate it with a named field and try a replacement. Selecting the linked phrase restores the original text selection. Editing the source updates passage offsets. Undo restores the previous association.
- The full publication flow, authoring metadata, legal routes and machine-readable endpoints remain part of the production application. User approval selects the direction for those surfaces.

## Reference observations

The private review package contains actual browser captures and the source of the historical Awwwards image. The decision comps in `comps/` are generated art-direction studies. The gallery uses screenshots of the working prototypes.

| Reference                                             | Observed choice and its influence                                                                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Ray.so Prompt Explorer](https://ray.so/prompts/code) | A compact header and closely spaced controls keep the collection available. Both studies lead with the actual task and use a single activation.                           |
| [Raycast](https://www.raycast.com/)                   | Saturated light follows the edge of a material on a dark neutral background. Volume confines color to a distinct object per task.                                         |
| [Linear](https://linear.app/)                         | A small luminance change separates layers. Its Product control changes background and text color over 100 ms. Cadence keeps operating controls quiet around the document. |
| [Resend](https://resend.com/)                         | The prominent object carries the visual weight while navigation stays compact. The feature banners separate graphic and reading areas.                                    |
| [Framer](https://www.framer.com/)                     | A large visual and short row of controls share one alignment. The layout keeps the working surface close to its title.                                                    |
| [Spline](https://spline.design/)                      | The rendered showcase gives the current scene a larger footprint. Colored materials distinguish task identities. The embedded WebGL scene was unavailable during capture. |
| [Vercel](https://vercel.com/)                         | A well-defined baseline and edge anchor high-contrast shapes. The prototypes use a stable reading column and clearly bounded interactive targets.                         |
| [Awwwards](https://www.awwwards.com/)                 | The measured reference is a dated, published screenshot. Live access returned HTTP 403. The captured composition puts a single work in focus.                             |
| [Codrops](https://tympanus.net/codrops/)              | Individual images supply variety alongside a fixed reading axis. Cadence applies that relationship to its illustrated pair and task index.                                |

## Material and motion

Volume uses Instrument Sans and eight individual WebP studies. Cadence uses Geist and two blue and copper ribbon studies. Both use Geist Mono for technical values. Image prompts and processing details are in `assets/image-provenance.json`. Fonts are served locally. The Geist files are from the upstream `geist` 1.9.2 distribution and Instrument Sans from `@fontsource-variable/instrument-sans` 5.3.0. Their SIL Open Font Licenses are included beside them. No package is added to the application or its lockfile.

| Interaction             | Feedback                                                                                                                                                               | Reduced motion                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Open or return, Volume  | The source aperture closes within its image in 105 ms. The destination opens in place in 185 ms. A subsequent navigation supersedes a pending transition.              | The requested page and focus appear immediately.           |
| Open or return, Cadence | The optical marker reveals with a 230 ms mask. The heading travels 4 px in 160 ms on entry.                                                                            | The marker and title appear in their final positions.      |
| Filter and save         | Remaining tasks move to their new positions, removed tasks release in 105 ms, and the bookmark compresses locally.                                                     | Results and the pressed state update immediately.          |
| Select a variable       | The corresponding control receives focus, the linked state persists, and scrolling occurs only when necessary.                                                         | The same focus and linked states remain visible.           |
| Confirm copying         | Clipboard success updates the icon and the live region. Volume traces a document edge and Cadence settles the checkmark. Intervening edits retire stale confirmations. | The checkmark and textual acknowledgement appear directly. |

Haptics default to off. A coarse pointer and the Vibration API are required. Saving requests 8 ms; a confirmed copy requests 14 ms. Hidden pages and reduced motion suppress pulses. The lab tests can check these requests under emulation. Physical sensation depends on a compatible device.

## Volume compact

The owner selected Volume's material direction. The compact layout is a review candidate. Open `volume-review.html` in the built folder to compare all three working prototypes at identical sizes, inspect the material samples and follow the two versions of the card-to-document transition.

### Reproduce the review

Build the offline prototypes, capture the catalogue, studio and workshop in all three versions and verify the shared behavior. The compact check also builds an isolated prompt with a previously unseen public identifier with a new category and exercises its generated object and document. It uses a temporary content directory.

```sh
node design/studio-lab/build.ts /tmp/prompt-library-studio-review
node design/studio-lab/capture.ts /tmp/prompt-library-studio-review
node design/studio-lab/verify.ts /tmp/prompt-library-studio-review
node design/studio-lab/verify-compact.ts /tmp/prompt-library-studio-review
```

Serve the directory on loopback to measure focus transfer, hit-test the main controls during navigation and exercise the browser clipboard with synthetic text. The study also saves the component-state screenshots used by the comparison. Run the builder again after capturing evidence to include the measurements, recordings and Impeccable frame links present in that output directory.

```sh
python3 -m http.server 4377 --bind 127.0.0.1 --directory /tmp/prompt-library-studio-review
```

Use a second terminal for the measurement and final build.

```sh
node design/studio-lab/study-compact.ts /tmp/prompt-library-studio-review http://127.0.0.1:4377/
node design/studio-lab/build.ts /tmp/prompt-library-studio-review
```

### Composition and materials

- Two columns on desktop give every task the same weight. On a phone, the cards become one list with shared separators. The search, category filters and sort operate on the real catalogue. A favorite attaches to the public ID. With objects disabled, text and a task glyph carry the hierarchy.
- Instrument Sans carries headings, working text and controls. Geist Mono handles counts and filenames. The canvas is graphite `#101113` or porcelain `#f4f3f0`. The control panel, text, boundaries and secondary labels have separate semantic roles in `compact.css`. Signature colors identify prompts. A locally derived foreground preserves the contrast of interactive passages in both themes.
- Adding a published Markdown file triggers the same compiler, taxonomy and material builder as the other prompts. The public ID selects one of eight geometries, one of eight pigments, a finish and two orientation parameters. Material properties depend on the identifier, so renaming a task or reordering the collection keeps its identity. The browser receives a transparent 180 × 180 WebP. Fallback icons and published descriptions cover new entries. The standalone sample browser uses three unpublished IDs.
- The builder ray-marches rounded solids, open frames, rings, twists or offset plates in a fixed orthographic studio. Strip lights, edge reflections, ambient occlusion and an alpha channel give the small objects dimensional edges. The existing Sharp encoder downsamples the render. The image is independent of browser graphics hardware. Full runtime 3D would add a scene and draw loop to every card. A purely flat vector would need individual material approximations. The prototype combines a built image with a transient specular highlight masked by that image.
- The same object and signature color enter the studio with the document. Inline source occurrences take users to the active editor, and the return control restores the same occurrence. On mobile, the document and parameters share one working area. Required-field progress remains in the parameter control. Free editing and copying use the established template renderer.
- The workshop keeps source editing next to the live trial. Selecting a passage and naming a field enables binding. The linked-fields list restores the original selection, supports undo and includes a disclosure for the full marked-up source.

### Gesture specification

The route and keyboard focus change on activation. The destination object settles from the source direction inside its own slot. Travel is capped at 7.5% of the slot width and lasts 195 ms. The diagram-free fallback, a hidden tab or reduced motion suppress spatial movement. To compare the former shutter on exactly the same geometry, open `compact.html?transition=diaphragme`. Use `?objets=0` for the text and glyph treatment. Explicit preferences supersede the system appearance. The review link can request an initial dark or light appearance.

Search and filter results preserve item positions through the existing layout animation. Buttons compress locally. Saving changes the pressed state. Copying paints a check and a document-edge trace only after the clipboard promise succeeds for the current text. On denial, the manual-copy dialog selects the complete prepared text. The optional vibration uses the existing coarse-pointer, activation, visibility and reduced-motion guards. Test values and edits stay in tab memory.
