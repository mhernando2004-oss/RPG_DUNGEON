/* =====================================================================
   DATOS: OBJETOS (equipo, consumibles, materiales y gemas)
   ---------------------------------------------------------------------
   Cada entrada de CATALOGO es la "plantilla" de un objeto. Los objetos
   del inventario son instancias: { uid, base, rareza, mejora, gemas,
   bonus, bloqueado, cantidad }.
   - tipo:  arma | casco | armadura | guantes | botas | anillo | amuleto
            consumible | material | gema | mision
   - stats: estadísticas base (se multiplican por la rareza y la mejora)
   - clases: solo para armas (quién puede usarlas)
   - set: id de SETS (bonificación al llevar varias piezas)
   - icono + colores: icono de datos/iconos-items.js y sus colores
   - apariencia: color con el que se ve en el personaje (arma/armadura)
   ===================================================================== */

/** Rarezas: multiplicador de estadísticas, nº de bonificaciones aleatorias,
    huecos para gemas y probabilidad (en %) al forjar o al soltar botín */
const RAREZAS = [
  { id: 'comun',      nombre: 'Común',      mult: 1.00, bonus: 0, huecos: 0, prob: 64 },
  { id: 'pococomun',  nombre: 'Poco común', mult: 1.15, bonus: 1, huecos: 0, prob: 25 },
  { id: 'raro',       nombre: 'Raro',       mult: 1.32, bonus: 2, huecos: 1, prob: 8 },
  { id: 'epico',      nombre: 'Épico',      mult: 1.55, bonus: 3, huecos: 1, prob: 2.4 },
  { id: 'legendario', nombre: 'Legendario', mult: 1.80, bonus: 4, huecos: 2, prob: 0.5 },
  { id: 'mitico',     nombre: 'Mítico',     mult: 2.10, bonus: 5, huecos: 3, prob: 0.08 }
];

/** Economía y peso del equipo (dificultad) */
const ECONOMIA = {
  MULT_EQUIPO: 1.8,        // las estadísticas del equipo cuentan casi el doble: equiparse bien es clave
  MULT_PRECIO_COMPRA: 2.5, // todo cuesta mucho más en las tiendas
  MULT_FORJA_ORO: 2.5,     // forjar cuesta más oro...
  MULT_FORJA_MATERIALES: 2,//  ...y el doble de materiales
  MULT_BOTIN: 0.55,        // los monstruos sueltan menos objetos
  PROB_EQUIPO: 0.035,      // probabilidad base de soltar una pieza de equipo
  MULT_ORO: 0.6            // y menos oro
};

/** Color de cada rareza (marcos, brillos y botín en el suelo) */
const COLOR_RAREZA = {
  comun: '#a3a8b0', pococomun: '#5fc25a', raro: '#4d9be6', epico: '#a65fe0', legendario: '#f2c14e', mitico: '#ff5a64'
};

/** Bonificaciones aleatorias posibles (valor a nivel 1; crece con el nivel del objeto) */
const BONUS_ALEATORIOS = [
  { stat: 'vida', min: 6, max: 14 },
  { stat: 'mana', min: 5, max: 12 },
  { stat: 'ataque', min: 1, max: 3 },
  { stat: 'defensa', min: 1, max: 3 },
  { stat: 'velocidad', min: 1, max: 2 },
  { stat: 'critico', min: 1, max: 3 }
];

/** Huecos de equipo, en el orden en que se muestran */
const HUECOS_EQUIPO = [
  { id: 'arma', nombre: 'Arma', icono: 'espada' },
  { id: 'casco', nombre: 'Casco', icono: 'casco' },
  { id: 'armadura', nombre: 'Armadura', icono: 'armadura' },
  { id: 'guantes', nombre: 'Guantes', icono: 'guantes' },
  { id: 'botas', nombre: 'Botas', icono: 'botas' },
  { id: 'anillo', nombre: 'Anillo', icono: 'anillo' },
  { id: 'amuleto', nombre: 'Amuleto', icono: 'amuleto' }
];

const NOMBRES_TIPO = {
  arma: 'Arma', casco: 'Casco', armadura: 'Armadura', guantes: 'Guantes', botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
  consumible: 'Consumible', material: 'Material', gema: 'Gema', mision: 'Objeto de misión'
};

/** Sets: bonificación según cuántas piezas lleves puestas */
const SETS = {
  cazador:  { nombre: 'Set del Cazador',         bonos: { 2: { vida: 20 }, 4: { velocidad: 3, critico: 4 } } },
  hierro:   { nombre: 'Set de la Guardia de Hierro', bonos: { 2: { defensa: 4 }, 4: { vida: 50, defensa: 6 } } },
  abismo:   { nombre: 'Set de la Sombra del Abismo', bonos: { 2: { ataque: 6 }, 4: { critico: 7, velocidad: 5 } } },
  sinrostro:{ nombre: 'Set del Caballero sin Rostro', bonos: { 2: { ataque: 10 }, 3: { defensa: 8 }, 4: { vida: 90, critico: 5 } } }
};

const COL = {
  hierro: { p: '#c9ccd6', P: '#7d8194' }, acero: { p: '#dfe6f0', P: '#8b97ad' }, plata: { p: '#eef2ff', P: '#9aa6c8' },
  runa: { p: '#9fe3ff', P: '#3f7fb0' }, sombra: { p: '#a385d6', P: '#4a3270' }, madera: { p: '#c08a52', P: '#7a5230' },
  cuero: { p: '#a8703e', P: '#6b4423' }, tela: { p: '#d9cfae', P: '#9a8d68' }, oro: { p: '#f2c14e', P: '#a87a22' },
  vacio: { p: '#5a4a80', P: '#251a3a' }
};

const CATALOGO = {
  /* ======================= ARMAS: GUERRERO ======================= */
  espada_madera:  { nombre: 'Espada de entrenamiento', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 1, stats: { ataque: 4 }, precio: 20, icono: 'espada', colores: COL.madera, apariencia: '#c08a52', desc: 'Madera dura del gremio. Mejor que nada.' },
  espada_hierro:  { nombre: 'Espada de hierro', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 1, stats: { ataque: 8 }, precio: 90, icono: 'espada', colores: COL.hierro, apariencia: '#c9ccd6' },
  espada_acero:   { nombre: 'Espada de acero', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 4, stats: { ataque: 14 }, precio: 260, icono: 'espada', colores: COL.acero, apariencia: '#dfe6f0' },
  espada_plata:   { nombre: 'Espada de plata', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 7, stats: { ataque: 21, critico: 2 }, precio: 560, icono: 'espada', colores: COL.plata, apariencia: '#eef2ff' },
  espada_runica:  { nombre: 'Espada rúnica', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 9, stats: { ataque: 28, vida: 30 }, precio: 900, icono: 'espada', colores: COL.runa, apariencia: '#9fe3ff', desc: 'Las runas brillan cuando hay monstruos cerca.' },
  espada_vacio:   { nombre: 'Hoja del Vacío', tipo: 'arma', subtipo: 'espada', clases: ['guerrero'], nivel: 10, stats: { ataque: 34, critico: 4 }, precio: 1400, icono: 'espada', colores: COL.vacio, apariencia: '#7d5cff', set: 'sinrostro', desc: 'La espada del Caballero sin Rostro. Pesa como una culpa.' },

  /* ======================= ARMAS: MAGO ======================= */
  baston_aprendiz:{ nombre: 'Bastón de aprendiz', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 1, stats: { ataque: 5, mana: 10 }, precio: 20, icono: 'baston', colores: { ...COL.madera, s: '#8fe0ff' }, apariencia: '#8fe0ff' },
  baston_roble:   { nombre: 'Bastón de roble', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 1, stats: { ataque: 9, mana: 15 }, precio: 95, icono: 'baston', colores: { ...COL.madera, s: '#7dffa0' }, apariencia: '#7dffa0' },
  baston_cristal: { nombre: 'Bastón de cristal', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 4, stats: { ataque: 15, mana: 25 }, precio: 270, icono: 'baston', colores: { p: '#b7c3d6', P: '#6f7d96', s: '#c4f0ff' }, apariencia: '#c4f0ff' },
  baston_lunar:   { nombre: 'Bastón lunar', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 7, stats: { ataque: 22, mana: 35 }, precio: 580, icono: 'baston', colores: { p: '#d8d3f0', P: '#7a72a8', s: '#fff3c4' }, apariencia: '#fff3c4' },
  baston_arcano:  { nombre: 'Bastón arcano', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 9, stats: { ataque: 29, mana: 50 }, precio: 920, icono: 'baston', colores: { p: '#7a4fa8', P: '#3a2455', s: '#ff7df0' }, apariencia: '#ff7df0' },
  baston_vacio:   { nombre: 'Cetro del Vacío', tipo: 'arma', subtipo: 'baston', clases: ['mago'], nivel: 10, stats: { ataque: 35, mana: 60 }, precio: 1400, icono: 'baston', colores: { ...COL.vacio, s: '#b9a3ff' }, apariencia: '#7d5cff', set: 'sinrostro' },

  /* ======================= ARMAS: PÍCARO ======================= */
  daga_oxidada:   { nombre: 'Daga oxidada', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 1, stats: { ataque: 4, critico: 2 }, precio: 20, icono: 'daga', colores: { p: '#c49a72', P: '#7a5a3a' }, apariencia: '#c49a72' },
  daga_hierro:    { nombre: 'Daga de hierro', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 1, stats: { ataque: 7, critico: 3 }, precio: 90, icono: 'daga', colores: COL.hierro, apariencia: '#c9ccd6' },
  daga_acero:     { nombre: 'Daga de acero', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 4, stats: { ataque: 12, critico: 5 }, precio: 260, icono: 'daga', colores: COL.acero, apariencia: '#dfe6f0' },
  daga_sombria:   { nombre: 'Daga sombría', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 7, stats: { ataque: 18, critico: 8 }, precio: 560, icono: 'daga', colores: COL.sombra, apariencia: '#a385d6', set: 'abismo' },
  daga_colmillo:  { nombre: 'Colmillo de lobo', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 9, stats: { ataque: 24, critico: 10 }, precio: 900, icono: 'daga', colores: { p: '#f1ead8', P: '#a89a78' }, apariencia: '#f1ead8' },
  daga_vacio:     { nombre: 'Susurro del Vacío', tipo: 'arma', subtipo: 'daga', clases: ['picaro'], nivel: 10, stats: { ataque: 30, critico: 12 }, precio: 1400, icono: 'daga', colores: COL.vacio, apariencia: '#7d5cff', set: 'sinrostro' },

  /* ======================= ARMAS: ARQUERO ======================= */
  arco_corto:     { nombre: 'Arco corto', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 1, stats: { ataque: 5, critico: 1 }, precio: 20, icono: 'arco', colores: { ...COL.madera, s: '#e8e2cc' }, apariencia: '#c08a52', desc: 'El arco de prácticas del gremio. Tira un poco a la izquierda.' },
  arco_cazador:   { nombre: 'Arco de cazador', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 1, stats: { ataque: 8, critico: 2 }, precio: 95, icono: 'arco', colores: { p: '#a8703e', P: '#6b4423', s: '#f4f1e8' }, apariencia: '#a8703e' },
  arco_compuesto: { nombre: 'Arco compuesto', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 4, stats: { ataque: 14, critico: 3 }, precio: 270, icono: 'arco', colores: { p: '#c9ccd6', P: '#6b4423', s: '#f4f1e8' }, apariencia: '#c9ccd6' },
  arco_elfico:    { nombre: 'Arco élfico', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 7, stats: { ataque: 20, critico: 6 }, precio: 570, icono: 'arco', colores: { p: '#7dd36a', P: '#2f8a4a', s: '#fff3c4' }, apariencia: '#7dd36a', set: 'cazador' },
  arco_runico:    { nombre: 'Arco rúnico', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 9, stats: { ataque: 27, critico: 7 }, precio: 910, icono: 'arco', colores: { ...COL.runa, s: '#c4f0ff' }, apariencia: '#9fe3ff', desc: 'Las flechas dejan una estela de luz azul.' },
  arco_vacio:     { nombre: 'Lamento del Vacío', tipo: 'arma', subtipo: 'arco', clases: ['arquero'], nivel: 10, stats: { ataque: 33, critico: 9 }, precio: 1400, icono: 'arco', colores: { ...COL.vacio, s: '#b9a3ff' }, apariencia: '#7d5cff', set: 'sinrostro' },

  /* ======================= ARMADURAS ======================= */
  tunica_novato:  { nombre: 'Túnica de novato', tipo: 'armadura', material: 'tela', nivel: 1, stats: { defensa: 3, vida: 10 }, precio: 15, icono: 'armadura', colores: COL.tela, apariencia: null, desc: 'Uniforme de los aspirantes del gremio.' },
  // Set del Cazador (cuero)
  casco_cuero:    { nombre: 'Capucha de cazador', tipo: 'casco', nivel: 1, stats: { defensa: 2, critico: 1 }, precio: 60, icono: 'casco', colores: COL.cuero, set: 'cazador' },
  armadura_cuero: { nombre: 'Chaleco de cazador', tipo: 'armadura', material: 'cuero', nivel: 1, stats: { defensa: 5, vida: 15 }, precio: 110, icono: 'armadura', colores: COL.cuero, apariencia: '#8a5a34', set: 'cazador' },
  guantes_cuero:  { nombre: 'Guantes de cazador', tipo: 'guantes', nivel: 1, stats: { ataque: 2, defensa: 1 }, precio: 55, icono: 'guantes', colores: COL.cuero, set: 'cazador' },
  botas_cuero:    { nombre: 'Botas de cazador', tipo: 'botas', nivel: 1, stats: { defensa: 1, velocidad: 2 }, precio: 55, icono: 'botas', colores: COL.cuero, set: 'cazador' },
  // Set de la Guardia de Hierro (placas)
  casco_hierro:   { nombre: 'Yelmo de la guardia', tipo: 'casco', nivel: 4, stats: { defensa: 5, vida: 15 }, precio: 210, icono: 'casco', colores: COL.hierro, set: 'hierro' },
  armadura_hierro:{ nombre: 'Coraza de la guardia', tipo: 'armadura', material: 'placas', nivel: 4, stats: { defensa: 10, vida: 30 }, precio: 340, icono: 'armadura', colores: COL.hierro, apariencia: '#9aa0b4', set: 'hierro' },
  guantes_hierro: { nombre: 'Guanteletes de la guardia', tipo: 'guantes', nivel: 4, stats: { ataque: 3, defensa: 4 }, precio: 190, icono: 'guantes', colores: COL.hierro, set: 'hierro' },
  botas_hierro:   { nombre: 'Grebas de la guardia', tipo: 'botas', nivel: 4, stats: { defensa: 4, velocidad: 1 }, precio: 190, icono: 'botas', colores: COL.hierro, set: 'hierro' },
  // Set de la Sombra del Abismo
  casco_abismo:   { nombre: 'Máscara del abismo', tipo: 'casco', nivel: 7, stats: { defensa: 6, critico: 3 }, precio: 420, icono: 'casco', colores: COL.sombra, set: 'abismo' },
  armadura_abismo:{ nombre: 'Manto del abismo', tipo: 'armadura', material: 'cuero', nivel: 7, stats: { defensa: 13, vida: 45 }, precio: 620, icono: 'armadura', colores: COL.sombra, apariencia: '#4a3270', set: 'abismo' },
  guantes_abismo: { nombre: 'Garras del abismo', tipo: 'guantes', nivel: 7, stats: { ataque: 6, critico: 2 }, precio: 400, icono: 'guantes', colores: COL.sombra, set: 'abismo' },
  botas_abismo:   { nombre: 'Pasos del abismo', tipo: 'botas', nivel: 7, stats: { defensa: 5, velocidad: 3 }, precio: 400, icono: 'botas', colores: COL.sombra, set: 'abismo' },
  // Set del Caballero sin Rostro (botín del jefe del piso 10)
  casco_sinrostro:   { nombre: 'Yelmo sin rostro', tipo: 'casco', nivel: 10, stats: { defensa: 9, vida: 40 }, precio: 900, icono: 'casco', colores: COL.vacio, set: 'sinrostro' },
  armadura_sinrostro:{ nombre: 'Coraza sin rostro', tipo: 'armadura', material: 'placas', nivel: 10, stats: { defensa: 18, vida: 70 }, precio: 1300, icono: 'armadura', colores: COL.vacio, apariencia: '#3a2d5c', set: 'sinrostro' },

  /* ======================= ACCESORIOS ======================= */
  anillo_cobre:   { nombre: 'Anillo de cobre', tipo: 'anillo', nivel: 1, stats: { critico: 2 }, precio: 70, icono: 'anillo', colores: { p: '#e08a4a', P: '#9a5428', s: '#ffe39a' } },
  anillo_plata:   { nombre: 'Anillo de plata', tipo: 'anillo', nivel: 4, stats: { ataque: 4, critico: 3 }, precio: 240, icono: 'anillo', colores: { p: '#e6eaf5', P: '#8f98b0', s: '#8fd3ff' } },
  anillo_rubi:    { nombre: 'Anillo de rubí', tipo: 'anillo', nivel: 7, stats: { ataque: 8, critico: 4 }, precio: 520, icono: 'anillo', colores: { p: '#f2c14e', P: '#a87a22', s: '#e8413c' } },
  amuleto_madera: { nombre: 'Amuleto de madera', tipo: 'amuleto', nivel: 1, stats: { vida: 15 }, precio: 60, icono: 'amuleto', colores: { p: '#c08a52', P: '#7a5230', s: '#7dffa0' } },
  amuleto_luna:   { nombre: 'Amuleto lunar', tipo: 'amuleto', nivel: 5, stats: { mana: 30, defensa: 2 }, precio: 300, icono: 'amuleto', colores: { p: '#e6eaf5', P: '#8f98b0', s: '#fff3c4' } },
  amuleto_guardian:{ nombre: 'Amuleto del guardián', tipo: 'amuleto', nivel: 9, stats: { vida: 60, defensa: 4 }, precio: 700, icono: 'amuleto', colores: { p: '#f2c14e', P: '#a87a22', s: '#7d5cff' } },

  /* ======================= CONSUMIBLES ======================= */
  pocion_pequena: { nombre: 'Poción pequeña', tipo: 'consumible', precio: 25, icono: 'pocion', colores: { p: '#e0484f', P: '#8f2430' }, efecto: { curar: 60 }, desc: 'Recupera 60 de vida.' },
  pocion:         { nombre: 'Poción', tipo: 'consumible', precio: 70, icono: 'pocion', colores: { p: '#ff6b7a', P: '#b0283a' }, efecto: { curar: 160 }, desc: 'Recupera 160 de vida.' },
  pocion_mana:    { nombre: 'Poción de maná', tipo: 'consumible', precio: 40, icono: 'pocion', colores: { p: '#5b9cf0', P: '#2f5aa8' }, efecto: { mana: 50 }, desc: 'Recupera 50 de maná.' },
  huevo_slimito:    { nombre: 'Huevo de Slimito', tipo: 'consumible', precio: 600, icono: 'huevo', colores: { p: '#bfffa0', P: '#3f8a3a', s: '#6fd36a' }, efecto: { mascota: 'slimito' }, desc: 'Úsalo para conseguir la mascota Slimito: +vida, +defensa y te cura en combate.' },
  huevo_buho:       { nombre: 'Huevo de Búho', tipo: 'consumible', precio: 1000, icono: 'huevo', colores: { p: '#ecdcaa', P: '#9c6538', s: '#5c3820' }, efecto: { mascota: 'buho' }, desc: 'Úsalo para conseguir la mascota Búho sabio: lanza plumas y te devuelve maná.' },
  huevo_lobezno:    { nombre: 'Huevo de Lobezno', tipo: 'consumible', precio: 400, icono: 'huevo', colores: { p: '#d4d8e2', P: '#5d6270', s: '#9aa0ad' }, efecto: { mascota: 'lobezno' }, desc: 'Muy raro. Úsalo para conseguir la mascota Lobezno: +ataque y muerde a los monstruos.' },
  huevo_dragoncito: { nombre: 'Huevo de Dragoncito', tipo: 'consumible', precio: 2500, icono: 'huevo', colores: { p: '#f2c14e', P: '#8f2430', s: '#e0484f' }, efecto: { mascota: 'dragoncito' }, desc: 'Legendario. Úsalo para conseguir la mascota Dragoncito: escupe fuego.' },
  antidoto:       { nombre: 'Antídoto', tipo: 'consumible', precio: 30, icono: 'pocion', colores: { p: '#7dffa0', P: '#2f8a4a' }, efecto: { limpiar: true, curar: 20 }, desc: 'Cura veneno, quemadura y sangrado.' },
  bomba_fuego:    { nombre: 'Bomba de fuego', tipo: 'consumible', precio: 60, icono: 'bomba', colores: { p: '#3b3d4c', P: '#1b1d2b', s: '#f08a24' }, efecto: { dano: 45, estado: 'quemadura', todos: true }, desc: 'Lánzala hacia donde apuntes: explota y quema a los monstruos. Solo en la Torre.' },
  elixir_fuerza:  { nombre: 'Elixir de fuerza', tipo: 'consumible', precio: 120, icono: 'elixir', colores: { p: '#f08a24', P: '#a8481c' }, efecto: { buff: { id: 'fuerza', nombre: 'Fuerza', stats: { ataque: 8 }, segundos: 180 } }, desc: '+8 ataque durante 3 minutos.' },
  elixir_hierro:  { nombre: 'Elixir de hierro', tipo: 'consumible', precio: 120, icono: 'elixir', colores: { p: '#b9bcc8', P: '#6b6e80' }, efecto: { buff: { id: 'hierro', nombre: 'Piel de hierro', stats: { defensa: 8 }, segundos: 180 } }, desc: '+8 defensa durante 3 minutos.' },
  elixir_rapidez: { nombre: 'Elixir de rapidez', tipo: 'consumible', precio: 110, icono: 'elixir', colores: { p: '#7dffe0', P: '#2f8a7a' }, efecto: { buff: { id: 'rapidez', nombre: 'Rapidez', stats: { velocidad: 5 }, segundos: 180 } }, desc: '+5 velocidad durante 3 minutos.' },
  elixir_suerte:  { nombre: 'Elixir de la suerte', tipo: 'consumible', precio: 150, icono: 'elixir', colores: { p: '#f2c14e', P: '#a87a22' }, efecto: { buff: { id: 'suerte', nombre: 'Suerte', stats: { critico: 10 }, segundos: 240, botin: 1.5 } }, desc: '+10% crítico y más botín durante 4 minutos.' },
  pergamino_retorno:{ nombre: 'Pergamino de retorno', tipo: 'consumible', precio: 50, icono: 'pergamino', colores: { p: '#ecdcaa', P: '#bfa66e', s: '#7d5cff' }, efecto: { retorno: true }, soloTorre: true, desc: 'Te devuelve al Claro desde la Torre.' },

  /* ======================= MATERIALES ======================= */
  gelatina:       { nombre: 'Gelatina de slime', tipo: 'material', precio: 6, icono: 'gelatina', colores: { p: '#7dd36a', P: '#3f8a3a' }, desc: 'Pegajosa. Rosa la usa para conservas.' },
  ala_murcielago: { nombre: 'Ala de murciélago', tipo: 'material', precio: 7, icono: 'ala', colores: { p: '#6b5a80', P: '#3a2d4a' } },
  cuero:          { nombre: 'Cuero', tipo: 'material', precio: 9, icono: 'cuero', colores: COL.cuero },
  colmillo:       { nombre: 'Colmillo', tipo: 'material', precio: 12, icono: 'colmillo', colores: { p: '#f1ead8', P: '#a89a78' } },
  hueso:          { nombre: 'Hueso', tipo: 'material', precio: 10, icono: 'hueso', colores: { p: '#efe8d6', P: '#a89c80' } },
  seda_arana:     { nombre: 'Seda de araña', tipo: 'material', precio: 14, icono: 'seda', colores: { p: '#f4f1e8', P: '#a9b1cc' } },
  ectoplasma:     { nombre: 'Ectoplasma', tipo: 'material', precio: 18, icono: 'gelatina', colores: { p: '#bfe6ff', P: '#6a8fc8' } },
  fragmento_piedra:{ nombre: 'Fragmento de golem', tipo: 'material', precio: 16, icono: 'mineral', colores: { p: '#a3a5b3', P: '#545668' } },
  mineral_hierro: { nombre: 'Mineral de hierro', tipo: 'material', precio: 12, icono: 'mineral', colores: { p: '#c9a58a', P: '#7a5a48' } },
  mineral_plata:  { nombre: 'Mineral de plata', tipo: 'material', precio: 30, icono: 'mineral', colores: { p: '#e6eaf5', P: '#8f98b0' } },
  esencia_oscura: { nombre: 'Esencia oscura', tipo: 'material', precio: 35, icono: 'esencia', colores: { p: '#a385d6', P: '#4a3270' } },
  polvo_estelar:  { nombre: 'Polvo estelar', tipo: 'material', precio: 80, icono: 'polvo', colores: { p: '#fff3c4', P: '#f2c14e' }, desc: 'Brilla aunque no haya luz.' },
  nucleo_guardian:{ nombre: 'Núcleo del guardián', tipo: 'material', precio: 300, icono: 'esencia', colores: { p: '#7d5cff', P: '#2a1a5a' }, desc: 'El corazón del Caballero sin Rostro. Late todavía.' },

  /* ======================= GEMAS ======================= */
  rubi:      { nombre: 'Rubí', tipo: 'gema', precio: 90, icono: 'gema', colores: { p: '#ff5a64', P: '#a8202e' }, gema: { ataque: 5 } },
  zafiro:    { nombre: 'Zafiro', tipo: 'gema', precio: 90, icono: 'gema', colores: { p: '#5b9cf0', P: '#24448f' }, gema: { mana: 25 } },
  esmeralda: { nombre: 'Esmeralda', tipo: 'gema', precio: 90, icono: 'gema', colores: { p: '#5fe08a', P: '#207a44' }, gema: { vida: 40 } },
  topacio:   { nombre: 'Topacio', tipo: 'gema', precio: 90, icono: 'gema', colores: { p: '#ffd85a', P: '#b0801c' }, gema: { critico: 4 } },
  amatista:  { nombre: 'Amatista', tipo: 'gema', precio: 90, icono: 'gema', colores: { p: '#c08aff', P: '#5e2f8f' }, gema: { defensa: 4 } },
  diamante:  { nombre: 'Diamante', tipo: 'gema', precio: 120, icono: 'gema', colores: { p: '#f0fbff', P: '#8fb8d0' }, gema: { velocidad: 3 } },

  /* ======================= MISIÓN ======================= */
  mapa_iria: { nombre: 'Mapa de Iria', tipo: 'mision', precio: 0, icono: 'pergamino', colores: { p: '#ecd9a8', P: '#9a7a48' }, desc: 'Un mapa a medio dibujar del Bosque Susurrante. En una esquina, una torre diminuta rodeada de árboles.' },
  insignia_alada: { nombre: 'Insignia alada', tipo: 'mision', precio: 0, icono: 'amuleto', colores: { p: '#d8dce8', P: '#7a8098', s: '#c9a24a' }, desc: 'Plata vieja con una torre y un ala grabadas. Tiene un arañazo en el borde.' },
  colgante_plata: { nombre: 'Colgante de plata', tipo: 'mision', precio: 0, icono: 'amuleto', colores: { p: '#e6eaf5', P: '#8f98b0', s: '#5b9cf0' }, desc: 'El colgante que perdió el nieto de Gregor.' }
};

/** Equipo inicial de cada clase */
const EQUIPO_INICIAL = {
  guerrero: { arma: 'espada_madera', armadura: 'tunica_novato' },
  mago: { arma: 'baston_aprendiz', armadura: 'tunica_novato' },
  picaro: { arma: 'daga_oxidada', armadura: 'tunica_novato' },
  arquero: { arma: 'arco_corto', armadura: 'tunica_novato' }
};
const INVENTARIO_INICIAL = [['pocion_pequena', 3], ['pocion_mana', 1]];

const CAPACIDAD_INICIAL = 30;
const CAPACIDAD_MAXIMA = 60;
const PRECIO_AMPLIAR = (capacidad) => 150 + (capacidad - CAPACIDAD_INICIAL) * 60; // +5 huecos
const CAPACIDAD_ALMACEN = 40;
