# Seedance game integration — 29 November 2026

Applied the existing approved assets to the game. Large intro/win scene uses the original 1920x1080 clip encoded as broadly compatible H.264 (yuv420p, faststart). A 1920x1080 original first-frame WebP is visible without JavaScript, video playback or WebGL. Four original transparent game props appear in the introduction; head, fruit, ice and gift are drawn in both renderers. Gift collection gives 30 points and restores help energy; once per round, with reset and fruit-spawn exclusion.

Validation:
- npm test: 12 suites and GLB validation passed. Includes 150,000 simulated engine updates, full five-fruit winning route, gift pickup/reset/mission independence, and cinematic lifecycle with refused autoplay and video error.
- Production build succeeded. test-built validates every emitted asset via gzip/identity and HEAD requests.
- Browser at desktop, 390 × 700 and 844 × 390 iframe viewports: intro, all four props, no horizontal document overflow, start and pause. Mobile runtime reached score 40 after collecting a fruit and the gift.
- Browser video metadata after conversion: 1920 × 1080, readyState 4, paused false, currentTime advancing. Fullscreen enter and exit work; starting gameplay hides the cinematic layer and pauses its video.
- Software renderer frame now fits the keyboard and dog within the available width.

Limits: browser GPU/WebGL is unavailable, so browser gameplay visuals were checked in the labeled software renderer. No physical phone or Safari test. Production is owner-private and requires account sign-in; native deployment result verifies publication.


## Автозапуск небольших иконок — 29 ноября 2026

Причина воспроизведена в Chromium: после загрузки главной страницы все шесть видео иконок имели src=null, paused=true, currentTime=0 до приближения к секции. Убрана зависимость загрузки и воспроизведения от IntersectionObserver. Файлы запрашиваются сразу с preload=auto; общий контроллер включает muted/inline/loop и запускает готовое видео, включая файл из кэша. Скрытая вкладка и prefers-reduced-motion приостанавливают воспроизведение.

Проверено в собранной production-версии:
- На первом экране без прокрутки и взаимодействия все шесть уже размещённых иконок: readyState=4, paused=false, currentTime около 4.9 с.
- При переходе к карточкам движения продолжаются, дизайн и размеры не изменены.
- В мобильном iframe шириной 390 px (375 px контент со скроллбаром) видео радио, телефона и сообщения воспроизводятся без касания; время меняется от 0.5 до 3.1 с. Горизонтального переполнения нет. Это проверка мобильной вёрстки в Chromium, не физического iPhone.
- Подарок в открытом диалоге самостоятельно запустился: readyState=4, paused=false, currentTime=2.7 с.
- Автотест контроллера проверяет загрузку, кэш, повторный запуск, скрытую вкладку, reduced motion, отказ autoplay и очистку обработчиков. 13 наборов тестов и проверка GLB прошли, production-сборка успешна.
- В облачном браузере WebGL отключён средой: 3D-сцена использовала существующий fallback. Проверка этого изменения касается декодируемых H.264-анимаций иконок и не зависит от WebGL.
