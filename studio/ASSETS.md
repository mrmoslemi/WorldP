## The First Age

The [current illustration notes and prompts](../folio/art/ARTWORK.md) cover the opening panoramas, realm scenes, 99 additional character portraits and 32 additional animal studies. The project keeps the original 23 portraits and 13 bestiary studies alongside them. The 3D miniatures are procedural models. The older portrait sheets below document previous editions.

## The World from Vara

The [Aren chart](../chart.html) uses the same local terrain, vegetation, ice and place data as the globe. The relief wash, palace symbols, engraved landscapes, ships, compasses and border ornaments are drawn in the browser. The chart uses the bundled EB Garamond typefaces.

## Ice and vegetation

The offline [biome layer](paleo-data.js) adapts Robert Beyer’s [*Late Quaternary climate, bioclimate and vegetation*, version 4](https://doi.org/10.6084/m9.figshare.12293345.v4), distributed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Robert Beyer, Mario Krapp and Andrea Manica describe the reconstruction and its limits in [*Scientific Data*](https://www.nature.com/articles/s41597-020-0552-1).

The Whispering Flames extracts the half-degree BIOME4 grid for 15,000 years ago, extends nearby vegetation onto narrow exposed shelves and computes distances to the major northern ice sheets. The atlas groups the vegetation classes into miniature landscapes and adds relief. Its continuous Arctic ice sheet across Beringia and the northern seas, the retreat in Itza, the island-free Northern Lake along the ice front above Turan and Gora, the southern polar bridge, frozen southern islands, ice along Tala, low sea level, open Turan pastures and forest refuge around Ibara are choices for the novel.

To rebuild the data, install h5py, NumPy and SciPy in a Python environment and run `python3 studio/pack-paleo.py /path/to/LateQuaternary_MonthlyNPP.nc` from the repository root with [the v4 input file](https://ndownloader.figshare.com/files/28567032). The script checks the file digest. The viewer reads only the packed result and works offline.

## Archived portrait sheet · Silva, Sunda and Karsen

[The portrait sheet](frontiers.png) shows King Kelu, Nami of Soro and King Orek from left to right. In that edition Nami kept the port of Luma and Queen Iri represented Sahul. The portrait sheet was generated with the built-in ImageGen tool. The following prompt produced the final sheet.

> Create a single precisely tiled horizontal 3:1 aspect ratio fantasy oil-painted sprite atlas of THREE different adult sovereign head and shoulder portraits for a prehistoric epic novel. One row of THREE EQUAL square painted portraits side-by-side left to right with each image running full bleed right up to its neighbor. If aspect ratio is limited place each portrait tightly and exactly centered in its own vertical third. No writing or symbols, no frames borders separators or gaps. In each, face is large centered at mid height for a circular crop, all head ornaments fully in view, eyes close to halfway down. Painterly brushstrokes like lush classical fantasy illustration, beautiful human drama, warm golden rim lighting, atmospheric shadow, individual brush detail, glints on beads, varied anatomy and distinct expressions. Dignified faces of equal stature from three entirely original fantasy lineages, all wearing clothing.
>
> LEFT third: Sovereign of the rain forest. A handsome mature man with deep dark brown skin, wide rounded amber eyes, fine white-gold dotted arcs at temples, tightly coiled black hair, neat short black beard, elaborate copper spirals over each ear on an arched copper crown. Rich garnet red and copper robe. Sun-dappled tropical emerald rainforest behind him. Face turned slightly to right.
>
> CENTER third: Island sovereign. Regal adult woman, shining bronze skin, wide high cheekbones, copper eyes, long dark rope-like hair with many tiny gold threads. Her vivid peacock blue woven cloak is edged in amber. A fanciful diadem of three upswept golden sail shapes and dangling blue glass earrings. Looking to the left with a calm knowing smile. Turquoise tropical sea and golden evening horizon.
>
> RIGHT third: Northern river lord, frost-tanned warm olive skin, mature man with a very broad angular jaw and bushy white eyebrows, tousled ivory swept back hair, short rectangular white beard with dark tips, luminous pale grey eyes. Tall upright icy blue translucent quartz spikes on a silver band crown, folded white and slate-blue fur collar, rich dark blue embroidered robe beneath. Looks nearly straight to camera, proud. Blue-green ribbons of aurora in polar twilight behind.


## The first nine dynasties

[The court portrait sheet](dynasties.png) is an original fantasy illustration made with the built-in ImageGen tool. The models, fabrics, head ornaments and terrain are constructed separately in 3D. The portraits illustrate fictional characters. The final prompt follows.

> Create a single precisely tiled SQUARE 3 x 3 portrait sprite atlas for a fantasy novel's interactive 3D world builder. Nine equal full-bleed square oil-painted portraits, each cell exactly one third of the width and one third of the height. No gutters, margins, frames or separators, no text, no writing. Each head centered horizontally AND vertically in its own tile, same scale, visible neck, head and shoulders, top of hair inside tile, face large enough for a circular crop. Lavishly illustrated original adult fantasy human sovereigns in an Ice Age epic. Realistic painterly brushwork, precise facial features, strong side light, vivid eyes, luminous rim light, atmospheric vignette and hint of landscape behind each person. Nine very different, dignified faces of equal stature and intelligence, fantastical human anatomies, artistic exaggeration through silhouette, bone structure, jewels and hair. Vary pose, gender, age. No caricature, no monsters, no modern clothing.
>
> Top left: dark brown skinned queen with long elegant neck and towering fan of fine gold sun rays over short curls, amber and gold collars, savannah at dawn. Top middle: compact cave king with smoky copper-brown skin, striking silver curls and luminous turquoise freckles, layered collar of white crystals and deep teal, turquoise cave. Top right: mature ruler with exceptionally broad face, black square braided beard, gold stepped circlet with large lapis blue jewel, Persian-style royal blue mantle, mountains.
>
> Middle left: powerful, very stocky elder woman with a strong arched brow, prominent nose, thick wild copper hair, snow-white fur mantle with silver discs, glacial mist. Middle center: towering giant man with wide brow, grey braided hair, two enormous curved ivory tusks framing shoulders, deep plum and mammoth fur cloak, pale steppe. Middle right: angular woman with high cheekbones and amber eyes, a dramatic black hair crest swept up with red lacquer hairpins, high crimson silk collar, green mountains.
>
> Bottom left: very short compact adult island woman with huge radiant hazel eyes, wide smile, dark wavy windblown bob, asymmetric crown of cream sea shells, sea-green and coral cape, turquoise shore. Bottom center: sturdy man with long white hair, brilliant blue eyes and a dark branching antler-shaped diadem, midnight-blue high collar patterned with frost, aurora at dusk. Bottom right: graceful, long-limbed bronze skinned woman with luminous green irises, dark braids wrapped in a spectacular emerald leaf crown, ornate gold and green rain cape, misty jungle.

## Archived artwork and credits

Illustrated build tools in [tools.png](tools.png) were generated using built-in ImageGen with transparency and this prompt.

> Create a single professional game UI ASSET, a horizontal 2:1 TRANSPARENT PNG sprite atlas for a lavish ancient Persian fantasy world building game. STRICT 4 columns by 2 rows, exactly EIGHT clean separate illustrated inventory icons, each centered in its own equally sized square cell. No background, no frames, no tiles, no text, no writing, no gridlines. Each icon should fill about 78 percent width and height of its cell, generous padding, all similar scale and clearly readable at 56 pixels. Style: very high quality hand-painted realistic oil and gouache fantasy strategy game assets, gorgeous luminous warm golden edge lighting, rich atmospheric colours, fine crisp silhouettes, strong contrasted colours, slightly isometric miniatures that pop on a dark background. Top row from left to right: 1) a dramatic cluster of snowy jagged grey mountains with lush green foothills; 2) a magnificent cream stone Persian citadel of many spires with blue turquoise domes and gold tips, red pennants; 3) a cream little rural house with a steep red tile roof and a chimney; 4) bust of a noble adult Persian queen in profile with long dark brown hair, a delicate ornate golden circlet, a rich blue embroidered mantle. Bottom row from left to right: 5) handsome woodland stag head in profile with magnificent branching antlers; 6) a lush broadleaf green oak tree with little rocks at the base; 7) a winding light ochre road through a green meadow with a small wooden signpost; 8) an ancient open book with a white quill and inkwell. NO captions. Maintain strict 4x2 grid spacing on clear alpha, absolutely nothing touching.

The new 3D assets are constructed locally in JavaScript. Three.js 0.180.0, Lucide icons, Inter, and EB Garamond are included for offline use. See vendor for licenses.
