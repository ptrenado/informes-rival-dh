# Informes de Rival · División de Honor Juvenil — guía de arranque

Copia independiente de la herramienta de Informes de Rival para el staff del Juvenil.
No comparte nada con el proyecto de 3ª RFEF: repositorio, proyecto Firebase, web y usuarios son propios.

- Web: https://ptrenado.github.io/informes-rival-dh/
- Administración: https://ptrenado.github.io/informes-rival-dh/admin.html
- Proyecto Firebase: ver `firebase-config.js` (campo `projectId`).

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Pantalla de acceso del staff (usuario + contraseña) que carga la herramienta. |
| `app.html` | La herramienta: At. Levante (Datos, Convocatoria, Planificación Semanal) y Rivales (Equipos, Datos Goles, Clasificación-Rankings, Pizarra Táctica, Árbitros). |
| `admin.html` | Página del administrador para cargar actas y jornadas (FFCV / RFEF). |
| `ffcv.js`, `rfef.js` | Favoritos «fijos» que se ejecutan en ffcv.es y marcadores.rfef.es y envían los datos a `admin.html`. |
| `firebase-config.js` | Conexión al proyecto Firebase del Juvenil y dominio de los usuarios del staff. |
| `firestore.rules` | Reglas de seguridad de Firestore (se copian a mano en la consola de Firebase). |
| `v.json` | Número de versión: al cambiarlo, las pestañas abiertas se recargan solas. |

## 1. Proyecto Firebase (una sola vez)

1. https://console.firebase.google.com → **Añadir proyecto** (`informes-rival-dh`), sin Analytics.
2. **Authentication** → Comenzar → *Método de inicio de sesión* → **Correo electrónico/contraseña** → Habilitar.
3. **Authentication** → *Configuración* → **Dominios autorizados** → Añadir dominio → `ptrenado.github.io`.
4. **Firestore Database** → Crear base de datos → modo producción → `europe-southwest1` (Madrid) o `eur3`.
5. **Firestore Database** → pestaña **Reglas** → pega el contenido de `firestore.rules` → **Publicar**.
6. Configuración del proyecto → *Tus apps* → app web `</>` → copia `firebaseConfig` en `firebase-config.js`.

## 2. Usuarios

Los usuarios se crean en **Authentication → Usuarios → Agregar usuario**. Las contraseñas nunca se guardan en el repositorio.

- **Staff del Juvenil**: el staff entra escribiendo solo un nombre de usuario; la web le añade el dominio de `firebase-config.js`.
  Para el usuario `juvenil`, crea en la consola el correo `juvenil@staff.informes-rival-dh.app` con la contraseña que decidas.
  (Ese correo no existe de verdad, solo sirve como identificador. Puedes crear un usuario por persona si prefieres.)
- **Administradores**: el email personal de Pablo y `juvenila@levanteud.es`, los que aparecen en `firestore.rules` (función `isAdmin`). En la pantalla de acceso puedes escribir el email completo.
  Cada administrador necesita su propio usuario creado en Authentication con ese email. Para añadir o quitar administradores, edita `firestore.rules` y vuelve a publicar las reglas en la consola.

Para cambiar una contraseña o quitar acceso: Authentication → Usuarios → menú ⋮ del usuario → Restablecer contraseña / Inhabilitar / Borrar.

## 3. Web en GitHub Pages (una sola vez)

Repositorio `ptrenado/informes-rival-dh` → **Settings → Pages** → *Source*: **Deploy from a branch** → rama `main`, carpeta `/ (root)` → Save.
En uno o dos minutos la web está en https://ptrenado.github.io/informes-rival-dh/.

## 4. Cargar datos (administrador)

1. Abre `admin.html` y entra con tu email de administrador.
2. Arrastra a la barra de favoritos los botones de la página (FFCV / RFEF).
3. Abre la jornada en ffcv.es o marcadores.rfef.es y pulsa el favorito: los datos se envían a la página de administración.

## 5. Publicar cambios

Cualquier cambio en los archivos se publica al subirlo a `main`. Cambia el valor de `v.json` para que las pestañas abiertas se recarguen con la versión nueva.

## Nota sobre el contenido copiado

`app.html` se copió idéntico de la versión de 3ª RFEF (solo se han cambiado títulos, conexión a Firebase y direcciones).
Algunas listas internas (equipos, fuentes de datos, competiciones) siguen siendo las de 3ª RFEF Grupo 6 hasta que se adapten o se quiten las secciones que el Juvenil no necesite.
