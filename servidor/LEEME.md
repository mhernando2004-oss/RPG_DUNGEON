# Servidor propio (opcional)

> **Para jugar con amigos no hace falta servidor**: publica el juego en GitHub Pages y pasa el enlace
> (mira `PUBLICAR-EN-GITHUB.md`). Este servidor es una alternativa si prefieres alojarlo tú.

El servidor es un programa pequeño de **Node.js + Socket.IO**. Es gratis y hace dos cosas:
1. Sirve el juego en `http://localhost:3000`.
2. Gestiona las salas: cada una tiene un código de 5 letras y admite como máximo 4 jugadores.

El servidor no calcula el combate, así que gasta muy poco. En cada zona del mundo manda el jugador
que lleva más tiempo en ella (la *autoridad*): su juego mueve a los monstruos y decide los golpes.
Los demás le envían el daño que hacen y reciben el estado de los monstruos unas 10 veces por segundo.
Si ese jugador se va, el siguiente toma el relevo solo.

---

## 1. Instalar Node.js (solo la primera vez)
1. Entra en **https://nodejs.org** y descarga la versión **LTS**.
2. Instálala con las opciones por defecto.
3. Abre una terminal (en Windows: *PowerShell*; en Mac: *Terminal*) y comprueba que funciona:
   ```
   node --version
   ```
   Tiene que salir un número igual o mayor que `v18`.

## 2. Instalar las dependencias (solo la primera vez)
En la terminal, entra en la carpeta `servidor` del juego y ejecuta `npm install`:
```
cd ruta/a/la-torre-de-los-cien-pisos/servidor
npm install
```
Esto descarga `express` y `socket.io` en `servidor/node_modules`.

## 3. Arrancar el servidor
```
npm start
```
Verás algo así:
```
  En este ordenador:   http://localhost:3000
  En tu red (Wi-Fi):   http://192.168.1.35:3000
```
Deja esa terminal abierta mientras jugáis. Para apagarlo, pulsa **Ctrl + C**.

## 4. Crear la sala
1. Abre **http://localhost:3000** en tu navegador. Ábrelo desde esa dirección, no haciendo doble clic en `index.html`.
2. Ya en el juego, pulsa **O**, o el botón de dos personas del HUD, o *Pausa → Jugar en línea*.
3. Pulsa **Crear sala**. Te saldrá el código (por ejemplo `K7MQP`) y un botón **Copiar enlace**.

## 5. Que tu amigo se una
**Si estáis en la misma Wi-Fi o red de casa:**
- Pásale la dirección *En tu red* que salió al arrancar, con el código: `http://192.168.1.35:3000/?sala=K7MQP`.
- Al abrirla entra solo en la sala. También puede abrir `http://192.168.1.35:3000`, pulsar **O** y escribir el código.
- Si no conecta, puede que el firewall de tu ordenador bloquee el puerto 3000: permite el acceso a Node.js
  cuando Windows lo pregunte, o añade una regla para el puerto 3000.

**Si estáis en casas distintas (por internet)**, hace falta que tu servidor sea accesible desde fuera. Opciones gratuitas:
- **Túnel rápido (lo más sencillo).** Con el servidor encendido, abre otra terminal y ejecuta una de estas:
  ```
  npx localtunnel --port 3000
  ```
  ```
  cloudflared tunnel --url http://localhost:3000
  ```
  La segunda requiere instalar antes `cloudflared`. Cualquiera de las dos te da una dirección pública
  (`https://algo.loca.lt` o `https://algo.trycloudflare.com`). **Los dos** abrís el juego desde esa dirección,
  creas la sala y le pasas el enlace. localtunnel puede mostrar una página de aviso la primera vez:
  basta con seguir sus instrucciones.
- **Alojarlo en internet.** Sube la carpeta del juego entera a un servicio con plan gratuito que admita
  Node.js y WebSockets, como Render, Railway, Fly.io o Glitch. Las condiciones gratuitas cambian a menudo,
  así que revísalas. Como comando de arranque pon `cd servidor && npm install && npm start`. El servidor usa
  el puerto que le dé el servicio (variable `PORT`).

> Si el juego y el servidor están en direcciones distintas, cambia la dirección en *Jugar en línea → Servidor*.

## 6. Probar con un amigo (lista rápida)
1. Tú: `npm start` y abrir el juego desde la dirección del servidor.
2. Tú: **O → Crear sala → Copiar enlace**, y se lo mandas.
3. Tu amigo abre el enlace y crea su personaje la primera vez.
4. Arriba a la derecha veréis **SALA K7MQP · 2/4**, y cada uno verá al otro con su nombre encima.
5. Entrad en la Torre. El que entra después aparece en **el mismo piso**, con los mismos monstruos.
   Cada uno recibe su propia experiencia y su propio botín.

## Problemas frecuentes
| Problema | Solución |
|---|---|
| «No se encuentra el servidor» | El servidor no está encendido, o has abierto el juego con doble clic. Abre `http://localhost:3000`. |
| Mi amigo no conecta en la misma Wi-Fi | Usad la IP de *En tu red* (no `localhost`) y revisa el firewall (puerto 3000). |
| «La sala está llena» | Ya hay 4 jugadores. |
| «No existe ninguna sala con ese código» | El código está mal escrito, o la sala se cerró porque salieron todos. |
| Se usa otro puerto | `PORT=4000 npm start` (Mac/Linux) o `$env:PORT=4000; npm start` (PowerShell). |
