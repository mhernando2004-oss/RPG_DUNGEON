# Publicar el juego en GitHub Pages y jugar con amigos con un enlace

Con GitHub Pages el juego tiene una dirección de internet gratuita, por ejemplo
`https://tuusuario.github.io/la-torre/`. Para jugar con amigos **no hace falta ningún servidor**.
El primero en entrar hace de anfitrión y los demás se conectan directamente a su navegador
(WebRTC con PeerJS). Todos los que abren el enlace entran en el mismo mundo.

## 1. Subir el juego (solo la primera vez)
1. Entra en https://github.com e inicia sesión, o crea una cuenta.
2. Arriba a la derecha pulsa **+ → New repository**.
   - Nombre: por ejemplo `la-torre`.
   - Márcalo como **Public**: Pages es gratis en los repositorios públicos.
   - Pulsa **Create repository**.
3. En el repositorio vacío pulsa **uploading an existing file**, o **Add file → Upload files**.
4. Arrastra **el contenido** de la carpeta del juego: `index.html`, `css/`, `js/`, `README.md`...
   `index.html` tiene que quedar en la raíz, no dentro de otra carpeta. La carpeta `servidor/` no hace falta.
5. Abajo pulsa **Commit changes**.

## 2. Activar GitHub Pages
1. En el repositorio, ve a **Settings → Pages**.
2. En *Build and deployment → Source* elige **Deploy from a branch**.
3. En *Branch* elige **main** y la carpeta **/ (root)**, y pulsa **Save**.
4. Espera uno o dos minutos y recarga la página: arriba saldrá la dirección
   `https://tuusuario.github.io/la-torre/`.

## 3. Jugar con amigos
**No hay salas ni códigos.** Todos los que abren tu dirección de GitHub Pages entran solos en el mismo mundo.
1. Pásale a tu amigo la dirección del juego (`https://tuusuario.github.io/RPG_DUNGEON/`).
2. La abre, crea su personaje la primera vez y ya está dentro: arriba a la izquierda verá **EN LÍNEA · 2 jugadores**.
3. Os veréis con vuestros personajes, el nombre y la vida encima, en el Gremio, en el Claro y en la Torre.
   En el mismo piso pelearéis contra los mismos monstruos y cada uno se llevará su propio botín y experiencia.
4. Con la tecla **O** ves quién está conectado y dónde, y con **Ir con él** viajas hasta un compañero.

## 4. Subir una versión nueva
Cambia los archivos, haz commit y push como siempre. Si también subes la versión (en `js/nucleo/config.js`,
`js/datos/novedades.js` y `version.json`; lo explica el README), quien esté jugando verá
**«¡Valdoria se ha actualizado!»** en menos de un minuto y podrá actualizar sin perder la partida. Los que entren
después verán las novedades abajo en la pantalla de carga.

## Cosas a tener en cuenta
- El primero que entra hace de anfitrión sin enterarse; si cierra el juego, otro jugador toma el relevo solo
  (puede tardar unos segundos en volver a veros).
- Hasta **8 jugadores** a la vez en el mundo.
- ¿Quieres jugar solo? Tecla **O → Jugar sin conexión**.
- La conexión directa funciona en casi todas las redes de casa y de móvil. Algunas redes muy cerradas
  (empresas, algunos institutos o universidades) pueden bloquearla; en ese caso probad desde otra red.
- PeerJS usa su servicio público y gratuito solo para "presentar" a los navegadores. Las partidas guardadas
  siguen estando en el navegador de cada uno.
- **Actualizar el juego:** vuelve a subir los archivos cambiados con *Add file → Upload files* y espera un minuto.
- Si preferís un servidor propio, la carpeta `servidor/` sigue funcionando (mira `servidor/LEEME.md`).
