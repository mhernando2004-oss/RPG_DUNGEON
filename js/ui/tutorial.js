/* =====================================================================
   TUTORIAL
   Los 20 pisos de la Torre son el tutorial del juego. Aquí se avisa
   de ello al empezar (ventana de bienvenida con los controles), al
   entrar en la Torre y al derrotar al guardián del piso 20.
   ===================================================================== */
const Tutorial = {
  /** Ventana de bienvenida justo después del registro (solo una vez) */
  bienvenida() {
    const d = Juego.datos;
    if (!d || d.flags.tutorialVisto) return;
    d.flags.tutorialVisto = true;
    Juego.guardar(true);
    Ventana.abrir({
      id: 'tutorial', titulo: 'Esto es el TUTORIAL',
      render: (c) => {
        c.innerHTML = `
          <div class="tutorial-panel">
            <div class="tutorial-banda">TUTORIAL · LA TORRE · PISOS 1 – 20</div>
            <p>Toda la <b>Torre (20 pisos)</b> es el tutorial: el Gremio la usa para entrenar a los novatos.
            En el piso 10 espera el <b>Caballero sin Rostro</b> y en el 20 el <b>Señor de las Cenizas</b>.
            Al vencerlo se enciende una <b>hoguera</b> que abre el <b>mapa del mundo</b>: desde ahí viajarás a la
            zona principal y empezará la aventura de verdad, un mundo abierto por zonas.</p>
            <p class="tutorial-aviso">Ojo: aunque sea un tutorial, es <b>muy difícil</b>. Los monstruos pegan fuerte, subir de nivel cuesta
            y el buen equipo escasea. Equípate bien, aprende tus habilidades y no entres sin pociones.</p>
            <div class="tutorial-controles">
              <div><b>WASD</b> moverse</div><div><b>Clic / Espacio</b> atacar (apunta con el ratón)</div>
              <div><b>Shift / clic derecho</b> esquivar</div><div><b>1 – 4</b> habilidades</div>
              <div><b>Q / R</b> poción de vida / maná</div><div><b>F / G</b> bomba / antídoto</div>
              <div><b>E</b> hablar, abrir, entrar</div><div><b>I · C · K</b> inventario, personaje, habilidades</div>
              <div><b>N</b> mascotas</div><div><b>O</b> mundo en línea</div>
            </div>
            <div class="red-pie"><button class="boton boton-dorado" data-accion="cerrar">¡Entendido!</button></div>
          </div>`;
        UI.acciones(c, { cerrar: () => Ventana.cerrar() });
      }
    });
  },

  alEntrarPiso(piso) {
    if (piso === 10) { HUD.anuncio('Mitad del TUTORIAL: el Caballero sin Rostro te espera.', '#b9a3ff'); return; }
    if (piso === 1) HUD.anuncio('TUTORIAL · Piso 1 de 20. Al final te espera la hoguera que abre el mundo.', '#e2ba5e');
    else if (piso === TORRE.pisosTutorial) HUD.anuncio('Último piso del TUTORIAL: el guardián te espera.', '#b9a3ff');
  },

  completado() {
    const d = Juego.datos;
    if (d.flags.tutorialCompletado) return;
    d.flags.tutorialCompletado = true;
    setTimeout(() => {
      HUD.anuncio('¡TUTORIAL COMPLETADO! El mundo exterior te espera.', '#e2ba5e');
      Notificaciones.mostrar('Has superado el tutorial (pisos 1-20). Usa la hoguera para viajar.', 'especial');
      HUD.actualizar();
    }, 2500);
  }
};
