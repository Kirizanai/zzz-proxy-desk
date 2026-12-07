# Seguridad / Security

[Español](#español) · [English](#english)

---

## Español

### Versiones con soporte
Solo la última versión publicada en **Releases** (la de PC y la de Android). Si encuentras algo, revisa
primero que pase también con la versión más nueva.

### Cómo reportar un problema de seguridad
**No abras un Issue público.** Repórtalo en privado desde la pestaña **Security** del repositorio →
**Report a vulnerability** ([enlace directo](../../security/advisories/new)). Solo lo vemos tú y yo
mientras se arregla.

Incluye, si puedes:
- la versión y si es la app de PC (instalador o carpeta portátil) o la de Android;
- qué encontraste y qué podría hacer alguien con eso;
- los pasos para repetirlo.

No incluyas contraseñas, cookies ni datos de inicio de sesión reales, ni tuyos ni de otras personas.

### Qué cubre
- La app de PC y la app de Android de este repositorio.
- El paso de datos de la PC al celular por la red local (código QR).
- Cómo la app guarda y usa la sesión de HoYoLAB. La app nunca ve ni guarda tu contraseña: inicias
  sesión en la página oficial y la sesión queda solo en tu equipo.
- Los archivos publicados en Releases y las compilaciones de GitHub Actions que los generan.

### Qué no cubre
- Los servicios de HoYoverse y HoYoLAB, el juego y otros servicios de terceros: repórtalos a sus dueños.
- Problemas que solo ocurren si alguien ya controla tu PC o tu celular.

### Qué pasa después
Te respondo lo antes posible en el mismo reporte. Si se confirma, lo arreglo en privado, publico una
versión nueva y después el aviso de seguridad, con crédito para ti si lo quieres.

---

## English

### Supported versions
Only the latest version published in **Releases** (PC and Android). If you find something, first check
that it also happens with the newest version.

### How to report a security problem
**Do not open a public issue.** Report it privately from the repository's **Security** tab →
**Report a vulnerability** ([direct link](../../security/advisories/new)). Only you and I see it while
it is being fixed.

If you can, include:
- the version and whether it is the PC app (installer or portable folder) or the Android app;
- what you found and what someone could do with it;
- the steps to reproduce it.

Do not include real passwords, cookies or sign-in data, yours or anyone else's.

### What it covers
- The PC app and the Android app in this repository.
- Sending data from the PC to the phone over the local network (QR code).
- How the app keeps and uses the HoYoLAB session. The app never sees or stores your password: you sign
  in on the official page and the session stays only on your device.
- The files published in Releases and the GitHub Actions builds that produce them.

### What it does not cover
- HoYoverse and HoYoLAB services, the game and other third-party services: report those to their owners.
- Problems that only happen if someone already controls your PC or phone.

### What happens next
I will answer as soon as I can in the same report. If it is confirmed, I fix it privately, publish a new
version and then the security advisory, with credit to you if you want it.
