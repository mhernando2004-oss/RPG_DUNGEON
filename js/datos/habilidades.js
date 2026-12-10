/* =====================================================================
   DATOS: ÁRBOL DE HABILIDADES POR CLASE
   ---------------------------------------------------------------------
   - tipo: 'activa' (se usa en combate) | 'pasiva' (suma estadísticas)
   - fila: posición en el árbol (1 arriba → 3 abajo)
   - requiere: { nivel, habilidad } para poder aprenderla
   - Valores en listas = un valor por nivel de habilidad (1, 2, 3)
   - efecto (activas):
       dano: multiplicador de ataque · objetivo: 'uno' | 'todos'
       estado: { id, prob, turnos } (veneno, quemadura, aturdimiento, sangrado)
       curarPct: % de vida máxima · buff: { stats, turnos }
       criticoExtra: % de crítico añadido a ese golpe
   ===================================================================== */
const HABILIDADES = {
  /* ============================ GUERRERO ============================ */
  golpe_brutal: {
    clase: 'guerrero', nombre: 'Golpe brutal', tipo: 'activa', fila: 1, nivelMax: 3, requiere: { nivel: 1 }, inicial: true,
    icono: 'espada', colores: { p: '#ff8a7a', P: '#a8302a' },
    coste: [8, 9, 10], enfriamiento: 2,
    efecto: { dano: [1.6, 1.85, 2.1], objetivo: 'uno', estado: { id: 'sangrado', prob: [0.3, 0.4, 0.5], turnos: 3 } },
    despertar: 'Onda de choque: el tajo libera un segundo frente que alcanza el doble de lejos.',
    desc: 'Un tajo con todo el peso del cuerpo. Puede causar sangrado.'
  },
  piel_hierro: {
    clase: 'guerrero', nombre: 'Piel de hierro', tipo: 'pasiva', fila: 1, nivelMax: 3, requiere: { nivel: 3 },
    icono: 'escudo', colores: { p: '#b9bcc8', P: '#6b6e80' },
    stats: { defensa: [3, 6, 10] }, desc: 'Aumenta la defensa de forma permanente.'
  },
  grito_guerra: {
    clase: 'guerrero', nombre: 'Grito de guerra', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 7, habilidad: 'golpe_brutal' },
    icono: 'estrella', coste: [10, 10, 12], enfriamiento: 5,
    efecto: { buff: { stats: { ataque: [6, 10, 15] }, turnos: 3 }, objetivo: 'yo' },
    despertar: 'Sangre caliente: el grito también te cura un 10 % de la vida.',
    desc: 'Aumenta tu ataque durante 8 segundos.'
  },
  golpe_aturdidor: {
    clase: 'guerrero', nombre: 'Golpe aturdidor', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 9 },
    icono: 'rayo', coste: [12, 13, 14], enfriamiento: 4,
    efecto: { dano: [1.2, 1.35, 1.5], objetivo: 'uno', estado: { id: 'aturdimiento', prob: [0.45, 0.55, 0.65], turnos: 1 } },
    despertar: 'Terremoto: aturde a todos los enemigos alrededor del impacto.',
    desc: 'Golpe con el pomo de la espada que puede aturdir al enemigo.'
  },
  vigor: {
    clase: 'guerrero', nombre: 'Vigor', tipo: 'pasiva', fila: 3, nivelMax: 3, requiere: { nivel: 12, habilidad: 'piel_hierro' },
    icono: 'corazon', stats: { vida: [30, 60, 100] }, desc: 'Aumenta la vida máxima.'
  },
  torbellino: {
    clase: 'guerrero', nombre: 'Torbellino', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 14, habilidad: 'grito_guerra' },
    icono: 'torbellino', colores: { p: '#dfe6f0', P: '#8b97ad' }, coste: [18, 20, 22], enfriamiento: 3,
    efecto: { dano: [1.1, 1.3, 1.5], objetivo: 'todos' },
    despertar: 'Ojo del huracán: un giro más y arrastra a los enemigos hacia ti.',
    desc: 'Giras con la espada golpeando tres veces a todo lo que te rodea.'
  },

  /* ============================== MAGO ============================== */
  bola_fuego: {
    clase: 'mago', nombre: 'Bola de fuego', tipo: 'activa', fila: 1, nivelMax: 3, requiere: { nivel: 1 }, inicial: true,
    icono: 'fuego', colores: { p: '#f08a24', P: '#c63d1c', s: '#ffd85a', y: '#fff3c4' }, coste: [12, 14, 16], enfriamiento: 1,
    efecto: { dano: [1.7, 1.95, 2.2], objetivo: 'uno', estado: { id: 'quemadura', prob: [0.5, 0.6, 0.7], turnos: 3 } },
    despertar: 'Supernova: la explosión es mucho más grande.',
    desc: 'Lanza una esfera ardiente que explota al impactar y puede quemar.'
  },
  mente_arcana: {
    clase: 'mago', nombre: 'Mente arcana', tipo: 'pasiva', fila: 1, nivelMax: 3, requiere: { nivel: 3 },
    icono: 'estrella', colores: { y: '#8fd3ff', Y: '#3f7fb0' }, stats: { mana: [20, 40, 70], ataque: [2, 4, 7] },
    desc: 'Aumenta el maná máximo y el poder mágico.'
  },
  descarga: {
    clase: 'mago', nombre: 'Descarga', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 7, habilidad: 'bola_fuego' },
    icono: 'rayo', coste: [14, 15, 16], enfriamiento: 3,
    efecto: { dano: [1.4, 1.6, 1.8], objetivo: 'uno', estado: { id: 'aturdimiento', prob: [0.35, 0.45, 0.55], turnos: 1 } },
    despertar: 'Tormenta en cadena: el rayo salta a dos enemigos más.',
    desc: 'Un rayo instantáneo que salta entre enemigos y puede aturdirlos.'
  },
  curacion: {
    clase: 'mago', nombre: 'Curación', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 9 },
    icono: 'corazon', colores: { r: '#5fe08a', R: '#207a44' }, coste: [18, 20, 22], enfriamiento: 4,
    efecto: { curarPct: [0.3, 0.4, 0.5], objetivo: 'yo', limpiar: true },
    despertar: 'Égida: tras curarte, ganas defensa durante 6 segundos.',
    desc: 'Recupera vida y elimina los estados alterados.'
  },
  concentracion: {
    clase: 'mago', nombre: 'Concentración', tipo: 'pasiva', fila: 3, nivelMax: 3, requiere: { nivel: 12, habilidad: 'mente_arcana' },
    icono: 'estrella', stats: { critico: [3, 6, 10] }, desc: 'Más probabilidad de crítico.'
  },
  meteoros: {
    clase: 'mago', nombre: 'Lluvia de meteoros', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 14, habilidad: 'descarga' },
    icono: 'fuego', colores: { p: '#a65fe0', P: '#5e2f8f', s: '#ff7df0', y: '#fff3c4' }, coste: [28, 31, 34], enfriamiento: 4,
    efecto: { dano: [1.25, 1.45, 1.65], objetivo: 'todos', estado: { id: 'quemadura', prob: [0.4, 0.5, 0.6], turnos: 2 } },
    despertar: 'Cielo en llamas: caen tres meteoros más.',
    desc: 'Rocas en llamas caen sobre la zona que apuntes.'
  },

  /* ============================== PÍCARO ============================== */
  punalada: {
    clase: 'picaro', nombre: 'Puñalada', tipo: 'activa', fila: 1, nivelMax: 3, requiere: { nivel: 1 }, inicial: true,
    icono: 'daga', colores: { p: '#ff8a7a', P: '#a8302a' }, coste: [7, 8, 9], enfriamiento: 1,
    efecto: { dano: [1.5, 1.7, 1.9], objetivo: 'uno', estado: { id: 'sangrado', prob: [0.5, 0.6, 0.7], turnos: 3 } },
    despertar: 'Sin respiro: recupera al instante la esquiva.',
    desc: 'Te lanzas hacia delante apuñalando todo lo que atraviesas.'
  },
  precision: {
    clase: 'picaro', nombre: 'Precisión letal', tipo: 'pasiva', fila: 1, nivelMax: 3, requiere: { nivel: 3 },
    icono: 'estrella', stats: { critico: [4, 8, 12] }, desc: 'Más probabilidad de crítico.'
  },
  hoja_envenenada: {
    clase: 'picaro', nombre: 'Hoja envenenada', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 7, habilidad: 'punalada' },
    icono: 'gota', colores: { u: '#7dd36a', U: '#2f8a4a' }, coste: [10, 11, 12], enfriamiento: 3,
    efecto: { dano: [1.0, 1.15, 1.3], objetivo: 'uno', estado: { id: 'veneno', prob: [1, 1, 1], turnos: [3, 4, 5] } },
    despertar: 'Plaga: el veneno salpica a los enemigos cercanos.',
    desc: 'Envenena siempre al objetivo. El veneno dura más con cada nivel.'
  },
  pies_ligeros: {
    clase: 'picaro', nombre: 'Pies ligeros', tipo: 'pasiva', fila: 2, nivelMax: 3, requiere: { nivel: 9 },
    icono: 'botas', colores: { p: '#7dffe0', P: '#2f8a7a' }, stats: { velocidad: [2, 4, 7], defensa: [1, 2, 4] },
    desc: 'Más velocidad y algo de defensa.'
  },
  abanico: {
    clase: 'picaro', nombre: 'Abanico de dagas', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 12, habilidad: 'hoja_envenenada' },
    icono: 'torbellino', colores: { p: '#dfe6f0', P: '#8b97ad' }, coste: [16, 18, 20], enfriamiento: 3,
    efecto: { dano: [0.9, 1.05, 1.2], objetivo: 'todos', estado: { id: 'sangrado', prob: [0.3, 0.4, 0.5], turnos: 2 } },
    despertar: 'Tormenta de acero: doce dagas en lugar de ocho.',
    desc: 'Lanza ocho dagas a tu alrededor.'
  },
  golpe_sombrio: {
    clase: 'picaro', nombre: 'Golpe sombrío', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 14, habilidad: 'precision' },
    icono: 'calavera', coste: [20, 22, 24], enfriamiento: 4,
    efecto: { dano: [2.2, 2.5, 2.9], objetivo: 'uno', criticoExtra: [25, 35, 45] },
    despertar: 'Cruz de sombras: un segundo corte cruzado.',
    desc: 'Apareces detrás del enemigo más cercano y atacas con muchísima probabilidad de crítico.'
  },

  /* ============================== ARQUERO ============================== */
  disparo_cargado: {
    clase: 'arquero', nombre: 'Disparo perforante', tipo: 'activa', fila: 1, nivelMax: 3, requiere: { nivel: 1 }, inicial: true,
    icono: 'arco', colores: { p: '#ffd85a', P: '#a87a22' }, coste: [8, 9, 10], enfriamiento: 2,
    efecto: { dano: [1.6, 1.85, 2.1], objetivo: 'uno' },
    despertar: 'Flecha estelar: la flecha estalla al final de su recorrido.',
    desc: 'Una flecha tensada al máximo que atraviesa a todos los enemigos en línea.'
  },
  ojo_aguila: {
    clase: 'arquero', nombre: 'Ojo de águila', tipo: 'pasiva', fila: 1, nivelMax: 3, requiere: { nivel: 3 },
    icono: 'estrella', stats: { critico: [3, 6, 10], ataque: [1, 3, 5] }, desc: 'Más crítico y algo de ataque.'
  },
  flecha_venenosa: {
    clase: 'arquero', nombre: 'Flecha venenosa', tipo: 'activa', fila: 2, nivelMax: 3, requiere: { nivel: 7, habilidad: 'disparo_cargado' },
    icono: 'gota', colores: { u: '#7dd36a', U: '#2f8a4a' }, coste: [10, 11, 12], enfriamiento: 3,
    efecto: { dano: [1.1, 1.25, 1.4], objetivo: 'uno', estado: { id: 'veneno', prob: [1, 1, 1], turnos: [3, 4, 5] } },
    despertar: 'Nube tóxica: envenena también a los que rodean al objetivo.',
    desc: 'Envenena siempre al objetivo.'
  },
  paso_felino: {
    clase: 'arquero', nombre: 'Paso felino', tipo: 'pasiva', fila: 2, nivelMax: 3, requiere: { nivel: 9 },
    icono: 'botas', colores: { p: '#7dffe0', P: '#2f8a7a' }, stats: { velocidad: [2, 4, 6], vida: [15, 30, 50] },
    desc: 'Más velocidad y vida.'
  },
  multidisparo: {
    clase: 'arquero', nombre: 'Multidisparo', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 12, habilidad: 'flecha_venenosa' },
    icono: 'torbellino', colores: { p: '#dfe6f0', P: '#8b97ad' }, coste: [14, 16, 18], enfriamiento: 3,
    efecto: { dano: [0.9, 1.05, 1.2], objetivo: 'todos' },
    despertar: 'Abanico de halcón: siete flechas y más apertura.',
    desc: 'Dispara un abanico de cinco flechas.'
  },
  lluvia_flechas: {
    clase: 'arquero', nombre: 'Lluvia de flechas', tipo: 'activa', fila: 3, nivelMax: 3, requiere: { nivel: 14, habilidad: 'ojo_aguila' },
    icono: 'rayo', coste: [22, 25, 28], enfriamiento: 4,
    efecto: { dano: [1.0, 1.15, 1.3], objetivo: 'todos', estado: { id: 'sangrado', prob: [0.3, 0.4, 0.5], turnos: 2 } },
    despertar: 'Diluvio: seis flechas más por descarga.',
    desc: 'Una nube de flechas cae sobre la zona que apuntes.'
  }
};

/** Estados alterados */
const ESTADOS = {
  veneno:       { nombre: 'Veneno', color: '#7dd36a', abrev: 'VEN', desc: 'Pierde un 6% de vida por turno.' },
  quemadura:    { nombre: 'Quemadura', color: '#f08a24', abrev: 'QUE', desc: 'Pierde un 8% de vida por turno.' },
  sangrado:     { nombre: 'Sangrado', color: '#e0484f', abrev: 'SAN', desc: 'Pierde vida según el ataque de quien lo causó.' },
  aturdimiento: { nombre: 'Aturdimiento', color: '#f2c14e', abrev: 'ATU', desc: 'Pierde su siguiente turno.' }
};
