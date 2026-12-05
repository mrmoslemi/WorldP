# Local Codex handoff

For a fresh checkout, clone https://github.com/mrmoslemi/WorldP.git and open the resulting WorldP directory in the Codex app. For an existing checkout, check git status first and run git pull --ff-only from the repository root.

From the root run:

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000/Globe/ for the offline viewer. No API keys, Node install or build step are needed. Open documents/World-P-Wiki/README.md for the setting and documents/House-of-Zuran/index.html for the character wiki. Original wiki zip files are under documents/archives. Artwork contains map iterations and worldbuilding studies. Treat art as illustration; the painted maps are separate from the screenshot-derived globe.

## Globe development

Read Globe/README.md first. The ten original screenshot inputs are in Globe/sources. The viewer reads atlas.png, sources.png, fit.json and traces.geojson. calibration.json stores approximate landmark positions. rebuild.py regenerates those products using a fitted spherical camera for each screenshot. Create a Python virtual environment and install the dependencies listed in Globe/README.md only if rebuilding. Keep user-exported edits outside the generated filenames until ready to replace a layer.

The coordinate system uses longitude/latitude degrees and a unit sphere with Y up. Coverage is roughly 86 percent; charcoal is missing coverage. The median fitted landmark residual was about 13 source pixels and the worst about 71. Edges are color-derived candidates. Screenshots do not establish elevations or verify a 15,000-year date.

## First local check

Load the globe, rotate and zoom, inspect a source point, switch coverage and line layers, draw a short line, export GeoJSON and import it again. The earlier cloud run checked the archive, syntax and static assets. Browser interactions still need this local check. Keep edits under version control and use separate commits for geography, source evidence, and fictional additions.
