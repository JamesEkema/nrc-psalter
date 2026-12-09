# NRC Psalter demo

[Open the live NRC Psalter demo](https://jamesekema.github.io/nrc-psalter/)

An installable Angular 21 practice app with Psalters 1–413 from the 1912 print, including alternate tunes. Search by selection number, title, tune, or lyrics. Read the score or the lyrics, play the four-part harmony once per verse, or drag the playhead within the current verse. Change the tempo or choose any key from the transposition menu. Choose from organs, pianos, and strings, and adjust the amount of reverb while the music plays.

On a phone, the reader opens directly to the last selection. Swipe across the score or lyrics, or use the adjacent selection buttons. **Find** opens a number jump, text search, Psalm index, and favorites. Lyric results show a highlighted excerpt and its stanza number. Use the star beside the Psalter number to save a favorite in this browser. **Sound** contains the playback settings. The reverb slider blends in a generated church response. Turn Soprano, Alto, Tenor, or Bass on or off under **Voice parts** to change both the score and the music. The app remembers your choices.

Use **Expand score** beside the key to give the music the full width. The compact score header keeps the Psalter number, key, and exit control visible, with Find and playback at the bottom. Enable **Follow playback** in Sound on compact screens, or in the desktop playback controls. When you scroll or zoom during playback, **Back to playing** returns to the current system or stanza and resumes following.

## Development and release branches

`release` is the source branch for published builds. Commit directly to it through v1. To publish, build from `release` with `npm run build -- --base-href /nrc-psalter/` and publish the contents of `dist/browser` to `gh-pages`. GitHub Pages serves that build at the live demo URL above.

After v1, merge `release` into `main` to bring in all changes made before launch. Start feature branches from `main`, merge tested changes back into `main`, and merge `main` into `release` when ready to publish. `main` is the default branch on GitHub. Build `main` or a feature branch on demand using the commands below. These builds can run locally or in a Codex Cloud preview.

## Run in Codex Cloud or on your computer

```sh
npm ci
npm start
```

The development server defaults to http://127.0.0.1:60771. For offline testing, build the production app and serve the output over localhost or HTTPS.

```sh
npm run build
python3 -m http.server 3000 --bind 0.0.0.0 --directory dist/browser
```

Open **Settings & info** from the gear and wait for **Ready offline**. Close the tab, disconnect, and open the same address in a new tab in the same browser profile. Search for a selection you have never opened and play its harmony. The service worker prefetches the app and the whole demo catalog. The app loads individual scores as needed and uses Web Audio for playback and room reverb. Instrument and reverb settings stay with the browser profile. A production PWA preview needs a secure context and a host that serves the production files, including the Angular service worker.

Each file in `public/psalters/` contains one setting's lyrics and editable ABC notation. Alternate tunes have their own identifiers, such as `2b.json` for “Sardis.” The npm start and build scripts generate the search index from these files. If you edit searchable text while the development server is running, run `npm run catalog` again from the repository root to refresh the index.

To save an optional recorded piano, select it while connected and wait for **Piano ready offline**. Each pack is stored in the browser and used for every selection and key.

| Instrument | Recorded pack | Synthesized model |
| --- | ---: | ---: |
| Acoustic upright piano | 1.9 MB | |
| Steinway grand piano | 3.4 MB | 187 KB |
| Kawai grand piano | 1.47 MB | |
| Pipe organ (Full) | | 149 KB |
| Pipe organ (Quiet) | | 106 KB |

The models are included in **Ready offline**. On first use in a session, the browser generates an instrument’s notes in a background worker and keeps them in memory. The pipe organs loop the sustained tone and release it when the note ends. The Full preset uses a softened voicing with stronger fundamentals and gentler mixture pipes and upper overtones.

## Tempo checks for new imports

Check the default tempo every time a setting is added. Match the tune in the older Psalter catalog to its one-verse piano recording. Align the app score’s chord changes to the recording and use the median quarter-note BPM through the verse, allowing for pauses, held endings, and differences in recording key. Use quarter-note BPM even for compound meter and cut time. Spot-check ambiguous matches before updating the score file’s `bpm` value. Keep the reference recordings outside the app and repository. [Older recording files](https://github.com/jrvermeer/PsalterFiles/tree/master/1912/Audio) · [PRCA recording credits](https://www.prca.org/about-1927-psalter)

The catalog has measured defaults for 413 settings. Nos. 2b, 17, 23b, 33, 46, 91 (Abends), 116b, 135b, 140b, 156 (Bone Pastor), 199 (Missionary Chant), 201 (Mobile), 204b, 212b, 234 (Calm), 247 (Lafayette), 260b (Ely), 289b (Woodstock), 354b, 365b, 384 (Bingham), 389b, and 391b have provisional defaults while a matching reference is unavailable.

## Regression checks

- On No. 16, check the mid-verse fermata. On No. 54, check the final hold before the verse gap. Fermatas double the marked written duration for every enabled voice, including on repeat passes. Verify that transposition and zoom retain the symbols and that seeking and pause/resume use the longer timeline.
- On Nos. 142 and 346, check that voices sharing a triplet on the same staff display one marking. Switch to a single voice and verify that its triplet markings remain visible.
- On No. 226, check that both staves cancel the C minor key signature at the change to C major. Zoom and transpose up two semitones, then verify that D major continues on later systems and the score contains no `element type keySignature` text.
- For new scores, verify the default key against the older score images and preserve the printed beams, aligned opening syllables, and numbered stanzas. On No. 10, check that the repeat braces span the full repeat and the stanza numbers sit beside the centers of the opening braces. Check at phone and desktop widths.
- On a phone, start in the printed layout, then pinch out on the notation to enlarge it and pinch in to return to the overview. Open No. 29 and check that the overview shows four systems, with two lyric phrases to a system. At larger sizes, the score can wrap at barlines. Check that the note highlighting and verse position continue during zoom, that single-finger navigation works, and that the zoom level survives an offline reopen. On a keyboard, focus the notation and use **+**, **−**, or **0** to reset.
- On No. 100, switch **Sound → Tone** between **Original** and **Clear** mid-verse. Playback should continue from the same position. Compare with the same instrument and reverb and verify that both settings work offline.
- On a physical iPhone or iPad, turn Silent Mode on and tap **Play**. Check for audible music and the Psalter number, title, and artwork in Now Playing. Repeat in Safari and from an installed Home Screen app. On Android, repeat with Chrome and the installed app, checking the system media panel.
- On both platforms, lock the screen during a multi-verse selection and listen through a verse change. Pause and resume from the system panel and check that the same verse continues from its saved position. Return to the app, stop or choose another Psalter, and check that the old selection can no longer be resumed. Repeat offline with a synthesized instrument.

## Source and credits

- Adapted from [Jonathan Vermeer’s Psalter2025 source at 2a8fe6f](https://github.com/jrvermeer/Psalter2025/tree/2a8fe6fa8d68ed0a7ef933aab65d7d109f24ef44), with his written permission as recorded by James Ekema. This repository starts from an allowlisted source export.
- No. 1, “The Blessedness of the Godly,” uses John H. Gower’s “Meditation” in [the 1912 edition, page 7](https://archive.org/details/psalterwithrespo00unit/page/n12/mode/1up). No. 2, “The Righteous and Unrighteous,” uses Luther O. Emerson’s “Redeemer” in [the same edition, page 8](https://archive.org/details/psalterwithrespo00unit/page/n13/mode/1up).
- The original two scores were transcribed by hand. No. 2's second tune, “Sardis,” and Nos. 3–10 were converted from editable MusicXML and compared with the tunes, keys, and lyrics in the 1912 print. [Fort Macleod NRC MusicXML](https://nrcfortmacleod.ca/psalters/) · [1912 print, pages 8–14](https://archive.org/details/psalterwithrespo00unit/page/n13/mode/1up)
- Nos. 11–30 were converted from the same MusicXML collection. The catalog includes the alternate tunes “Rivaulx” and “Lauds” and the printed stanzas beyond those underlaid in the editable scores. [Fort Macleod NRC MusicXML](https://nrcfortmacleod.ca/psalters/) · [1912 print, pages 14–30](https://archive.org/details/psalterwithrespo00unit/page/n19/mode/1up)
- Nos. 31–50 were converted from the Fort Macleod MusicXML and checked against the 1912 print. They include the alternate tunes “Hermann” and “St. Drostane” and the sung refrains for Nos. 42 and 49. [1912 print, pages 31–48](https://archive.org/details/psalterwithrespo00unit/page/n36/mode/1up)
- Nos. 51–75 were converted from the Fort Macleod MusicXML and checked against the 1912 print. No. 64 prints the opening repeat and writes out the return after the second system. [1912 print, pages 49–67](https://archive.org/details/psalterwithrespo00unit/page/n54/mode/1up)
- Nos. 76–100 were converted from the Fort Macleod MusicXML and checked against the 1912 print. No. 91 includes the alternate tune “Pentecost.” Nos. 77 and 79 show the opening repeat, and No. 98 writes out both passes as printed. [1912 print, pages 67–87](https://archive.org/details/psalterwithrespo00unit/page/n72/mode/1up)
- Nos. 101–150 were converted from Fort Macleod MusicXML. They include the alternate tunes “Spohr,” “Ferrier,” and “Toplady,” and the printed choruses for Nos. 120 and 123. [1912 print, pages 87–128](https://archive.org/details/psalterwithrespo00unit/page/n92/mode/1up)
- Nos. 151–175 were converted from Fort Macleod MusicXML. No. 156 includes the alternate tune “Swanwick,” with its repeated closing lyric written out as printed. [1912 print, pages 128–148](https://archive.org/details/psalterwithrespo00unit/page/n133/mode/1up)
- Nos. 176–200 were converted from Fort Macleod MusicXML. No. 199 includes the alternate tune “Morning Hymn,” and No. 200 includes its printed chorus. [1912 print, pages 149–167](https://archive.org/details/psalterwithrespo00unit/page/n154/mode/1up)
- Nos. 201–250 were converted from Fort Macleod MusicXML. They include five alternate tunes, the chorus for No. 202, the printed repeat for No. 211, and No. 226’s change from C minor to C major. [1912 print, pages 168–216](https://archive.org/details/psalterwithrespo00unit/page/n173/mode/1up)
- Nos. 251–350 were converted from Fort Macleod MusicXML. They include Ely and Woodstock as alternate tunes, the choruses for Nos. 283 and 284, and the opening repeat and written-out return for No. 345. [1912 print, pages 217–300](https://archive.org/details/psalterwithrespo00unit/page/n222/mode/1up)
- Nos. 351–413 complete the numbered selections in the 1912 print. They include five alternate tunes, the refrain for No. 351, and the repeat spanning both printed systems in No. 389’s second tune. [1912 print, pages 300–353](https://archive.org/details/psalterwithrespo00unit/page/n305/mode/1up)
- Default keys follow the score images in Jonathan Vermeer’s older Psalter collection. Check those keys when importing more settings. Preserve MusicXML beam groups when writing ABC by joining the notes in each beam without spaces. [Older score images](https://github.com/jrvermeer/PsalterFiles/tree/master/1912/Score)
- Import MusicXML system breaks as `printSystemBreaks`, recording the number of written measures before each new system. Spot-check against the older score images and adjust the break positions when the encoded score uses a different repeat layout.
- Use No. 56 to check zoomed wrapping and barline weight. In the overview, check the printed system breaks and the strong bar after “needs.” At larger sizes, measures can cross printed system breaks to keep lines balanced. Keep the paired lyric rows together through repeats.
- The score follows the stanza placement in Psalter2025’s older collection. The app aligns opening syllables, sets stanza numbers in their own column, and uses braces for paired lines on the two passes through a printed repeat. It lists any remaining stanzas below. No. 10 repeats the first system and writes the return as a third system. [No. 10 layout reference](https://github.com/jrvermeer/Psalter2025/blob/2a8fe6fa8d68ed0a7ef933aab65d7d109f24ef44/Psalter2025/public/1912/Score/_10.webp)
- The app uses original artwork. Playback and engraving use the same ABC score and transposition.
- The acoustic upright piano uses recorded notes by Gonzalo and Roberto from FreePats Upright Piano KW (small, 2019-07-03), dedicated to the public domain under CC0 1.0. The 26 mono recordings are bundled losslessly in one FLAC with their original note ranges and loops. [FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- The acoustic grand piano uses 23 close-miked notes from the Steinway Model B in the CC0 Versilian Community Sample Library. The app uses the soft velocity layer with the sustain pedal up. The recordings were mixed to mono, shortened, resampled to 32 kHz, and packed into a FLAC covering the demo’s range. [Versilian Community Sample Library](https://versilian-studios.com/vcsl/) · [Source recordings](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Chordophones/Zithers/Grand%20Piano%2C%20Steinway%20B)
- The Kawai grand uses the Player microphone and velocity layer 2 from the CC0 Versilian Community Sample Library. The nearest source notes were mapped to the Steinway pack’s whole-tone slots, mixed to mono at 32 kHz, trimmed to 6.4 seconds, and level-matched for the app. The pack reduces background hiss using a noise profile estimated from each note’s decay. Run `python scripts/build_kawai_grand.py path/to/Sustains` from the repository root with NumPy, SciPy, and FFmpeg to regenerate it. [Kawai source recordings](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Chordophones/Zithers/Grand%20Piano%2C%20Kawai/Sustains)
- The Synthesized Steinway fits the frequencies and changing amplitudes and phases of partials in those CC0 notes. It reconstructs the attack and decay from the fitted coefficients. Run `python scripts/build_steinway_model.py` from the repository root with NumPy, SciPy, and FFmpeg to regenerate the model from the grand piano FLAC.
- The Full and Quiet pipe organ models fit 17 manual notes per registration from the CC0 Versilian Community Sample Library, recorded by Simon Dalzell of Ivy Audio. The models reconstruct the attack and sustained tone from fitted partials. To regenerate them with NumPy, SciPy, and FFmpeg, pass the library's `Pipe Organ` directory to `python scripts/build_pipe_organs.py` from the repository root. [Pinned source recordings and credits](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/Aerophones/Edge-blown%20Aerophones/Pipe%20Organ) · [Versilian’s CC0 library terms](https://versilian-studios.com/vcsl/)
- Confirm reuse of the Fort Macleod transcriptions and Canadian rights before a wider release. Recordings, later settings, NRC additions, and back matter have separate permissions to verify.
