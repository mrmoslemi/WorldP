# The Whispering Flames screenshot globe

From the repository root, run:

    python3 serve.py

Open http://127.0.0.1:8000. The viewer needs a modern browser and the included files. No API keys, internet tiles or JavaScript packages. Drag to rotate and scroll to zoom. Inspect a position for longitude, latitude, bed elevation, ice-surface elevation where available, and its winning source frame.

## Edit and save
Choose a line layer to see the extracted edges. Move vertex edits the nearest displayed vertex within 15 canvas pixels. Draw line adds vertices by clicking. Finish line commits the stroke. Undo reverses the last operation. Click Save before closing. Export creates a portable GeoJSON copy. Imported files replace the displayed line collection. The default map shows classified land, ice and sea with inked boundaries and shaded relief. Screenshot pixels are used only during rebuilding.

Coordinates are [longitude, latitude] in degrees. Export includes properties.unitXYZ corresponding to each vertex: X = cos(lat) cos(lon), Y = sin(lat), Z = cos(lat) sin(lon), with radians in these formulas. These coordinates lie on a unit sphere. They encode neither true elevation nor surface relief. The atlas spans -180 to +180 longitude left-to-right and +90 to -90 latitude top-to-bottom, pixel centered.

## Rebuild or refine
The ten original screenshots are in sources/. Four additional frames from [the reference video](https://www.youtube.com/watch?v=5dt1se6AG_I) are in video-references/. The filename suffix gives elapsed seconds. The 2:59 frame shows ice south of Patagonia, 4:38 shows Africa, and 5:06 and 5:11 show South America. The [timestamped transcript](../documents/references/5dt1se6AG_I-transcript.txt) is the text displayed by YouTube. The dates and coastlines represent the video's reconstruction.

calibration.json records each camera's geographic anchors and source pixel coordinates. New frames include landmarks matched against the original views, a fitted globe limb and the usable rows outside the player controls. The 5:06 frame also supplies regional coast anchors beyond the original Patagonia calibration. The build discounts oblique views in the southern Atlantic sector, where blue haze obscures land. Gaps use the labeled modern reference described below. To rebuild with the source frames:

    python3 -m venv .venv
    . .venv/bin/activate
    pip install numpy scipy pillow matplotlib contourpy 'shapely>=2.1'
    python rebuild.py

The build fits a spherical camera for each screenshot. Each usable view votes for land, sea, or ice by observed color, weighted toward face-on views. Light smoothing suppresses isolated speckles. Dark outlines follow the resulting class boundaries. The water and ice GeoJSON lines use the same classification. Camera registration, thin ice and shallow water remain approximate. Source inspection identifies the highest-ranked view.

The legacy relief.png used a fictional global model in metres relative to nominal sea level. Modern Earth relief provides the broad shape of mountain ranges as a reference for The Whispering Flames. Coast distance models low shelves and a lowland floor where the source views show exposed ground. Ice uses the higher of a modeled dome or the reference terrain with a nominal ice cover. Sea values describe the modeled seafloor. The surface map uses a smooth offshore-to-coastal blue gradient while inspection reads the underlying depth. Southern cells without screenshot coverage use the exposed land in the modern reference grid. Short unobserved intervals between the southern edge of the 2:59 ice sheet and Antarctic reference ice are interpolated with a two-dimensional closing filter with a 7.5° radius. Inspection identifies this fill. Positive terrain south of 60°S is illustrated as ice, and zero-clipped terrain is illustrated as sea. This approximates the coast and omits floating ice shelves. Source IDs remain zero for these cells. Northern gaps retain the charcoal class. The model cannot establish past ice thickness or individual summit heights.

earth-land-heights.png contains whole metres above sea level from [NOAA ETOPO5](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO5/TOPO/ETOPO5/ETOPO5.txt). The bundled 16-bit grid was made from ETOPO5.DOS (2160 × 4320 little-endian signed integers, north first, 0° east first) by bilinear sampling at atlas cell centers, wrapping longitude and clipping negative heights to zero. The viewer runs offline.

The 4096 × 2048 relief.png is a lossless data grid in the same pixel-centered projection as the atlas. Signed elevation in metres is red × 256 + green − 32768. Blue stores 0 for unobserved, 1 for land, 2 for sea, 3 for ice, or 4 for interpolated Antarctic ice. atlas.png records the original illustrative terrain colors. Rebuilding replaces generated files. Keep user exports separately.

The Europe and western Asia screenshot contributes a priority class mask in video-references/europe-west-asia-classes.png. Values 1, 2 and 3 trace land, water and ice. Zero leaves the existing map in place. Calibration ties register the supplied view with the original Africa and Arabia frame. The mask feeds both the abstract relief and editable boundaries.

## Terrain editing

Choose Elevate, Paint sea, or Paint ice, set a brush radius in degrees, and drag across the globe. Smooth land + ice rounds the coastline and its overlying ice in the same stroke. The smoothing neighborhood grows with the brush radius (up to 8°) and uses spherical distance and area weighting, including near the poles. Ice coverage follows the majority of nearby land area. Smooth ice changes only the sheet margin. Paint ice and Remove ice edit the sheet on top of land. Show ice sheets reveals or hides it on the globe. Restore original terrain recovers the generated surface. Undo edit reverses one stroke at a time. Inspect identifies painted terrain. Classification and elevation edits are independent. Candidate line layers show the original reconstruction.

Save (⌘/Ctrl S) writes the terrain, linework, unfinished line and map view to `~/Library/Application Support/WorldP/atlas.json`. Both browsers load this file through the local server. The preceding save is kept in `atlas.previous.json` in the same directory. Export GeoJSON saves line features and separate coastline and ice-sheet edits in a custom extension for The Whispering Flames. Earlier single-class exports can also be imported. Import the file to resume editing after a reload. Line-only GeoJSON imports preserve your current terrain edits.

## Vector surface

The default map draws the complete land footprint, including ice-covered land, over a sea background. A separate set of ice-sheet polygons is drawn over land. The Whispering Flames supplies the footprint of covered ground. ETOPO supplies the modern bed estimate. At close zoom the viewer fits shared shorelines from unit-spaced boundary samples, limits sample displacement to 0.48 atlas cell, and rounds the result with a quadratic spline. Tile borders and multi-material junctions stay pinned. Edited tiles use the same fitted boundaries. Saved edits keep their original cell coordinates. The largest sampled bidirectional boundary distance in the current base map is 0.657 atlas cell (about 0.058°). This measures the fit to the reconstruction. Source registration and interpretation introduce separate uncertainty.

Run `python build_vectors.py` from Globe to regenerate the vector surface, lossless editing classes, and compressed line layer from the existing grids. The full rebuild also runs this step. The viewer loads the numeric elevation layers for rendering and identifies screenshot sources on inspection. Terrain edits and GeoJSON retain the original 4096 × 2048 cell coordinates.


## Global elevations and forests

The editor uses two global NOAA ETOPO 2022 v1 grids, each at 60 arc-seconds in geographic WGS84. Heights are metres relative to the EGM2008 geoid. Ground elevations include negative seafloor and subglacial bed values. The separate surface product represents the top of modern Greenland and Antarctic ice sheets. [NOAA product description](https://www.ncei.noaa.gov/products/etopo-global-relief-model) · [Dataset DOI](https://doi.org/10.25921/fd45-gt74)

Download the [bedrock GeoTIFF](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_bed_elev_gtif/ETOPO_2022_v1_60s_N90W180_bed.tif) and [ice-surface GeoTIFF](https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/60s/60s_surface_elev_gtif/ETOPO_2022_v1_60s_N90W180_surface.tif). Download the Natural Earth v5.1.2 [glaciated areas](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_glaciated_areas.geojson) and [Antarctic ice shelves](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_antarctic_ice_shelves_polys.geojson) GeoJSON. Regenerate the offline browser grids with:

    python import_etopo.py bed.tif surface.tif ne_10m_glaciated_areas.geojson ne_10m_antarctic_ice_shelves_polys.geojson

The two input SHA-256 digests for this build are `a2cc72f8a4292dee928f439069457cdefc1fba319876807c626edce40258ba7a` (bed) and `9d27d4b8ea8e76977e2988bca667d7c8fa68b927355feffcddd6b4875a7fd08e` (surface).

The importer checks dimensions and georeferencing, resamples both inputs to 4096 × 2048 using an antialiased bilinear filter, and rounds to whole metres. Cells span about 9.8 km at the equator. Local peaks, trenches and coastlines can be finer than this grid. The editor colors land and seafloor by interpolated bed heights and colors visible ice by surface height. Unobserved regions display modern Earth. The Whispering Flames coastlines can place water above modern sea level or expose modern seafloor. The inspector retains the signed reference height in both cases.

The importer accepts a NOAA surface-to-bed difference as modern ice only inside a Natural Earth glacier or ice-shelf footprint with positive separation and a surface at or above sea level. Outside those outlines, small differences between NOAA products can occur over open water. The Whispering Flames ice beyond the reference uses the modeled surface, bounded below by sea level and the bed. The model incorporates the local height difference at the modern margin, fading it out over 100 km. Its origin is flagged in the offset grid and inspector. This difference is a vertical separation, including any water cavity beneath a floating shelf. Newly painted ice without a known surface is labeled accordingly.

Elevate adds a signed height change to the existing bed, with full strength in the central half of the brush and a feathered edge. Overlapping passes in one drag use the strongest coverage for each cell. A new stroke builds on the previous one. Restore height returns the cell to its The Whispering Flames default. Forests remain editable on a separate vector layer. Version 3 saves include numeric metre overrides, coast, ice, and forests. When reading older mountain-area overrides, an explicit mountain addition raises the bed to at least 1,000 m, and an explicit removal caps it at 999 m. Unedited cells use the NOAA reference. Existing coastline, ice and forest edits survive migration.

## Painted land at the 15 ka shoreline

The Whispering Flames uses −105 m in the modern datum as an approximate 15 ka sea-level reference. Tahiti coral data near 14.65 ka constrain local relative sea level to roughly −105 to −100 m; the editor uses a single design value across the globe. [Deschamps et al., supplementary information](https://www.college-de-france.fr/media/edouard-bard/UPL6359298830769561572_Deschamps12Nature_SI.pdf)

Global sea level shifts the waterline in metres from the 15 ka reconstruction. Map colors and the inspector use the current waterline as zero. The initial reconstruction fits bed heights to the authored shorelines. Opposing coastal samples sit at +1 and −1 m. Inland and offshore slopes use distance to shore in kilometres, with latitude-dependent spacing and wrapped longitude. Where the modern bed is on the wrong side of the waterline, the fit supplies low terrain or submerged banks. The modeled Azer neck crosses the Mozambique Channel near 16° S. Elevate applies the same signed change at any waterline. Any edited height above zero exposes land; zero and negative values form water. Each grid quad has two planar triangles. The viewer intersects those triangles with the current waterline to draw the vector coast, and uses the same planes for inspection and shading. Brush edits update adjacent tiles even when the edited center stays on the same side of the waterline. Sea lowers the bed, and Restore height recovers the underlying reconstruction or imported legacy coast. Version 4 stores numeric edits as the authority for edited shorelines. Earlier saves migrate using the heights displayed under their original coastline rules. The raw ETOPO bed is retained in the modern datum for comparison, and ice surfaces have a minimum modeled separation of one metre where the reference top would meet or fall below the adjusted bed. Saves and GeoJSON exports retain the waterline and absolute bed heights in the modern datum.

Under Land cover, paint jungle, desert, grassland, forest, or ice on exposed ground. Elevation shading blends the ground height colors with the painted cover. Ice uses its surface height. Clear cover removes vegetation and desert, and Remove ice clears the ice overlay. Version 5 saves and GeoJSON exports include the painted land types.

Under Shape terrain, Create mountains raises a varied range on exposed land. Grow foothills spreads relief from nearby ground at least 350 m above the current sea level. Soften peaks reduces local relief toward the lowest nearby land. Raise seabed brings the center of the brush up to 40 m above the current sea level and blends its outer edge into the surrounding seafloor. Each drag is one undoable height edit.
