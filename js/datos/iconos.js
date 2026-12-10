/* =====================================================================
   DATOS: ICONOS PIXEL ART (12×12)
   Cada icono es una matriz de texto. Cada letra es un color de
   COLORES_ICONO y '.' es transparente. Se convierten en imágenes al
   arrancar (Pixel.generarIconos) y se usan en el HUD y menús.
   ===================================================================== */
const COLORES_ICONO = {
  o: '#1b1d2b', // contorno
  y: '#f2c14e', Y: '#a87a22', // dorado
  w: '#f4f1e8', // blanco
  b: '#9c6538', B: '#5c3820', // madera / cuero
  g: '#b9bcc8', G: '#6b6e80', // metal
  r: '#e0484f', R: '#8f2430', // rojo
  u: '#5b9cf0', U: '#2f5aa8', // azul
  p: '#a65fe0', P: '#5e2f8f', // morado
  l: '#ecdcaa', L: '#bfa66e', // pergamino
  s: '#f6cba6', c: '#3e6fb0'  // piel / ropa
};

const ICONOS = {
  moneda: [
    '....oooo....',
    '..ooyyyyoo..',
    '.oyyywwyyyo.',
    '.oyywyyyyYo.',
    'oyywyyyyyyYo',
    'oyywyyyyyyYo',
    'oyyyyyyyyyYo',
    'oyyyyyyyyYYo',
    '.oyyyyyyYYo.',
    '.oYyyyyYYYo.',
    '..ooYYYYoo..',
    '....oooo....'
  ],
  bolsa: [
    '....oooo....',
    '...oBbbBo...',
    '....oBBo....',
    '...obbbbo...',
    '..obbbbbbo..',
    '.obbbyybbbo.',
    '.obbyyyybBo.',
    '.obbbyybbBo.',
    '.obbbbbbbBo.',
    '.oBbbbbbBBo.',
    '..oBBBBBBo..',
    '...oooooo...'
  ],
  persona: [
    '....oooo....',
    '...osssso...',
    '..osssssso..',
    '..osssssso..',
    '...osssso...',
    '....oooo....',
    '..oooccooo..',
    '.occcccccco.',
    'occcccccccco',
    'occcccccccco',
    'occcccccccco',
    'oooooooooooo'
  ],
  grupo: [
    '..ooo...ooo.',
    '.ossso.ossso',
    '.ossso.ossso',
    '.ossso.ossso',
    '..ooo...ooo.',
    '.occco.occco',
    'occccooccccc',
    'occcccocccco',
    'occcccocccco',
    'occcccocccco',
    'oooooooooooo',
    '............'
  ],
  estrella: [
    '.....oo.....',
    '....oyyo....',
    '....oyyo....',
    '...oyyyyo...',
    'oooyyyyyyooo',
    'oyyyywyyyyYo',
    '.oyyyyyyyYo.',
    '..oyyyyyYo..',
    '..oyyyyyYo..',
    '.oyyYooYYYo.',
    '.oyYo..oYYo.',
    '.ooo....ooo.'
  ],
  pergamino: [
    '.oooooooooo.',
    'oLllllllllLo',
    'oLooooooooLo',
    '.olllllllo..',
    '.olGGGGGlo..',
    '.olllllllo..',
    '.olGGGGllo..',
    '.olllllllo..',
    '.olGGGGGlo..',
    'oLooooooooLo',
    'oLllllllllLo',
    '.oooooooooo.'
  ],
  engranaje: [
    '....oooo....',
    '.oo.oggo.oo.',
    '.oggoggoggo.',
    '..oggggggo..',
    'ooggGooGggoo',
    'oggGo..oGggo',
    'oggGo..oGggo',
    'ooggGooGggoo',
    '..oggggggo..',
    '.oggoggoggo.',
    '.oo.oggo.oo.',
    '....oooo....'
  ],
  espada: [
    '.........ooo',
    '........owgo',
    '.......owgo.',
    '......owgo..',
    '.....owgo...',
    '....owgo....',
    '.oo.wgo.....',
    '.oyogo......',
    '..oyo.......',
    '.oBoyo......',
    'oBo.oo......',
    'oo..........'
  ],
  baston: [
    '........ooo.',
    '.......oppPo',
    '.......opwpo',
    '........oPo.',
    '.......oBo..',
    '......oBo...',
    '.....oBo....',
    '....oBo.....',
    '...oBo......',
    '..oBo.......',
    '.oBo........',
    '.oo.........'
  ],
  daga: [
    '............',
    '.........oo.',
    '........owo.',
    '.......owgo.',
    '......owgo..',
    '.....owgo...',
    '..o.owgo....',
    '..oyogo.....',
    '...oyo......',
    '..oRoyo.....',
    '.oRo.o......',
    '.oo.........'
  ],
  arco: [
    '.....ooo....',
    '....obbo.o..',
    '...obBo.owo.',
    '..obo..o.o..',
    '..obo.o.....',
    '.obo.o......',
    '.obooywwwwo.',
    '.obo.o......',
    '..obo.o.....',
    '..obo..o.o..',
    '...obBo.owo.',
    '....obbo.o..'
  ],
  mapa: [
    '.oooooooooo.',
    'olllLlllLllo',
    'olullLlllLlo',
    'oluulLllrLro',
    'olluLlllLrlo',
    'olllLuuLrLro',
    'olllLlluLllo',
    'ollyLlllLllo',
    'olyyLlllLllo',
    'olllLlllLllo',
    '.oooooooooo.',
    '............'
  ],
  huella: [
    '.oo......oo.',
    'ollo....ollo',
    'ollo.oo.ollo',
    '.oo.ollo.oo.',
    '....ollo....',
    '..oo.oo.oo..',
    '.ollolloLlo.',
    'olllllllllLo',
    'olllllllllLo',
    'ollllllllLLo',
    '.oLLLLLLLLo.',
    '..oooooooo..'
  ],
  corazon: [
    '............',
    '.ooo....ooo.',
    'orrro..orrro',
    'orwrroorrrro',
    'orrrrrrrrrRo',
    'orrrrrrrrrRo',
    '.orrrrrrrRo.',
    '..orrrrrRo..',
    '...orrrRo...',
    '....orRo....',
    '.....oo.....',
    '............'
  ],
  gota: [
    '.....oo.....',
    '....ouuo....',
    '....ouuo....',
    '...ouuuuo...',
    '..ouuuuuuo..',
    '..owuuuuuo..',
    '.owuuuuuuUo.',
    '.owuuuuuuUo.',
    '.ouuuuuuUUo.',
    '..ouuuuUUo..',
    '...ooUUoo...',
    '.....oo.....'
  ],
  sobre: [
    '............',
    'oooooooooooo',
    'owoLlllllowo',
    'olwoLllLowlo',
    'ollwoLLowllo',
    'olllwoowlllo',
    'ollllwwllllo',
    'olllllllllLo',
    'ollllllllLLo',
    'oLLLLLLLLLLo',
    'oooooooooooo',
    '............'
  ],
  libro: [
    '............',
    '.oooooooooo.',
    '.orrrrrrrrRo',
    '.orywwwwyrRo',
    '.orrrrrrrrRo',
    '.orryyyyrrRo',
    '.orrrrrrrrRo',
    '.orrrrrrrrRo',
    '.oRRRRRRRRRo',
    '.owwwwwwwwwo',
    '.oooooooooo.',
    '............'
  ]
};
