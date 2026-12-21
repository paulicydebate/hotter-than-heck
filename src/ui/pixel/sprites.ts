export const IMP_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  R: '#e23b2f',
  D: '#9e1f1a',
  Y: '#f5d24a',
  W: '#fff6d8',
  B: '#1a0a08',
  S: '#7ec8ff',
  T: '#6b3a22',
  M: '#c8c0b4',
  O: '#ff8a2a',
}

export const CAGE_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  C: '#8a8f99',
  I: '#d7dbe3',
  W: '#8b5a2b',
  D: '#5c3a1a',
  L: '#c48a45',
  G: '#f0c14a',
  N: '#2a160c',
}

export const EMBER_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  O: '#ff7a1a',
  Y: '#ffd24a',
  R: '#e23b2f',
  W: '#fff4c2',
  B: '#1a0a08',
}

export const ICON_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  W: '#f4efe4',
  Y: '#f0c14a',
  R: '#e23b2f',
  B: '#3d7dff',
  C: '#d7dbe3',
  G: '#7dffa3',
}

const IMP_IDLE = [
  '................',
  '....YY....YY....',
  '...YRRR..RRRY...',
  '...RRRRRRRRRR...',
  '..RRKRRRRRRKRR..',
  '..RRRRRRRRRRRR..',
  '..RRRRBBRRBRRR..',
  '..RRRRRRRRRRRR..',
  '...RRRDDDDRRR...',
  '....RRRRRRRR....',
  '...RRR....RRR...',
  '...DD......DD...',
  '................',
  '................',
  '................',
  '................',
]

const IMP_BLINK = [
  '................',
  '....YY....YY....',
  '...YRRR..RRRY...',
  '...RRRRRRRRRR...',
  '..RRRRRRRRRRRR..',
  '..RRRRRRRRRRRR..',
  '..RRRRKKRRKKRR..',
  '..RRRRRRRRRRRR..',
  '...RRRDDDDRRR...',
  '....RRRRRRRR....',
  '...RRR....RRR...',
  '...DD......DD...',
  '................',
  '................',
  '................',
  '................',
]

const IMP_TENSE = [
  '..........S.....',
  '....YY....YY.S..',
  '...YRRR..RRRY...',
  '...RRRRRRRRRR...',
  '..RRKRRRRRRKRR..',
  '..RRRRRRRRRRRR..',
  '..RRRRBBRRBRRR..',
  '..RRRRRRRRRRRR..',
  '...RRRDDDDRRR...',
  '....RRRRRRRR....',
  '...RRR....RRR...',
  '...DD......DD...',
  '................',
  '................',
  '................',
  '................',
]

const IMP_HAPPY = [
  '................',
  '....YY....YY....',
  '...YRRR..RRRY...',
  '...RRRRRRRRRR...',
  '..RRWRRRRRRWRR..',
  '..RRRRRRRRRRRR..',
  '..RRRRBRRRBRRR..',
  '..RRRRBBBBRRRR..',
  '...RRRDDDDRRR...',
  '....RRRRRRRR....',
  '..RRRR....RRRR..',
  '..DD........DD..',
  '................',
  '................',
  '................',
  '................',
]

const IMP_SINGED = [
  '................',
  '....TT....TT....',
  '...TRRR..RRRT...',
  '...RRRRRRRRRR...',
  '..RRKRRRRRRKRR..',
  '..RRRRRRRRRRRR..',
  '..RRRRBBRRBRRR..',
  '..RRRRRRRRRRRR..',
  '...RRRDDDDRRR...',
  '....RRRRRRRR....',
  '...RRR....RRR...',
  '...DD......DD...',
  '.....M..M.......',
  '....M....M......',
  '................',
  '................',
]

export const IMP_SPRITES = {
  idle: IMP_IDLE,
  blink: IMP_BLINK,
  tense: IMP_TENSE,
  happy: IMP_HAPPY,
  singed: IMP_SINGED,
}

export const CAGE_SPRITE = [
  '..........CC..........',
  '..........CI..........',
  '..........CC..........',
  '..........CI..........',
  '.....WWWWWWWWWWWW.....',
  '....WLLLLLLLLLLLLW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WL..........LW....',
  '....WLLLLLLLLLLLLW....',
  '.....WWWWWWWWWWWW.....',
  '....DDDDDDDDDDDDDD....',
  '...DGGGGGGGGGGGGGGD...',
  '...DGNNNNNNNNNNNNND...',
  '...DGGGGGGGGGGGGGGD...',
  '....DDDDDDDDDDDDDD....',
  '......................',
]

export const DEEPER_SIGN = [
  'KKKKKKKKKKKKKK',
  'KWWWWWWWWWWWWK',
  'KWDDDDDDDDDDWK',
  'KWWWWWWWWWWWWK',
  'KKKKKKKKKKKKKK',
]

export const EMBER_SPRITE = [
  '.....YY.....',
  '....YOOY....',
  '...YOOOOY...',
  '..YOOYYOOY..',
  '..YOOKKOOY..',
  '.YOOOYYOOOY.',
  '.YOOOOOOOOY.',
  '..ROOOOOOR..',
  '...RROORR...',
  '....RRRR....',
]

export const SLASH_ICON = [
  '............',
  '..........WW',
  '.........WW.',
  '........WW..',
  '.......WW...',
  '......WW....',
  '.....WW.....',
  '....WW......',
  '...WW.......',
  '..WW........',
  '.WW.........',
  'WW..........',
]

export const POTION_ICON = [
  '................',
  '...CC......CC...',
  '...RR......BB...',
  '..KRRK....KBBK..',
  '.KRRRRK..KBBBBK.',
  '.KRRRRK..KBBBBK.',
  '.KRRRRK..KBBBBK.',
  '..KRRK....KBBK..',
  '...KK......KK...',
  '................',
]

export const SWAP_ICON = [
  '................',
  '..........WW....',
  '.........WWWW...',
  'WWWWWWWWWWWWW...',
  '.........WWWW...',
  '..........WW....',
  '....WW..........',
  '...WWWW.........',
  '...WWWWWWWWWWWW.',
  '...WWWW.........',
  '....WW..........',
  '................',
]
