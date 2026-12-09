/* =====================================================================
   DATOS: TIPOS DE TILE
   Cada carácter de las matrices de mapas.js corresponde a un tile.
   - tipo: nombre de la función de dibujo en graficos/tiles.js
   - solido: bloquea el paso
   - minimapa: clave de la paleta P para pintarlo en el minimapa
   ===================================================================== */
const TILES = {
  '.': { tipo: 'hierba',   solido: false, minimapa: 'hierba' },
  ',': { tipo: 'flores',   solido: false, minimapa: 'hierba' },
  ':': { tipo: 'camino',   solido: false, minimapa: 'tierra' },
  's': { tipo: 'losas',    solido: false, minimapa: 'piedraClara' },
  'r': { tipo: 'arena',    solido: false, minimapa: 'tierraOscura' },
  '~': { tipo: 'agua',     solido: true,  minimapa: 'agua' },
  'T': { tipo: 'bosque',   solido: true,  minimapa: 'bosqueOscuro' },
  '#': { tipo: 'roca',     solido: true,  minimapa: 'piedra' },
  'F': { tipo: 'valla',    solido: true,  minimapa: 'madera' },

  // Interiores
  'W': { tipo: 'pared',    solido: true,  minimapa: 'techo' },
  '_': { tipo: 'suelo',    solido: false, minimapa: 'suelo' },
  '=': { tipo: 'alfombra', solido: false, minimapa: 'alfombra' },
  'D': { tipo: 'salida',   solido: false, minimapa: 'dorado' },

  // Torre (los colores salen del tema del piso, ver datos/torre.js)
  'M': { tipo: 'muro',     solido: true,  minimapa: 'techo' },
  'b': { tipo: 'baldosa',  solido: false, minimapa: 'piedraOscura' },
  'h': { tipo: 'abismo',   solido: true,  minimapa: 'contorno' }
};

/** Tiles que se consideran "camino" para fundir los bordes con la hierba */
const TILES_CAMINO = new Set([':', 's', 'r']);
