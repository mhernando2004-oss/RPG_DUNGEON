/* =====================================================================
   ACCIONES DE DIÁLOGO E INTERACCIÓN
   Los diálogos (datos/dialogos.js) y los objetos del mapa pueden
   ejecutar acciones por nombre.
   Para añadir una acción nueva: ACCIONES.nombre = (param, contexto) => {...}
   CONDICIONES: deciden si una opción de diálogo se muestra.
   ===================================================================== */
const ACCIONES = {
  /** Fin de la escena de registro: licencia de rango F */
  registroCompleto() {
    Juego.datos.flags.registrado = true;
    Juego.guardar(true);
    return Paneles.mostrarTarjetaRango().then(() => {
      HUD.mostrar();
      Notificaciones.mostrar('¡Te has unido al Gremio de Aventureros!', 'especial');
      Correo.enviarPlantilla('bienvenida');
      Correo.comprobarDiaria();
      Misiones.comprobarDiarias();
      setTimeout(() => Notificaciones.mostrar('Habla con Mirella para recibir tu primera misión', 'info'), 1200);
      Logros.programar();
    });
  },

  /** Mensaje para cosas aún no disponibles */
  proximamente(param) {
    Notificaciones.mostrar('🔒 ' + (param || 'Disponible próximamente'), 'bloqueo');
  },

  /* ------------------------- Servicios del Claro ------------------------- */
  abrirTienda(param) { TiendaUI.abrir(param || 'mercader'); },
  abrirBanco() { BancoUI.abrir(); },
  abrirCorreo() { CorreoUI.abrir(); },
  abrirForja() { ForjaUI.abrir(); },
  abrirEntrenador() { HabilidadesUI.abrir(true); },
  abrirTablon() { TablonUI.abrir(); },

  /** Posada: recupera vida y maná a cambio de oro y avanza el reloj */
  descansar() {
    const j = Juego.datos.jugador;
    const t = Stats.total(j);
    if (j.vida >= t.vida && j.mana >= t.mana) {
      Notificaciones.mostrar('Ya estás en plena forma', 'info');
      return;
    }
    if (!Inventario.pagar(CONFIG.PRECIO_POSADA)) return;
    return Paneles.fundido(async () => {
      j.vida = t.vida;
      j.mana = t.mana;
      const m = Juego.datos.mundo;
      if (m.hora >= 18 || m.hora < 6) { if (m.hora >= 18) m.dia++; m.hora = 7.5; }
      else m.hora = Math.min(m.hora + 4, 23.9);
      await Util.esperar(700);
    }).then(() => {
      HUD.actualizar();
      Notificaciones.mostrar('-' + CONFIG.PRECIO_POSADA + ' oro', 'oro');
      Notificaciones.mostrar('Vida y maná recuperados', 'exito');
      Audio.sonido('curar');
      Eventos.emitir('posada');
      Juego.guardar(true);
    });
  },

  /** Hoguera: recupera un poco de vida */
  calentarse() {
    const j = Juego.datos.jugador;
    const t = Stats.total(j);
    const antes = j.vida;
    j.vida = Math.min(t.vida, j.vida + Math.ceil(t.vida * 0.1));
    HUD.actualizar();
    Notificaciones.mostrar(j.vida > antes ? '+' + (j.vida - antes) + ' vida' : 'Te reconforta el calor', 'exito');
  },

  /* ------------------------- Torre ------------------------- */
  menuTorre() { return Dialogo.abrir('entradaTorre'); },

  entrarTorre(param) {
    const piso = param === 'continuar' ? Juego.valoresTexto().pisoContinuar : 1;
    return Torre.entrar(piso);
  },

  abrirCofre(param, contexto) { return Torre.abrirCofre(contexto.objeto); },

  /* ------------------------- Misiones ------------------------- */
  aceptarMision(id) { Misiones.aceptar(id); },
  entregarMision(id) { Misiones.entregar(id); }
};

const CONDICIONES = {
  puedeContinuarTorre: () => Juego.datos.records.pisoMaximo > 1
};

function ejecutarAccion(nombre, param, contexto) {
  const fn = ACCIONES[nombre];
  if (!fn) { console.warn('Acción desconocida:', nombre); return Promise.resolve(); }
  return Promise.resolve(fn(param, contexto || {}));
}
