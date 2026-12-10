/* =====================================================================
   ARRANQUE
   1. Se muestra la pantalla de carga (ilustración animada).
   2. Se preparan los recursos paso a paso mientras avanza la barra.
   3. Primera vez → creación de personaje → Gremio.
      Con partida guardada → directamente al mundo, donde lo dejaste.
   ===================================================================== */
window.addEventListener('load', async () => {
  // Pantallas cuyo control principal es el dedo: interfaz táctil
  if (Util.esTactil()) document.body.classList.add('tactil');
  else document.body.classList.add('pc');
  PantallaCarga.mostrar();
  await PantallaCarga.cargar([
    ['Encendiendo las antorchas', async () => {
      // Fuentes pixel (si no hay internet, se sigue con la monoespaciada)
      if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, Util.esperar(2500)]);
    }],
    ['Desempolvando el arte', () => Atlas.cargar()],
    ['Pintando el mundo', () => { cargarPaleta(); Pixel.generarIconos(); MarcosPixel.generar(); }],
    ['Despertando a los monstruos', () => { for (const id of Object.keys(ENEMIGOS)) { Monstruos.sprite(id); Monstruos.sprite(id, { blanco: true }); } }],
    ['Ordenando el almacén', () => { for (const id of Object.keys(CATALOGO)) Items.lienzoIcono(id); }],
    ['Preparando controles', () => Entrada.iniciar()],
    ['Construyendo el Claro', () => { Juego.iniciar(); Mundo.obtenerMapa('claro'); }],
    ['Abriendo el Gremio', () => Mundo.obtenerMapa('gremio')]
  ]);
  Juego.arrancar();
  await PantallaCarga.ocultar();
  Actualizaciones.iniciar();      // comprueba cada minuto si se ha publicado una versión nueva
});
