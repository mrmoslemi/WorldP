# World P screenshot globe

Unzip, open a terminal in this folder, and run:

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000. The viewer needs a modern browser and the included files. No API keys, internet tiles or JavaScript packages. Drag to rotate and scroll to zoom. Inspect a position for longitude, latitude, unit XYZ and its winning source frame. Source coverage colors distinguish the ten views.

## Edit and save
Choose a line layer to see the extracted edges. Move vertex edits the nearest displayed vertex within 15 canvas pixels. Draw line adds vertices by clicking. Finish line commits the stroke. Undo reverses the last operation. Export GeoJSON before closing. Import it next time, or replace traces.geojson with the export to make it the default. Browser edits stay in memory until export. Imported files replace the displayed line collection. You may also edit the PNG texture in its existing equirectangular layout.

Coordinates are [longitude, latitude] in degrees. Export includes properties.unitXYZ corresponding to each vertex: X = cos(lat) cos(lon), Y = sin(lat), Z = cos(lat) sin(lon), with radians in these formulas. These coordinates lie on a unit sphere. They encode neither true elevation nor surface relief. The atlas spans -180 to +180 longitude left-to-right and +90 to -90 latitude top-to-bottom, pixel centered.

## Rebuild or refine
The supplied map uses only the ten attached images for surface colors and line extraction. Geographic orientation is established with manually estimated landmark coordinates, an assumption needed to anchor the sphere. No modern coastline, terrain model, or climate data are composited. sources/ holds the original captures renamed 0 through 9 in screenshot-filename chronological order. Each entry in calibration.json uses that order. Anchor rows contain name, longitude, latitude, pixel x, pixel y, measured from the top left of each 2048 × 1150 image. Edit the image-point and geographic coordinates or add anchors distributed across the face. Then:

    python3 -m venv .venv
    . .venv/bin/activate
    pip install numpy scipy pillow matplotlib contourpy
    python rebuild.py

The build fits a circular limb to blue globe edges and fits view longitude, latitude, roll and perspective to the landmarks. It projects each atlas texel into each screenshot and picks the most face-on available sample, reducing priority near cropped edges. It excludes video controls and the outer limb. Source transitions can shift coastlines and produce seams. sources.png is a per-texel provenance map: 0 means no observation, 1–10 refer to source files 0–9. No-data has charcoal pixels in atlas.png. fit.json records fitted parameters and per-anchor in-sample pixel residuals. The perspective model assumes an undistorted centered spherical camera; estimates can be improved with additional landmarks.

traces.geojson contains candidate boundaries of blue and very bright neutral-colored areas, extracted by contouring color masks, with source seams suppressed. Water, underwater shading, shadows, snow, ice, and clouds can be confused. Small contours are omitted; boundaries can be incomplete. These are unclassified image edges rather than certified shorelines or ice margins. Neither the age depicted nor local navigation distances were independently validated. Rebuilding replaces generated files, so retain exported edits separately.
