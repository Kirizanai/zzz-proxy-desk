# Novedades de cada versión

Antes de subir la versión, crea `release-notes/pc-v<versión>.md` (PC) o `release-notes/android-v<versión>.md`
(Android) con hasta 6 líneas cortas (máximo 160 caracteres; el aviso corta lo que pase de ahí) que empiecen con `- `,
en español y en palabras de quien usa la app.
`tools/publish-release.sh` las pone en el release como **### Novedades**, y el aviso de versión nueva de
las dos apps las muestra. Sin ese archivo el release sale igual, sin novedades (la compilación avisa).
