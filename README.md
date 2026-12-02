# NRC Psalter demo

An installable Angular 21 practice app with two selections from the 1912 Psalter. Search by selection number, title, tune, or lyrics. Read the score or all five stanzas, play the four-part harmony for one verse, and change its tempo or key. Choose Organ, Grand church organ, Soft piano, or Soft strings and adjust the amount of room reverb while a verse plays.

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

Wait for **Ready offline**, close the tab, disconnect, and open the same address in a new tab in the same browser profile. Search for the other selection and play its harmony. The service worker prefetches the entire two-selection demo. The catalog and editable ABC notation are bundled with the app, and Web Audio synthesizes the instruments and room reverb on the device. Instrument and reverb settings stay with the browser profile. A production PWA preview needs a secure context and a host that serves the production files, including the Angular service worker.

## Backlog

- [ ] Add independent Soprano, Alto, Tenor, and Bass switches in Sound. Each switch controls whether its part appears in the score and is heard in playback.

## Source and credits

- Adapted from [Jonathan Vermeer’s Psalter2025 source at 2a8fe6f](https://github.com/jrvermeer/Psalter2025/tree/2a8fe6fa8d68ed0a7ef933aab65d7d109f24ef44), with his written permission as recorded by James Ekema. This repository starts from an allowlisted source export.
- No. 1, “The Blessedness of the Godly,” uses John H. Gower’s “Meditation” in [the 1912 edition, page 7](https://archive.org/details/psalterwithrespo00unit/page/n12/mode/1up). No. 2, “The Righteous and Unrighteous,” uses Luther O. Emerson’s “Redeemer” in [the same edition, page 8](https://archive.org/details/psalterwithrespo00unit/page/n13/mode/1up).
- The demo transcribes the soprano, alto, tenor, and bass parts and the lyrics directly from the historical print. It uses original artwork and synthesized playback. Both playback and engraving use the same transposed ABC. The BPM defaults are demo settings.
- This repository is scoped to the private demo. The U.S. historical source was used for the proof of concept. Canadian rights and permissions for recordings, later settings, NRC additions, and back matter are separate release decisions.
