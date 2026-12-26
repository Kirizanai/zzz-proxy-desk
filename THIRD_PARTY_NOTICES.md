# Third-party notices / Avisos de terceros

ZZZ - Proxy Desk's own code is under the [MIT License](LICENSE). It includes or uses the following parts, each
under its own terms. / El código propio de ZZZ - Proxy Desk es MIT. Incluye o usa estas partes, cada una con sus
propios términos.

## Included in the source or the builds / Incluido en el código o en las apps

### zzz.optimizer (score engine and agent data / motor de score y datos de agentes)
- Source: https://github.com/southxpaw/zzz.optimizer
- Used in: `engine/` (bundled into `app/src/engine.cjs`) and the agent, W-Engine and disc data in
  `app/data/`. Modified: see the `ZZZ Score:` comments in `engine/src`.
- License: its README states "MIT License". The repository does not name a copyright holder; the notice
  below is reproduced on that basis.

```
MIT License

Copyright (c) southxpaw and the zzz.optimizer contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Barlow and Barlow Condensed (fonts / fuentes)
- Copyright 2017 The Barlow Project Authors. SIL Open Font License 1.1.
- Files and full license: `app/renderer/fonts/` (`OFL-Barlow.txt`, `OFL-BarlowCondensed.txt`).

### Tesseract.js and Tesseract language data (PC OCR)
- Tesseract.js (https://github.com/naptha/tesseract.js): Apache License 2.0.
- `app/tessdata/eng.traineddata.gz`, `spa.traineddata.gz` (https://github.com/tesseract-ocr/tessdata):
  Apache License 2.0.

### Electron and Chromium (PC app runtime)
- Electron: MIT License. Chromium and its components: their own licenses, shipped with the app as
  `LICENSES.chromium.html` and `LICENSE.electron.txt` next to the program.

### Android libraries
- AndroidX (WebKit, Core, ExifInterface) and Kotlin: Apache License 2.0.
- Google ML Kit Text Recognition and Google code scanner (Google Play services): subject to the
  [ML Kit Terms of Service](https://developers.google.com/ml-kit/terms) and Google APIs Terms of Service.

## Used online, not included / Usado en línea, no incluido
- **HoYoLAB / HoYoverse** web services (character builder, real-time notes, check-in, redemption page,
  Signal Search): used with your own HoYoLAB sign-in, read-only except for the check-in and code
  redemption you ask for.
- **Enka.Network**: UID showcase API and public localization tables.
- **hoyo-codes** (https://github.com/seriaati/hoyo-codes): public list of redemption codes, queried only.

## Game content / Contenido del juego
Zenless Zone Zero, its names, art and data are © HoYoverse. This is a fan project, not affiliated with
or endorsed by HoYoverse. / Zenless Zone Zero, sus nombres, arte y datos son de HoYoverse. Proyecto de
fans, sin relación con HoYoverse ni respaldo de su parte.

The Android agent planner bundles item names and upgrade quantities from the public [Nanoka game database](https://zzz.nanoka.cc/). The pinned dataset is recorded in `mobile/src/agent-materials.json`. / El planificador de Android incluye nombres de materiales y cantidades de mejora de la [base de datos pública de Nanoka](https://zzz.nanoka.cc/). La versión de los datos está registrada en `mobile/src/agent-materials.json`.
