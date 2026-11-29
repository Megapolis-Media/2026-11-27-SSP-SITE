# SSP New Year design update

- Activity cards, quiz, fortune dialogs and greetings use live Three/R3F objects through SectionObject. The original mascot GLB is cloned for greetings. Offscreen canvases stop rendering; unavailable WebGL uses a CSS volume fallback.
- Official Мегаполис Медиа footer SVG links to https://megapolis.media/ (source documented in THIRD_PARTY.md).
- Новогодняя змейка с Софтиком occupies the full section width. Compact HUD, touch swipes, keyboard and dpad. Landscape places controls beside the arena.
- Fullscreen uses the native browser API where supported and an expanded parent iframe otherwise. The live game survives expansion and rotation. Both messages and origin/source are checked. Exit restores body scrolling.
- Snowball bonus slows the snake for six seconds, with pause and smooth movement phase preservation.

Validation: production build; test:snake (complete five-fruit winning route, collision, rescue, bonuses, pause/restart and snowball); test-logo-autostart. Browser: 390×844 and 844×390 layouts, desktop full screen enter/exit, pause, parent scrolling restoration, official footer URL. Browser GPU unavailable: visual inspection covers software game and fallback objects, not rendered WebGL or a physical iPhone.
