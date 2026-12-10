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
| `rfef-dh.js` | Favorito «Cargar actas DH»: lee en marcadores.rfef.es el calendario y las actas del Grupo 7 y los envía a `admin.html`. |
| `besoccer-dh.js` | Favorito «Cargar BeSoccer DH»: lee en es.besoccer.com las plantillas del Grupo 7 y las envía a `admin.html`. |
| `rfef-fotos.js` | Favorito «Cargar fotos RFEF»: lee las actas necesarias y saca la foto de cada jugador. |
| `ffcv.js`, `rfef.js` | Favoritos heredados de 3ª RFEF (FFCV); no hacen falta para DH. |
| `escudos/` | Escudos de los 16 equipos y logo de la RFEF; se asignan solos. |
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
  Para el usuario `ctja`, crea en la consola el correo `ctja@staff.informes-rival-dh.app` con la contraseña que decidas.
  (Ese correo no existe de verdad, solo sirve como identificador. Puedes crear un usuario por persona si prefieres.)
- **Administrador**: solo Pablo, con su email personal, el que aparece en `firestore.rules` (función `isAdmin`). En la pantalla de acceso puedes escribir el email completo.
  Cada administrador necesita su propio usuario creado en Authentication con ese email. Para añadir o quitar administradores, edita `firestore.rules` y vuelve a publicar las reglas en la consola.

Para cambiar una contraseña o quitar acceso: Authentication → Usuarios → menú ⋮ del usuario → Restablecer contraseña / Inhabilitar / Borrar.

## 3. Web en GitHub Pages (una sola vez)

Repositorio `ptrenado/informes-rival-dh` → **Settings → Pages** → *Source*: **Deploy from a branch** → rama `main`, carpeta `/ (root)` → Save.
En uno o dos minutos la web está en https://ptrenado.github.io/informes-rival-dh/.

## 4. Cargar datos (administrador)

Las actas, resultados, árbitros y calendario salen de la RFEF (marcadores.rfef.es).

1. Abre `admin.html` y entra con tu email de administrador.
2. En el bloque **«Cargar actas de División de Honor (RFEF)»**, arrastra el botón **Cargar actas DH** a la barra de favoritos (una sola vez: el favorito baja siempre la última versión de `rfef-dh.js`).
3. En marcadores.rfef.es abre el listado de cualquier jornada de DH Juvenil Grupo 7 y pulsa el favorito. Recorre las jornadas despacio (modo suave) y lee solo las actas que falten; si la RFEF se corta, guarda lo leído y vuelve a pulsar más tarde.
4. Vuelve a la pestaña de administración, revisa el resumen y pulsa **Guardar**.

El código del favorito está en `rfef-dh.js`. El código RFEF del Levante U.D. en el grupo está en `app.html` (`LEV_COD`).
Datos como edad, altura, trayectoria y fotos de jugadores se completarán desde BeSoccer.

## Estado de la carga de actas (9-12-2026)

- Guardada: jornada 1 (8 actas). Faltan las jornadas 2 a 12.
- Paso para seguir: en marcadores.rfef.es abre la jornada 2 de DH Juvenil Grupo 7 y pulsa el favorito «Cargar actas DH» (no hace falta volver a arrastrarlo: baja solo la última versión). Lee esa jornada en menos de un minuto y la página pasa sola a la siguiente; ahí vuelves a pulsar el favorito, hasta la 12. Al final, en administración, pulsa Guardar una vez.
- Por qué así: la RFEF bloquea que el favorito pida otras jornadas por detrás; leer la jornada abierta y solo sus actas sí funciona.

## 4b. Fotos y datos de jugadores (BeSoccer)

1. En `admin.html`, bloque **«5. Cargar fotos y datos de los jugadores (BeSoccer)»**: arrastra el botón **Cargar BeSoccer DH** a la barra de favoritos (una sola vez; baja siempre la última versión de `besoccer-dh.js`).
2. Abre es.besoccer.com (cualquier página) y pulsa el favorito. Lee las plantillas de los 16 equipos del Grupo 7 y, de cada jugador, foto, edad, altura, pie, valor, ELO, equipo anterior y trayectoria. Tarda unos minutos.
3. Vuelve a `admin.html`, revisa el resumen y pulsa **Guardar datos de BeSoccer**. Se guarda como `ffcv/bs_<código RFEF del equipo>`; los equipos se emparejan por nombre con los de las actas, así que las actas tienen que estar cargadas antes.
4. En la web, al abrir cada equipo, `app.html` copia las fotos de BeSoccer a la ficha del jugador (así salen también en el campo) y rellena la edad que falte.

## 4c. Fotos de los jugadores desde las actas de la RFEF

Las actas de la RFEF llevan la foto de cada jugador convocado (de todos los equipos). Es la fuente principal: va por código RFEF, sin adivinar nombres.

1. En `admin.html`, bloque **«6. Cargar fotos de los jugadores (RFEF)»**: arrastra el botón **Cargar fotos RFEF** a favoritos (una sola vez).
2. En marcadores.rfef.es (cualquier página) pulsa el favorito. Administración calcula las actas mínimas que cubren a los jugadores sin foto y el favorito las lee despacio (`rfef-fotos.js`).
3. En administración, revisa la muestra y pulsa **Guardar fotos**. Se guardan como imágenes (`imgs/…`) y el mapa código→imagen en `ffcv/fotos_rfef`.
4. Desde ahora, **«Cargar actas DH» ya recoge también las fotos** de las actas nuevas que lee y las guarda con el mismo botón Guardar de las actas (solo las que aún no estén). «Cargar fotos RFEF» queda para rellenar huecos (por ejemplo, las jornadas ya cargadas antes).
5. La web las usa sola: salen en la plantilla del campo y en estadísticas. Prioridad: foto subida a mano > foto RFEF > foto de BeSoccer.

BeSoccer no tiene foto ni altura de todos los jugadores (en el Levante U19: 15 de 27 con foto, 5 con altura); lo que falte se completa a mano o desde la FFCV.

## 5. Publicar cambios

Cualquier cambio en los archivos se publica al subirlo a `main`. Cambia el valor de `v.json` para que las pestañas abiertas se recarguen con la versión nueva.

## Nota sobre el contenido copiado

`app.html` se copió idéntico de la versión de 3ª RFEF (solo se han cambiado títulos, conexión a Firebase y direcciones).
Algunas listas internas (equipos, fuentes de datos, competiciones) siguen siendo las de 3ª RFEF Grupo 6 hasta que se adapten o se quiten las secciones que el Juvenil no necesite.
