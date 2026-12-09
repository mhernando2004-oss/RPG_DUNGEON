/* =====================================================================
   NOTIFICACIONES FLOTANTES
   Notificaciones.mostrar('+50 oro', 'oro')
   Tipos: info | oro | exito | aviso | bloqueo | especial
   ===================================================================== */
const Notificaciones = {
  mostrar(texto, tipo = 'info') {
    const caja = document.getElementById('notificaciones');
    const el = document.createElement('div');
    el.className = 'notificacion ' + tipo;
    el.textContent = texto;
    caja.appendChild(el);
    // Máximo 5 a la vez
    while (caja.children.length > 5) caja.firstChild.remove();
    setTimeout(() => el.remove(), 2900);
  }
};
