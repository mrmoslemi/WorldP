# The Whispering Flames soundtrack

Open the [album player](index.html) or the music note in the website header. The site starts with **Overture**. Use **Follow the page and realm** to change the music as you travel. If a browser pauses autoplay, press Play.

**[Listen to Ember](auditions/Ember/Listen.html)** to compare the latest opening with the previous piano and drums arrangement. The [MuseScore file](auditions/Ember/Ember.mscz) and [full mix](auditions/Ember/Ember.wav) are together. Ember is a separate audition. The website still uses the released Overture.

## Music folders

| Folder | Contents |
| --- | --- |
| [album](album) | MP3s and seven playlists. Open [Master](album/Master.m3u8) to hear all 19 cues. Keep playlists with their MP3s. |
| [masters](masters) | MIDI parts and the episode timing sheet. The renderer also saves local WAV mixes here. |
| `releases/` | Local soundtrack and episode opening ZIPs. Packaging creates this folder when needed. |
| [production](production) | Album rendering, instrument selection, packaging and the source template for the player. |
| [auditions](auditions) | Opening theme drafts, session files, downloadable mixes and editable scores. The `stems` subfolders hold local render files and session notes. |
| [archive](archive) | Earlier album versions, including [original Grief](archive/original/Grief.mp3), [previous arrangements](archive/previous) and retired scripts. |
| [studies](studies/TitleStudy.html) | Title music listening notes, pitches and timing tables. |
| [shirdal](shirdal/index.html) | Creature calls, field recordings, credits and sound design. |

## Opening theme versions

- [Ember](auditions/Ember/Listen.html) · [Piano and drums](auditions/Piano/Drums/Listen.html) · [Piano](auditions/Piano/Listen.html)
- [Depth comparisons](auditions/Depth/Listen.html) · [Guitar](auditions/Listen.html) · [Violin](auditions/Violin-Refrain.html)
- [First Fire](auditions/First-Fire.html) · [Early sketches](auditions/Earlier.html)

## Local recordings

The three original reference MP3s live in `auditions/Depth/recordings/` on this Mac. The comparison player looks for `Game-of-Thrones.mp3`, `The-Last-of-Us.mp3` and `Goodbye.mp3`. Git excludes those originals and the downloaded instrument libraries in `samples/`.

The album WAVs, ZIPs, archived audio renders and intermediate WAV and NumPy files in `stems/` stay local. Keep these files when moving a session between computers. Older WAVs with no player links are archived as lossless FLAC audio. To restore such a WAV with its original metadata, run `flac -d --keep-foreign-metadata "Overture.flac"` in the relevant version folder.

To rebuild the earlier Fire arrangement’s instrument parts, run `python3 prepare.py` and then `python3 render.py` in `auditions/Fire/`. The Shirdal mixer reads its source recordings directly from the Ogg files.

## Rebuild the score

Run `python3 album.py Overture` from this folder to rebuild the opening, or `python3 album.py` to rebuild the complete album. These commands replace the selected mixes and regenerate the catalog, playlists, player and soundtrack ZIP. To package existing audio alone, run `python3 production/package.py`. The independent Episode cut stays separate.

The renderer needs Python 3, NumPy, SciPy, mido, FFmpeg and curl. [Main theme](production/main_theme.py) and [title drums](production/title_drums.py) use [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE). The album also uses [FluidR3 GM by Frank Wen](https://github.com/gleitz/midi-js-soundfonts), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The renderer trims and layers the samples and adds synthesized bass, percussion, swells and reverb. MIDI exports contain the parts.

To remix Ember with the saved parts, run `python3 mix.py` from `auditions/Ember/` with the local sample banks in place. The command replaces that audition’s audio and waveform. To regenerate the parts first, run `sh strings.sh` and `sh assemble.sh` there with MuseScore 4 and Muse Strings installed. Both scripts use the active Python environment or the interpreter specified in `PYTHON`.
