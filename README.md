# The Whispering Flames

Double-click **Start The Whispering Flames.command** on macOS, or run `python3 serve.py` from this folder and open [The Whispering Flames](http://127.0.0.1:8000/). Keep the local server running. The artwork, maps, fonts and wiki are local. The [3D atlas](http://127.0.0.1:8000/#atlas) needs WebGL 2.

## Find project files

| What you need | Where to start |
| --- | --- |
| Soundtrack | Open the [player](music/index.html), the [master playlist](music/album/Master.m3u8) or the [music guide](music/README.md). |
| Opening theme in progress | Listen to [Ember](music/auditions/Ember/Listen.html) or open its [MuseScore project](music/auditions/Ember/Ember.mscz). |
| Maps and art | Browse [map exports](artwork/maps), [realm illustrations](artwork/realms), [terrain studies](artwork/terrain) and [worldbuilding art](artwork/worldbuilding). |
| Story and research | Start with [First Courts](documents/First%20Courts.html), the [wiki](documents/The-Whispering-Flames-Wiki/README.md) or [House of Zuran](documents/House-of-Zuran/index.html). The [archives](documents/archives) include the original ZIPs and an [earlier House of Zuran draft](documents/archives/House-of-Zuran/index.html). |
| Vara and signal towers | Find the [current workshop files](instrument/build), [Vara I](instrument/archives/vara-01) and [signal tower models](relay). |
| Website and atlas | [Folio](folio) runs the site, [studio](studio) contains the atlas and [Globe](Globe) keeps the original reconstruction. |

## Local files and backups

The local server saves edits in `~/Library/Application Support/WorldP` by default. The [December 18 snapshot](Globe/snapshots/2026-12-18) contains compressed copies of the atlas, its preceding revision and the world save. To inspect them separately, decompress the files into an empty folder and run `python3 serve.py --port 8020 --save-dir "/path/to/that/folder"`.

Git includes the website, playable music, editable scores, artwork and atlas data. The four large Vara PNG exports stay on the original Mac in `artwork/maps/vara/`. Use **Save PNG** in the [flat map](http://127.0.0.1:8000/#chart) to export the current chart.

To move the entire studio to another Mac, copy the project folder including ignored files. A clone alone omits local exports, instrument libraries, private recordings and intermediate audio. The [music guide](music/README.md) lists the recording folders.

## The First Age

Visit [the eleven realms](http://127.0.0.1:8000/#realms) or [the wiki](http://127.0.0.1:8000/#library). The [character gallery](http://127.0.0.1:8000/#characters) follows 122 figures through 124 roles, including two shared between Aaren and Turan. Source names such as Zeus and Yima work in search. Press **/**, **⌘ K** or **Ctrl K** for search. Bookmark a character, animal or realm on this device. These bookmarks live in browser storage, separately from the map saves.

The [bestiary](http://127.0.0.1:8000/#animals) includes 45 illustrated animals. Choose a realm, then a district if one is available. The [Anatolian survey](http://127.0.0.1:8000/#animals/aaren/anatolia) covers four animals. Each entry leads to a model in the atlas. **Wildlife** on any regional map lists the local species. Their ranges and field observations are fictional.

The main routes share one navigation bar and use the browser’s Back and Forward buttons. Older map links and wiki bookmarks remain valid. The app builds the cast from the [first courts](documents/The-Whispering-Flames-Wiki/Origins/README.md) and reads the [field notes](studio/fauna.js) for the wildlife gallery and terrain. See [art credits and prompts](folio/art/ARTWORK.md).

## The World from Vara

Choose **Flat map** on the globe to open the [Aren scholar’s chart](http://127.0.0.1:8000/#chart). Sunset is above the court, sunrise below, north on the right and south on the left. The two short edges meet in the Pacific at 153° W. The long edges fall within the ice at 83° N and 86° S. The survey narrows the ice margins, leaving Vara a little to the right of center. Distances are approximate, especially near the poles.

Choose **North up** or press **R** to turn the sheet 90° to [conventional orientation](http://127.0.0.1:8000/#chart/north-up). Use **Sunset up** or **R** to return. The palaces, ships and lettering are drawn for each orientation.

Select a point to look closer, drag to move and scroll or pinch to zoom. **Read map** opens a closer view of Vara. **Full map** or **Esc** returns to the complete sheet. **Save PNG** exports the entire chart in the current orientation. The short and long edges are 5,000 and 5,850 pixels on desktop, or 3,400 and 3,978 pixels in windows narrower than 850 pixels.

## From globe to realm

The globe opens at 80,000 AF with eleven great palaces. Each flies its house standard and shows its ruler. Drag to spin the globe. Select a palace, a people's name, a territory or a portrait to visit the realm. On small screens, open **Realms** for the list.

Scroll or pinch to zoom between 0.6× and 11×. The scale under the globe shows the current detail level. At **World**, labels show just the nearest realm names. **Realms** adds the rulers. **Cities** names the royal seats and brings in settlements and finer relief. **Landmarks** adds watchtowers, groves, ruins and ships. **Routes** reveals the roads. Select a city or landmark to visit that place in its realm.

Open **View** to fly to any royal seat or landscape, including [Vara from above](http://127.0.0.1:8000/#atlas/globe/seat/aaren). Choose day, dusk or night. Drag with Shift held down or use the right mouse button to change the tilt and bearing. On touchscreens, twist with two fingers or use the sliders. **Tilt** cycles through three angles. A low angle brings the camera closer. Zooming out returns it to an overhead view.

Choose **Layers** beside **View** on the globe. Each switch controls one feature. The panel groups labels and borders, palaces and local sites, mountains and forests, rivers and clouds, and the two route networks. **Hide all** gives you a clean map. **Defaults** restores the starting layers. The controls affect the globe for this visit and leave the underlying terrain intact.

Turn on **Sailing routes** in **Layers** to see 50 proposed passages between 43 anchorages across all eleven realms. Each leg follows the shortest arc between its endpoints. Coastal courses turn to clear islands and headlands. The atlas leaves at least five degrees between the routes and the mapped ice. **Land routes** controls the roads and Royal Road separately.

Under **View → Fly to a place**, choose [Tala – Aksara](http://127.0.0.1:8000/#atlas/globe/tala-aksara), [Kemet – Intara](http://127.0.0.1:8000/#atlas/globe/kemet-intara) or [Alba – Itza](http://127.0.0.1:8000/#atlas/globe/alba-itza) to turn on sailing and highlight the crossing in gold. Each pair also has a shortcut on both regional maps. The [Atlantic](http://127.0.0.1:8000/#atlas/globe/atlantic) and [Pacific](http://127.0.0.1:8000/#atlas/globe/pacific) views show all the passages together.

Each sailing label gives the estimated time in days and hours. Select it to see the distance in nautical miles and the assumed speed in knots. Shorter voyages appear as you zoom in. **Layers → Sailing times** lists every available voyage and opens the selected route. [Peoples and voyages](http://127.0.0.1:8000/#doc/Peoples-and-voyages) explains the proposed ships and compares all 50 journeys.

Choose **Layers → Road times** on the globe or **Roads** in a realm to compare journeys on foot and by fast horse. Select a road, a time label, or a destination under **Roads from here** at a site. Each route shows its length and arrival day. The current terrain gives 86 routes and 47 river bridges. Select a bridge on the regional map or in the route card to inspect the crossing, then choose **Full road** to see both towns again. Try the [rope bridge in Edo](http://127.0.0.1:8000/#atlas/edo/roads/iru-seven-roots/bridge/1) or [a Royal Road stage in Aaren](http://127.0.0.1:8000/#atlas/aaren/roads/lion-gate-suran).

A realm opens with its entire territory in view. Eleven great palaces, forty cities and thirty-eight landmarks make up the eighty-nine places in the atlas. Follow the roads and look for wild animals, including the mammoths of Turan. Select a place on the map or in **Places** for a close view. Scroll or pinch to zoom. Drag to pan and Shift-drag to orbit. Zoom all the way out or choose **Entire realm** to frame the territory again.

The [Talai realm](http://127.0.0.1:8000/#atlas/tala) stretches from the [Sunda Shelf](http://127.0.0.1:8000/#atlas/tala/sunda) to the Ice Coast. Queen Papa rules from Pearl Stair. Luma remains a port with three sail roofs. In the interior, three rivers feed the [Salt Mirror](http://127.0.0.1:8000/#atlas/tala/salt-mirror).

Visit the [four inland lakes](http://127.0.0.1:8000/#atlas/globe/lakes) or the [Gibraltar land bridge](http://127.0.0.1:8000/#atlas/globe/gibraltar) between the Kemi and Albi. In **Places**, Kemet looks over Lake Rava and Gibraltar. Alba looks over Lake Piska and the Black Lake. Turan looks over the Caspian. Both Turan and Gora show the [Northern Lake](http://127.0.0.1:8000/#atlas/globe/northern-lake) between the Great Ice and the Mammoth Steppe.

Use the globe links to see [the unbroken northern ice sheet](http://127.0.0.1:8000/#atlas/globe/north), [the Americas and the polar bridge](http://127.0.0.1:8000/#atlas/globe/americas), [the two frozen islands and Tala](http://127.0.0.1:8000/#atlas/globe/south) or [the three realms of Trinara](http://127.0.0.1:8000/#atlas/globe/trinara). All ice sheets lie outside the realms. Intara has closer views of the [High Lanterns](http://127.0.0.1:8000/#atlas/intara/lanterns) and [Southern Ice](http://127.0.0.1:8000/#atlas/intara/southern-ice). See the [Ice Coast](http://127.0.0.1:8000/#atlas/tala/ice-coast) below the Talai court and the Aksari [Outer Isles](http://127.0.0.1:8000/#atlas/aksara/isles) east of Lucera.

The **Places** panel in Aaren opens closer views of [Anatolia and Thrace](http://127.0.0.1:8000/#atlas/aaren/anatolia) and [the Indus](http://127.0.0.1:8000/#atlas/aaren/indus). Follow the gold Royal Road from Sarda to Zuran’s court at Vara. In Suyin, choose [Varsha · India](http://127.0.0.1:8000/#atlas/suyin/varsha) to visit Avani, Lotus Stair and Velin. Select a place to visit it. Press **Esc** to return to the province, or **R** to see the entire realm.

- On the globe, the arrow keys turn the world. Press **Q** or **E** to adjust the bearing, **T** to tilt and **0** for north up. **Space** starts or pauses rotation. **V** opens the view options and **L** toggles the labels.
- **1–9** retain their original courts. **S** opens Edo, **U** opens the Sunda province of Tala and **K** opens Gora. The gold arrows on a regional map lead to neighboring realms. Inside a realm, **←** and **→** visit the previous and next realms. The realm name opens a list of all eleven.
- **R** resets the current view. **G** returns to the globe facing the realm you just visited. **Esc** closes the current detail or returns to the globe.
- **Court** opens the ruling house's story. **Compare peoples** shows the eleven adult figures at a common scale. Drag to rotate them and select a portrait to visit its homeland.
- Each realm has a direct link, including [Aaren](http://127.0.0.1:8000/#atlas/aaren) and [Tala](http://127.0.0.1:8000/#atlas/tala).

## The book and its map

The [book notes](http://127.0.0.1:8000/#library) include the timeline, House of Zuran, bestiary and [the eleven dynasties](http://127.0.0.1:8000/#peoples). The fictional peoples draw on eleven hominin lineages. Their journeys, features and heights belong to the story. The shores and ice limits are approximate. Buildings, terrain and figures use exaggerated scales.

The globe uses a 2,048 × 1,024 terrain grid with a closing polar row. Each regional view projects that relief onto a 640 × 640 grid.

The atlas is read-only. We can revise the map together in chat. The realm names, borders and appearances live in [realms.js](studio/realms.js), the ice and coasts in [glaciation.js](studio/glaciation.js), the inland waters and Gibraltar in [lakes.js](studio/lakes.js), the vegetation in [paleo.js](studio/paleo.js), the mountains and rivers in [cartography.js](studio/cartography.js), the courts and sites in [atlas-data.js](studio/atlas-data.js) and the architecture in [palaces.js](studio/palaces.js) and [provinces.js](studio/provinces.js). The regional maps project the same terrain and borders that appear on the globe. The viewer reads existing terrain from the source atlas and miniature globe. It leaves the original files and earlier saved scenes in `~/Library/Application Support/WorldP/` intact.

See [the handoff](LOCAL-CODEX.md) for map sources and [studio assets](studio/ASSETS.md) for credits.

## Local checks

Run `node --test tests/*.test.mjs` for atlas geometry, geography, sites and compatibility with earlier saved data. Run `python3 -B -m unittest discover -s tests` for server tests in a temporary directory.

## The Sun Globe of Vara

[Observe](http://127.0.0.1:8000/#instrument), [Parts](http://127.0.0.1:8000/#instrument/parts/exploded), [Build](http://127.0.0.1:8000/#instrument/build) and [the Maker’s Book](http://127.0.0.1:8000/#instrument/book/5) share the Vara II assembly. The book can isolate a component or show it in the instrument.

Set noon at Vara once on day 1–365. The browser starts a demonstration at noon on day 108 on its first visit. The saved epoch continues between visits. A steady 24-hour rotation drives the globe. A 365-to-1 train drives the date ring and two cams calculated from [NOAA’s solar approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). One cam tilts the mirror, the other shifts the eye. Direct sunlight lands on the map with the east-west engraving reversed to match the reflection.

Pick a sky to simulate, centre the bubble and align the corrected compass. Use **Preview local noon** to bring the Sun to the meridian, then **Show light on map**. **Live** restores the saved time. The simulator uses station coordinates to create sunlight and measure error. Only ray direction, alignment and the running clock determine the spot.

The [workshop package](instrument/build/Vara-II.zip) contains the [22-page guide](instrument/build/output/pdf/Vara-II.pdf), print manifest, 28 STL solids, 13 DXF cuts, permanent map, dial skins and regeneration sources. See [the build notes](instrument/build/START-HERE.txt). The clock is a wound 24-hour movement with a donor-specific mount. Its torque must be tested on the finished mechanism.

Run `node tests/vara-survey.mjs` to sample 130,305 rays at 24°–40° N within 20 minutes of local solar noon. Ideal angular miss was 0.266° median and 1.397° worst in that sweep. This is a stationary experimental design. A single solar sight can be ambiguous. A real compass needs local correction. The optical brightness, clearances under load and field accuracy are unverified. Do not rely on it for navigation.

## The signal towers

Open [Relays](http://127.0.0.1:8000/#relay). In **Provincial**, each arm has a lookout, scribe, operator and forward checker. A vane provides one command bit alongside the three direction bits. **Checker’s view** shows the rear paddles from the previous post. The phase bar describes the selected outgoing sign, or the incoming sign when the post has no transmission of its own.

[Royal · Sun & Flame](http://127.0.0.1:8000/#relay/royal) takes urgent traffic throughout the day and night. Select **Sunlight** or **Firelight** to compare the same sign at noon and midnight. **Inside a lamp** shows two independently aimed oil lamps between the shutter banks. Try a failed lamp to see a dark pair rejected and the sign repeated after a simulated 30-second change. The crew must prepare the lamps before dusk and check both faces when changing sources.

The handwheel selects one of 41 positions on a pegged drum. While it turns, both faces go dark. The red pair indicates orders above or text below. Add the values of the upper lights in the other five pairs, with A at 0 and space at 26. Read the rear bank from right to left. Two scribes alternate. A letter takes 22 seconds from setup through verification. The shutters can begin the next letter after 12 seconds. No post forwards an unchecked entry.

The simulator compares active transmission time over a common route. The **Filed** hour determines the wait for an open shift and the expected arrival. With clear sight and no other traffic, WATER RISES takes 7 min 2 s over 100 km by Royal and 19 min 54 s by Provincial. Royal uses nine hops and Provincial uses seventeen. The [Village line](http://127.0.0.1:8000/#relay/village) opens for one hour at 08:00 and optionally again at 15:00.

**Aaren staffing** estimates posts and workers on the 2,788 km Royal Road and 6,181 km of other roads in the atlas. Village routes are hypothetical. The planning controls change the network estimate. The simulator always uses unobstructed clear-weather limits of 12, 6 and 2 km. The Royal night calculation uses [IALA R0202](https://www.iala.int/product/r0202/) with a proposed fivefold margin over dark detection and assumes 1,000 cd per open port. Shaped reflectors with oil flames have [historical precedents](https://uslhs.org/node/1598). Optical output, legibility, crew speed, ventilation, handover times and actual sightlines are unverified.

For an A–B–C exercise in Provincial choose **12 km · 3 stations** and **Try error**. The replay pauses where A catches B miscopying a sign. Press **Play**, use **Follow correction**, or jump between the four marked events. The destination keeps the wrong entry until the numbered correction and its seal arrive. **Clear** restores a normal transmission. The example uses explicit human timing allowances, a single copying error and clear lines of sight. Run `node --test tests/relay.test.mjs` to verify the station logs and signal timing.
