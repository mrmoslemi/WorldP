# Local Codex handoff

For a fresh checkout, clone https://github.com/mrmoslemi/WorldP.git and open the cloned directory in the Codex app. For an existing checkout, check git status first and run git pull --ff-only from the repository root.

From the root run:

    python3 serve.py

Open http://127.0.0.1:8000/ for the home page and offline atlas. No API keys, Node install or build step are needed. Open documents/The-Whispering-Flames-Wiki/README.md for the setting and documents/The-Whispering-Flames-Wiki/Origins/ for the eleven courts. Original wiki zip files are under documents/archives. Artwork contains map iterations and worldbuilding studies. Treat art as illustration; the painted maps are separate from the screenshot-derived globe.

## First Age interface

The root shell in index.html uses folio/app.js to route the wiki, galleries and embedded maps. The 3D and flat maps report local route changes to the shell. Keep old world IDs and portrait filenames stable for saved maps and bookmarks. Public routes use the new realm names. The chapter tables in documents/The-Whispering-Flames-Wiki/Origins/ feed folio/catalog.js. Update the short gallery titles there when adding a role. Store the illustrations in folio/art or documents/The-Whispering-Flames-Wiki/Bestiary/images. Edit studio/fauna.js to change animal ranges and field notes and studio/field-models.js for the additional miniatures.

## 3D world atlas

Open http://127.0.0.1:8000/#atlas for the read-only miniature globe and /#library for the book notes. Use the root viewer for exploration. The separate historical /Globe/ source project and its saved data remain available for reference.

Revise the eleven lineages and borders in studio/realms.js and the palaces and sites in studio/atlas-data.js. The shared ridge and river paths in studio/realms.js feed both ownership and terrain in studio/cartography.js. Provincial bounds in studio/atlas-data.js frame part of a realm. Geographic lettering lives in studio/lettering.js. Keep the portrait sheet order stable. Global x and z are longitude and latitude in degrees. studio/atlas-worker.js reads source relief, studio/display-field.js applies saved terrain marks for both the globe and the Aren chart and studio/relief.js projects the land inside each border into a full regional map. Keep new story proposals distinct from original author records. Use a disposable --save-dir for any server tests that write data.

The book atlas uses a [packed reconstruction](studio/ASSETS.md) for ice and vegetation. Edit the fictional ice and shore profiles in studio/glaciation.js and biome choices in studio/paleo.js. The unclaimed ice stays visible beside the territory in studio/relief.js. Run the tests after changing the coastline to check the American isthmus, the southern ice bridge, the desert frontier and the placement of the courts.

The 2D chart at /chart.html uses studio/projection.js for both directions of the transformation. The viewer in studio/chart-page.js exports the full painting. Terrain colors and linework live in studio/chart-terrain.js and studio/chart-ink.js. The rectangular chart uses the projected seat coordinates for palace symbols and captions. The realm names, lake inscriptions and ships in studio/manuscript.js have hand-set coordinates. Check them in both the Aren and north-up orientations if the projection changes.

## Globe development

Read Globe/README.md first. The ten original screenshot inputs are in Globe/sources. The viewer reads atlas.png, sources.png, fit.json and traces.geojson. calibration.json stores approximate landmark positions. rebuild.py regenerates those products using a fitted spherical camera for each screenshot. Create a Python virtual environment and install the dependencies listed in Globe/README.md only if rebuilding. Keep user-exported edits outside the generated filenames until ready to replace a layer.

The coordinate system uses longitude/latitude degrees and a unit sphere with Y up. Coverage is roughly 86 percent; charcoal is missing coverage. The median fitted landmark residual was about 13 source pixels and the worst about 71. Edges are color-derived candidates. Screenshots do not establish elevations or verify a 15,000-year date.

## Local check

The globe survey in studio/globe-terrain.js plans travel between named sites through studio/roads.js. Pass its route list to relief() so both maps use the same distances, times and royal stages. The road surface, bridge models and camera angles live in studio/road-art.js. Check the compact labels, **Roads** panel and site links from studio/road-guide.js at /#atlas/edo/site/seven-roots. Follow the road to Iru, inspect the rope bridge, then use Back to return to the route. Recheck the sample road times in Peoples-and-voyages.md after changing terrain or daily pace.

The globe uses studio/globe-view.js for zoom thresholds and orientation. The terrain levels in studio/globe-terrain.js share one vertex grid and draw visible tiles. The View and Layers panels and flight destinations live in studio/navigation.js. The proposed passages in studio/sailing.js share ports with the regional maps. Check that openPassages keeps each lane over water with five degrees of clearance from ice after terrain edits. Open /#atlas/globe/tala-aksara to check the selected crossing, time and port markers. The speed groups in studio/sailing.js supply the labels in studio/voyage-labels.js. Keep the table in Peoples-and-voyages.md in sync with the voyages export when editing routes or speeds. The drifting cloud banks live in studio/clouds.js. Check Hide all and Defaults from Layers, then zoom between World and Routes with continuous trackpad input. Check /#atlas/globe/seat/aaren and /#atlas/globe/gibraltar. Test the compass, auto-rotation, right-drag, two-finger gestures and site selection after zooming from World through Routes.

Open the globe, select a palace, zoom in on a city and zoom all the way out. Check that the full territory fits on screen. Check direct links such as /#tera and all eleven court shortcuts. See README.md for further controls and automated checks.
