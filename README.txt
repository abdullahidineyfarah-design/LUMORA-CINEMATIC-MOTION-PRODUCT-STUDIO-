LUMORA - how to run
1. Open this folder in Visual Studio Code (File > Open Folder).
2. Double-click index.html, or right-click it > "Open with Live Server" (Live Server extension).
   index.html, style.css and script.js must stay in the same folder. No install needed.

To edit the code (optional): the readable source is in /source/src. script.js is the
bundled, minified build (it contains Three.js, GSAP + ScrollTrigger and Lenis).
  cd source
  npm install
  npm run build     (rewrites ../index.html, ../style.css, ../script.js)

Placeholders to replace: hello@lumora.studio, press@lumora.studio, and the social URLs
(@lumorastudio) in index.html.
