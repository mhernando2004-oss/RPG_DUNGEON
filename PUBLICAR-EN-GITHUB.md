# Publicar el juego en GitHub Pages y jugar con amigos con un enlace

Con GitHub Pages el juego tiene una dirección de internet gratuita, por ejemplo
`https://tuusuario.github.io/la-torre/`. Para jugar con amigos **no hace falta ningún servidor**.
Quien crea la sala hace de anfitrión y los demás se conectan directamente a su navegador
(WebRTC con PeerJS). Basta con pasarles el enlace.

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

## 3. Jugar con un amigo
1. Abre tu dirección de GitHub Pages y entra en el juego.
2. Pulsa **O** (o *Pausa → Jugar en línea*) → **Crear sala** → **Copiar enlace**.
   El enlace es tu dirección con el código de la sala: `https://tuusuario.github.io/la-torre/?sala=K7MQP`.
3. Mándaselo a tu amigo por WhatsApp, Discord o como quieras.
4. Tu amigo abre el enlace. La primera vez crea su personaje; después **entra en tu sala y aparece donde estés tú**:
   en el Claro, en el Gremio o en tu piso de la Torre.
5. Os veréis con vuestros personajes, el nombre y la vida encima. En la Torre pelearéis contra los mismos
   monstruos y cada uno se llevará su propio botín y experiencia.
6. En la ventana *Jugar en línea* tenéis el botón **Ir con él** para viajar adonde esté un compañero.

## Cosas a tener en cuenta
- **El anfitrión** es quien creó la sala. Si cierra la pestaña, la sala se cierra para todos.
- Hasta **4 jugadores** por sala.
- La conexión directa funciona en casi todas las redes de casa y de móvil. Algunas redes muy cerradas
  (empresas, algunos institutos o universidades) pueden bloquearla; en ese caso probad desde otra red.
- PeerJS usa su servicio público y gratuito solo para "presentar" a los navegadores. Las partidas guardadas
  siguen estando en el navegador de cada uno.
- **Actualizar el juego:** vuelve a subir los archivos cambiados con *Add file → Upload files* y espera un minuto.
- Si preferís un servidor propio, la carpeta `servidor/` sigue funcionando (mira `servidor/LEEME.md`).
