/* =====================================================================
   CONFIGURACIÓN GENERAL
   Constantes que afectan a todo el juego. Cambiar aquí, no en la lógica.
   ===================================================================== */
const CONFIG = {
  TILE: 16,                         // tamaño de un tile en píxeles "lógicos"
  VERSION_JUEGO: '1.3.2',            // se muestra en la pantalla de carga (y debe coincidir con NOVEDADES[0] y version.json)
  CLAVE_GUARDADO: 'torreCienPisos.partida',
  VERSION_GUARDADO: 1,

  VELOCIDAD_JUGADOR: 72,            // píxeles por segundo
  VELOCIDAD_NPC: 28,
  FPS_ANIMACION_CAMINAR: 8,         // fotogramas de caminar por segundo

  DURACION_HORA: 20,                // segundos reales que dura una hora del juego (día completo = 8 min)
  HORA_INICIAL: 9,
  AUTOGUARDADO_CADA: 30,            // segundos

  ALCANCE_INTERACCION: 12,          // distancia extra para poder interactuar
  ESCARCHA: true,                   // nieve en copas y tejados (estética de la imagen de referencia)

  VELOCIDAD_TEXTO: 45,              // caracteres por segundo del efecto máquina de escribir
  ORO_INICIAL: 50,
  PRECIO_POSADA: 10,
  PRECIO_HABITACION: 600,   // habitación propia en la posada (pago único)

  // Tamaño aproximado de la vista en píxeles del mundo (define el zoom).
  // Más grande = personajes más pequeños y más entorno a la vista.
  VISTA_ANCHO: 600,
  VISTA_ALTO: 360
};
