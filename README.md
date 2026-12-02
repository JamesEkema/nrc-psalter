# NRC Psalter demo

An installable Angular 21 practice app with Psalters 1–10 from the 1912 print, including the second tune for No. 2. Search by selection number, title, tune, or lyrics. Read the score or the lyrics, play the four-part harmony for one verse, and change its tempo or key. Choose Organ, Grand church organ, Soft piano, or Soft strings and adjust the amount of room reverb while a verse plays.

On a phone, the reader opens directly to the last selection. Swipe across the score or lyrics, or use the adjacent selection buttons. **Find** opens a number jump, text search, and Psalm index. **Sound** contains the playback settings.

## Run in Codex Cloud or on your computer

```sh
cd Psalter2025
npm ci
npm start
```

The development server defaults to http://127.0.0.1:60771. For offline testing, build the production app and serve the output over localhost or HTTPS.

```sh
npm run build
python3 -m http.server 3000 --bind 0.0.0.0 --directory dist/browser
```

Wait for **Ready offline**, close the tab, disconnect, and open the same address in a new tab in the same browser profile. Search for a selection you have never opened and play its harmony. The service worker prefetches the app and the whole demo catalog. The editable ABC notation is bundled with the app, and Web Audio synthesizes the instruments and room reverb on the device. Instrument and reverb settings stay with the browser profile. A production PWA preview needs a secure context and a host that serves the production files, including the Angular service worker.

## Backlog

- [ ] Add independent Soprano, Alto, Tenor, and Bass switches in Sound. Each switch controls whether its part appears in the score and is heard in playback.

## Source and credits

- Adapted from [Jonathan Vermeer’s Psalter2025 source at 2a8fe6f](https://github.com/jrvermeer/Psalter2025/tree/2a8fe6fa8d68ed0a7ef933aab65d7d109f24ef44), with his written permission as recorded by James Ekema. This repository starts from an allowlisted source export.
- No. 1, “The Blessedness of the Godly,” uses John H. Gower’s “Meditation” in [the 1912 edition, page 7](https://archive.org/details/psalterwithrespo00unit/page/n12/mode/1up). No. 2, “The Righteous and Unrighteous,” uses Luther O. Emerson’s “Redeemer” in [the same edition, page 8](https://archive.org/details/psalterwithrespo00unit/page/n13/mode/1up).
- The original two scores were transcribed by hand. No. 2's second tune, “Sardis,” and Nos. 3–10 were converted from editable MusicXML and compared with the tunes, keys, and lyrics in the 1912 print. Nos. 8 and 9 use the 1912 keys, one semitone above the MusicXML files. [Fort Macleod NRC MusicXML](https://nrcfortmacleod.ca/psalters/) · [1912 print, pages 8–14](https://archive.org/details/psalterwithrespo00unit/page/n13/mode/1up)
- The score follows the stanza placement in Psalter2025’s older collection. The app sets the words under the notes from the MusicXML and lists any remaining stanzas below. No. 10 repeats the first system and writes the return as a third system. [No. 10 layout reference](https://github.com/jrvermeer/Psalter2025/blob/2a8fe6fa8d68ed0a7ef933aab65d7d109f24ef44/Psalter2025/public/1912/Score/_10.webp)
- The app uses original artwork and synthesized playback. Playback and engraving use the same transposed ABC. BPM defaults are demo settings.
- The `gh-pages` branch serves the [Psalters 1–10 demo](https://jamesekema.github.io/nrc-psalter/). Confirm reuse of the Fort Macleod transcriptions and Canadian rights before a wider release. Recordings, later settings, NRC additions, and back matter have separate permissions to verify.
