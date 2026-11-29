The persistent app-layout canvas, client-only scene and tone-mapping setup adapt the MIT-licensed pmndrs/react-three-next template (commit bb29a61949601e1c563688faf33a12d062ec3710, src/components/dom/Layout.jsx and src/components/canvas/Scene.jsx). The upstream notice ships in public/react-three-next-LICENSE.txt. The demonstration geometry and stage are generated locally. The dependencies retain their own notices.

## Softik audio logo

The current intro contains one short original vocal hook from Baha Men, “Who Let the Dogs Out” (2000), replacing the earlier Christmas instrumental arrangement at the owner's request on 2026-11-27. Source metadata: https://music.apple.com/us/song/723351644. The audio is a 4.061-second excerpt from the official preview (25.940–30.001 seconds), followed by 0.3 seconds of silence for the head to return to its neutral pose. Only edge fades were applied; no vocal generation, pitch change or remix. This source attribution does not establish clearance of master-recording or composition rights.

The former Controlla arrangement (Mureka 9.5, job 1597703) and its tuned dog-bark assembly remain documented in version history; they are no longer served by the intro.

The Enter interruption effect (`public/audio/softik-enter-break.mp3`) is synthesized locally from oscillators and noise by `tools/audio/enter_break.py`; it contains no sampled third-party recording. The approved hook repeats until Enter and the existing audience is preserved.

Current soundtrack supersedes the preview excerpt: 29.6 seconds from the user-uploaded Baha Men MP3, provided in this conversation. No looping or internal cuts.

## Mandarin Run 3D

Game engine and scene created for this project. Uses the existing approved Softik GLB and fallback cutout. Local Three.js 0.187.0 ESM and GLTF loader utilities retain their MIT notice in public/game/vendor/THREE-LICENSE.txt. Bark effect is a short excerpt from the owner's production-library Barking Dogs.wav already used for the earlier sound-logo production. No remote CDN or third-party game telemetry. Best score is stored only in the browser.

## Мегаполис Медиа — официальный логотип
Footer SVG supplied by the company's official website https://megapolis.media/.
Source: https://static.tildacdn.com/tild6433-3137-4832-a161-656335616131/mmlogo.svg
Stored as public/assets/megapolis-media-official.svg; used to identify and link to the producer at the owner's request.

## Montserrat variable — final typography

Official upstream: https://github.com/JulietaUla/Montserrat, commit cc8daf2e7085006b9c112542fc82b58afc13521d, `fonts/variable/Montserrat[wght].ttf`. Converted losslessly to WOFF2 using fontTools; weights 100–900. SIL Open Font License included at `public/fonts/Montserrat-OFL.txt`. Replaces the previous mapping of SemiBold to body weights 400/500. Original client font files are retained for provenance. Favicon and Apple touch icon are mechanical size conversions of the supplied SSP SVG.
