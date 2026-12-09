/* =====================================================================
   DATOS: ICONOS DE OBJETOS Y HABILIDADES (12×12)
   Letras: o contorno · p/P color principal claro/oscuro · s/S secundario
   w brillo · y dorado · b madera/cuero · k oscuro · '.' transparente
   p, P, s y S se cambian por los "colores" de cada objeto (datos/items.js),
   así un mismo dibujo sirve para la espada de hierro y la de plata.
   ===================================================================== */
const COLORES_ITEM_DEFECTO = {
  o: '#1b1d2b', p: '#c9ccd6', P: '#7d8194', s: '#f2c14e', S: '#a87a22',
  w: '#ffffff', y: '#f2c14e', b: '#7a5230', k: '#2a2335'
};

const ICONOS_ITEMS = {
  espada: [
    '..........oo', '.........owo', '........owpo', '.......owpo.', '......owpo..', '.....owpo...',
    '.o..owpo....', '.oyopPo.....', '..oyPo......', '.obooyo.....', 'obo..oo.....', 'oo..........'
  ],
  baston: [
    '........oo..', '.......osso.', '......oswsso', '......osssSo', '.......oSSo.', '......opo...',
    '.....opo....', '....opo.....', '...opo......', '..opo.......', '.oPo........', '.oo.........'
  ],
  daga: [
    '............', '............', '.........oo.', '........owo.', '.......owpo.', '......owpo..',
    '..o..owpo...', '..oyowpo....', '...oyPo.....', '..oboyo.....', '.obo.oo.....', '.oo.........'
  ],
  arco: [
    '.....ooo....', '....oppo.o..', '...opPo.owo.', '..opo..o.o..', '..opo.o.....', '.opo.o......',
    '.opooyssssw.', '.opo.o......', '..opo.o.....', '..opo..o.o..', '...opPo.owo.', '....oppo.o..'
  ],
  casco: [
    '....oooo....', '..oopppwoo..', '.oppppppwPo.', '.opppppppPo.', 'oppppppppPPo', 'opPPPPPPPPPo',
    'opokkkkkkoPo', 'opo.kkkk.oPo', 'opo......oPo', 'oPo......oPo', '.oo......oo.', '............'
  ],
  armadura: [
    '.oo......oo.', 'oppo....oppo', 'opppooooppPo', 'oppppppppPPo', '.oppwpppPPo.', '.opppppppPo.',
    '.opppyypppo.', '.oppppppPPo.', '.oppppppPPo.', '.oPPPPPPPPo.', '..oooooooo..', '............'
  ],
  guantes: [
    '............', '...oooo.....', '..oppppo....', '..opwppoo...', '..oppppppo..', '..opppppppo.',
    '..oppppppPo.', '..oPpppPPo..', '...oPPPPo...', '...oyyyyo...', '...oooooo...', '............'
  ],
  botas: [
    '............', '..ooooo.....', '..opwpo.....', '..opppo.....', '..opppo.....', '..opppo.....',
    '..oppppooo..', '..ooppppppo.', '.oppppppppPo', '.oPPPPPPPPPo', '.ooooooooooo', '............'
  ],
  anillo: [
    '....oooo....', '...osssso...', '...osSwso...', '....oSSo....', '..oooppooo..', '.oppo..oppo.',
    '.opo....oPo.', '.opo....oPo.', '.opo....oPo.', '.oPPo..oPPo.', '..oooPPooo..', '.....oo.....'
  ],
  amuleto: [
    '.o........o.', '..o......o..', '...o....o...', '....oooo....', '...oppppo...', '..opsswppo..',
    '..opsSsppo..', '..oppSSppo..', '...oppppo...', '....oPPo....', '.....oo.....', '............'
  ],
  pocion: [
    '....oooo....', '....obbo....', '....oooo....', '....owwo....', '...ow..wo...', '..ow....wo..',
    '..opwppppo..', '.oppppppppo.', '.opwppppPpo.', '.oppppppPPo.', '..oPPPPPPo..', '...oooooo...'
  ],
  elixir: [
    '....oooo....', '....obbo....', '.....oo.....', '....owwo....', '...owppwo...', '..owpppppo..',
    '.owpppyppPo.', '.oppyyyppPo.', '.opppyppPPo.', '..oppppPPo..', '...oPPPPo...', '....oooo....'
  ],
  bomba: [
    '.......oy...', '......oyo...', '.....obo....', '....oooo....', '...oppppo...', '..opwppppo..',
    '.opwppppppo.', '.oppppppPpo.', '.opppppPPPo.', '..opppPPPo..', '...oPPPPo...', '....oooo....'
  ],
  gelatina: [
    '............', '............', '.....ooo....', '....owwpo...', '...owppppo..', '..oppppppPo.',
    '.opwpppppPo.', '.oppppppPPo.', '.opppppPPPo.', '..oPPPPPPo..', '...oooooo...', '............'
  ],
  ala: [
    '............', 'o...........', 'oo..........', 'opo.....oo..', 'oppo...oppo.', 'opppoooppPo.',
    'oppppppppPo.', '.opppppppPo.', '..opPPpPPo..', '..op.oPo.o..', '...o..o.....', '............'
  ],
  cuero: [
    '............', '.oo......oo.', '.oPoooooooPo', '..opppwpppo.', '.oppwppppPo.', '.opppppppPo.',
    '.oppppppPPo.', '..opppppPo..', '.oPppppPPPo.', '.oPoooooooPo', '.oo......oo.', '............'
  ],
  colmillo: [
    '............', '.......oo...', '......owpo..', '......owpo..', '.....owppo..', '.....oppo...',
    '....owppo...', '....oppPo...', '...oppPo....', '...opPo.....', '..oPPo......', '..ooo.......'
  ],
  hueso: [
    '............', '.oo.........', 'opwo........', 'oppwo.......', '.oppwo......', '..oppwo.....',
    '...oppwo....', '....oppwo...', '.....opppoo.', '......opppPo', '.......oPPo.', '........oo..'
  ],
  seda: [
    '............', '...oooooo...', '...obbbbo...', '..owppppPo..', '..opwpppPo..', '..oppwppPo..',
    '..opppwpPo..', '..oppppwPo..', '..oPPPPPPo..', '...obbbbo...', '...oooooo...', '............'
  ],
  mineral: [
    '............', '.....ooo....', '...oowppo...', '..owppppPo..', '.owpppkpPPo.', '.opppkppPPo.',
    '.oppkpppPPPo', '.opppppPPPPo', '..oPPPPPPPo.', '...ooooooo..', '............', '............'
  ],
  esencia: [
    '............', '....oooo....', '...owwppo...', '..owwppppo..', '..owppppPo..', '..oppppPPo..',
    '..opppPPPo..', '...oPPPPo...', '....oooo....', '...w....w...', '.....w......', '............'
  ],
  polvo: [
    '....w.......', '...wyw..w...', '....w..wyw..', '........w...', '............', '....oooo....',
    '..oowppPoo..', '.owppppppPo.', 'oppppwpppPPo', 'oPPPPPPPPPPo', '.oooooooooo.', '............'
  ],
  gema: [
    '............', '...oooooo...', '..owwpppPo..', '.owpwppppPo.', 'oooooooooooo', '.opwpppppPo.',
    '..opwppPPo..', '...oppPPo...', '....oPPo....', '.....oo.....', '............', '............'
  ],
  /* ---- Habilidades ---- */
  fuego: [
    '.....o......', '....opo.....', '....oppo....', '...opppo.o..', '..oppsppoPo.', '..opssspppo.',
    '.oppsyyspPo.', '.opsyyyyspo.', '.opsyyyyspo.', '..opsyysPo..', '...oppppo...', '....oooo....'
  ],
  rayo: [
    '.......ooo..', '......oyyo..', '.....oyyo...', '....oyyo....', '...oyyyooo..', '..oyyyyyyo..',
    '..oooyyyo...', '....oyyo....', '...oyyo.....', '...oyo......', '..oyo.......', '..oo........'
  ],
  escudo: [
    '.oooooooooo.', 'opppppppppPo', 'opwpppyppPPo', 'opwppyyypPPo', 'opppppyppPPo', 'opppppyppPPo',
    '.opppppppPo.', '.oppppppPPo.', '..opppppPo..', '...oppPPo...', '....oPPo....', '.....oo.....'
  ],
  torbellino: [
    '...oooooo...', '..opppppPo..', '.op......oo.', 'op..oooo....', 'op.opppPo...', 'op.op..Po.o.',
    'op.oPo.Po.Po', '.o..oPPo..Po', '.....oo..oPo', '...oo...oPo.', '....ooooPo..', '.......oo...'
  ],
  calavera: [
    '...oooooo...', '..owwwwwwo..', '.owwwwwwwwo.', '.owkkwwkkwo.', '.owkkwwkkwo.', '.owwwwwwwwo.',
    '..owwkkwwo..', '..owwwwwwo..', '...owowowo..', '...oooooo...', '............', '............'
  ]
};
