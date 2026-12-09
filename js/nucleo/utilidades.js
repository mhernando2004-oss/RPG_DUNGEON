/* =====================================================================
   UTILIDADES
   Funciones de ayuda reutilizables y lectura de la paleta desde CSS.
   ===================================================================== */
const Util = {
  limitar: (v, min, max) => Math.max(min, Math.min(max, v)),
  /** 75 → "1:15" (duraciones en segundos) */
  formatearDuracion: (seg) => { seg = Math.max(0, Math.ceil(seg)); return Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0'); },
  /** Diferencia entre dos ángulos en el rango [-π, π] */
  difAngulo: (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
  interpolar: (a, b, t) => a + (b - a) * t,
  aleatorio: (min, max) => min + Math.random() * (max - min),
  aleatorioEntero: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
  elegir: (lista) => lista[Math.floor(Math.random() * lista.length)],
  distancia: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),

  /** Hash determinista para variar tiles sin aleatoriedad entre fotogramas */
  hash(x, y, semilla = 0) {
    let h = (x * 374761393 + y * 668265263 + semilla * 982451653) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967295;
  },

  /** Generador pseudoaleatorio con semilla (para colocar flores, árboles...) */
  crearAleatorio(semilla) {
    let s = semilla >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },

  rectsSeSolapan(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },
  puntoEnRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  },

  /* ---------------- Colores ---------------- */
  hexARgb(hex) {
    hex = hex.trim().replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const n = parseInt(hex, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  },
  rgbAHex({ r, g, b }) {
    const c = v => Util.limitar(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  },
  /** Mezcla dos colores hex: t=0 → a, t=1 → b */
  mezclar(a, b, t) {
    const A = Util.hexARgb(a), B = Util.hexARgb(b);
    return Util.rgbAHex({ r: A.r + (B.r - A.r) * t, g: A.g + (B.g - A.g) * t, b: A.b + (B.b - A.b) * t });
  },
  /** Oscurece (cantidad negativa) o aclara (positiva) un color */
  tono(hex, cantidad) {
    return cantidad < 0 ? Util.mezclar(hex, '#120c18', -cantidad) : Util.mezclar(hex, '#ffffff', cantidad);
  },
  rgba(hex, alfa) {
    const { r, g, b } = Util.hexARgb(hex);
    return `rgba(${r},${g},${b},${alfa})`;
  },

  crearCanvas(ancho, alto) {
    const c = document.createElement('canvas');
    c.width = ancho; c.height = alto;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  },

  /** Reemplaza {clave} en textos de diálogo con datos de la partida */
  rellenarTexto(texto, valores) {
    return texto.replace(/\{(\w+)\}/g, (m, clave) => (valores[clave] !== undefined ? valores[clave] : m));
  },

  formatearHora(hora) {
    const h = Math.floor(hora) % 24;
    const m = Math.floor((hora % 1) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  },

  /**
   * ¿Se juega con el dedo? Solo si el control principal es táctil y NO hay
   * ratón ni panel táctil (un portátil con pantalla táctil cuenta como PC).
   */
  esTactil() {
    return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  },

  esperar: (ms) => new Promise(r => setTimeout(r, ms)),

  /** Fecha local 'AAAA-MM-DD' (para recompensas y misiones diarias) */
  fechaHoy() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },

  copiaProfunda: (obj) => JSON.parse(JSON.stringify(obj))
};

/* =====================================================================
   PALETA DEL MUNDO
   Se lee de las variables CSS --mundo-* (ver style.css).
   P.hierbaOscura ← --mundo-hierba-oscura
   ===================================================================== */
const P = {};
const CLAVES_PALETA = [
  'contorno', 'sombra',
  'hierba', 'hierba-oscura', 'hierba-clara',
  'tierra', 'tierra-oscura', 'tierra-clara',
  'nieve', 'nieve-sombra',
  'bosque', 'bosque-oscuro', 'bosque-claro',
  'piedra', 'piedra-oscura', 'piedra-clara',
  'madera', 'madera-oscura', 'madera-clara',
  'teja', 'teja-oscura', 'teja-clara',
  'agua', 'agua-oscura', 'agua-clara',
  'fuego', 'fuego-claro', 'fuego-oscuro',
  'flor-1', 'flor-2', 'flor-3',
  'suelo', 'suelo-oscuro', 'suelo-claro',
  'pared', 'pared-oscura', 'techo',
  'alfombra', 'alfombra-borde',
  'dorado', 'azul-buzon', 'morado', 'noche', 'luz'
];
function cargarPaleta() {
  const estilo = getComputedStyle(document.documentElement);
  for (const clave of CLAVES_PALETA) {
    const nombre = clave.replace(/-(\w)/g, (m, l) => l.toUpperCase());
    P[nombre] = estilo.getPropertyValue('--mundo-' + clave).trim() || '#ff00ff';
  }
}
