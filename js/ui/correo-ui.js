/* =====================================================================
   VENTANA DEL BUZÓN
   ===================================================================== */
const CorreoUI = {
  seleccion: null,

  abrir() {
    const lista = Correo.lista();
    this.seleccion = lista.length ? (lista.find(c => !c.leida) || lista[0]).uid : null;
    if (this.seleccion) Correo.leer(this.seleccion);
    Ventana.abrir({ id: 'correo', titulo: 'Buzón', render: (c) => this.render(c) });
  },

  render(cuerpo) {
    const lista = Correo.lista();
    const c = lista.find(x => x.uid === this.seleccion);
    const fecha = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    const items = lista.map(x => `<button class="carta ${x.uid === this.seleccion ? 'activa' : ''} ${x.leida ? '' : 'nueva'}" data-uid="${x.uid}">
        <span class="carta-asunto">${x.leida ? '' : '● '}${UI.esc(x.asunto)}</span>
        <span class="carta-de">${UI.esc(x.remitente)} · ${fecha(x.fecha)} ${Correo.conAdjuntos(x) && !x.reclamada ? '📎' : ''}</span></button>`).join('');
    let contenido = '<p class="vacio-texto">No tienes cartas.</p>';
    if (c) {
      const a = c.adjuntos || {};
      const adj = [];
      if (a.oro) adj.push(`<span class="adjunto"><img src="${Pixel.iconosURL.moneda}">${a.oro} oro</span>`);
      for (const [id, n] of a.objetos || []) adj.push(`<span class="adjunto"><img src="${Items.icono(id)}">${CATALOGO[id].nombre}${n > 1 ? ' ×' + n : ''}</span>`);
      for (const it of a.instancias || []) adj.push(`<span class="adjunto"><img src="${Items.icono(it)}"><span class="r-texto-${it.rareza || 'comun'}">${UI.esc(Items.nombre(it))}</span></span>`);
      contenido = `<div class="carta-cabecera"><b>${UI.esc(c.asunto)}</b><span>De: ${UI.esc(c.remitente)}</span></div>
        <div class="carta-texto">${UI.esc(c.texto)}</div>
        ${adj.length ? `<div class="carta-adjuntos ${c.reclamada ? 'reclamados' : ''}"><span class="etiqueta">Adjuntos ${c.reclamada ? '(reclamados)' : ''}</span>${adj.join('')}</div>` : ''}
        <div class="detalle-botones">
          ${adj.length && !c.reclamada ? '<button class="boton boton-dorado" data-accion="reclamar">Reclamar</button>' : ''}
          <button class="boton boton-peligro" data-accion="borrar">Borrar</button>
        </div>`;
    }
    cuerpo.innerHTML = `<div class="correo-columnas">
        <div class="lista-cartas desplazable">${items || ''}</div>
        <div class="contenido-carta">${contenido}</div>
      </div>
      <div class="inv-pie"><span>${lista.length} cartas · ${Correo.noLeidas()} sin leer</span><button class="boton boton-mini" data-accion="todo">Reclamar todo</button></div>`;
    cuerpo.querySelectorAll('.carta').forEach(el => el.onclick = () => { this.seleccion = el.dataset.uid; Correo.leer(el.dataset.uid); Ventana.refrescar(); });
    UI.acciones(cuerpo, {
      reclamar: () => { Correo.reclamar(c.uid); Ventana.refrescar(); },
      borrar: () => { Correo.borrar(c.uid); if (!Correo.lista().find(x => x.uid === c.uid)) this.seleccion = (Correo.lista()[0] || {}).uid; Ventana.refrescar(); },
      todo: () => { Correo.reclamarTodo(); Ventana.refrescar(); }
    });
  }
};
