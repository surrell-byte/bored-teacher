# Sprite sheet workflow

Use the Santa Run renderer as the reference for movement sprites:

- Keep run, jump, and duck/slide frames in separate action lists.
- Advance run frames from elapsed animation time (12 fps), not the browser repaint count.
- Crop each source pose to its visible alpha bounds, then draw it with a fit helper. Ground-align duck/slide frames; center-fit run and jump frames.
- Keep collision dimensions independent of the visible sprite dimensions.

## Registering a sprite sheet

Add a `sprite-manifest.json` beside the source sheets under `public/assets/games/<game>/`.
For new sheets, use equal-sized cells and keep every pose inside its cell. For example, a six-frame sheet with 362×724 cells is 2172×724 pixels. Leave at least 12 transparent pixels at each cell's left and right edges so a pose cannot touch or spill into its neighbor. Do not pack characters at variable widths or crop around each silhouette when creating a new sheet.

Declare the full source image dimensions, each frame's horizontal source region, generated output path, and named action-to-frame mapping. Put shared dimensions in the manifest-level `sourceSize`; when sheets in one manifest have different dimensions, set `sourceSize` on each sheet instead. A sheet can override the default WebP quality of 92 with an integer `quality` from 1 to 100 when needed to keep a large sprite within the asset budget. Add a `grid` to the sheet manifest to make QA enforce the cell layout and padding:

```json
{
  "grid": {
    "columns": 6,
    "cellWidth": 362,
    "cellHeight": 724,
    "horizontalPadding": 12
  }
}
```

For existing irregular sheets, leave `grid` unset and declare explicit source regions per pose; do not use that legacy fallback for new artwork. Set `minimumFrames` for looping actions such as `run`.

Run:

```sh
npm run qa:sprites
```

The command generates tightly alpha-cropped WebP frames, checks source dimensions, grid cell sizes and padding, bounds, overlap, missing/blank frames, narrow alpha fragments at crop edges, action indexes, and asset budgets, then writes a contact sheet for every action under `qa-results/sprite-previews/`. Review those previews before approving a new sprite set; the automated checks cannot judge whether a pose belongs in a particular action.

The audit report is written to `qa-results/sprite-sheet-audit.json`. Sprite QA is part of `npm run qa:release`.
