export const IMP16_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  R: '#e23b2f',
  D: '#9e1f1a',
  H: '#ff6a55',
  Y: '#f5d24a',
  G: '#c9a227',
  W: '#fff6d8',
  B: '#1a0a08',
  S: '#7ec8ff',
  T: '#6b3a22',
  M: '#c8c0b4',
  O: '#ff8a2a',
  P: '#f0a0a8',
  N: '#5a1810',
}

export const CAGE16_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  C: '#6b7280',
  I: '#d7dbe3',
  S: '#9aa3b2',
  W: '#8b5a2b',
  D: '#5c3a1a',
  L: '#c48a45',
  G: '#f0c14a',
  N: '#2a160c',
  R: '#4b5563',
  H: '#e8edf4',
}

export const EMBER16_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  O: '#ff7a1a',
  Y: '#ffd24a',
  R: '#e23b2f',
  W: '#fff4c2',
  H: '#ffb347',
  B: '#1a0a08',
}

const IMP_IDLE = [
  '........................',
  '.....YY..........YY.....',
  '....YHRR........RRHY....',
  '....RHRRR......RRRHR....',
  '...RRHRRRRRRRRRRRRHRR...',
  '...RRHHRRRRRRRRRRHHRR...',
  '..RRRRWKRRRRRRRRKWRRRR..',
  '..RRRRKKRRRRRRRRKKRRRR..',
  '..RRRRRRRPPPPPRRRRRRRR..',
  '...RRRRRRBBBBBRRRRRRR...',
  '...RRRRRRRDDDDRRRRRRR...',
  '....RRRRRRRRRRRRRRRR....',
  '.....RRRRRRRRRRRRRR.....',
  '.....RRRRR....RRRRR.TT..',
  '.....DRRR......RRRD.TT..',
  '.....DDD........DDD.T...',
  '......N..........N......',
  '........................',
]

const IMP_BLINK = [
  '........................',
  '.....YY..........YY.....',
  '....YHRR........RRHY....',
  '....RHRRR......RRRHR....',
  '...RRHRRRRRRRRRRRRHRR...',
  '...RRRRRRRRRRRRRRRRRR...',
  '..RRRRRRRRRRRRRRRRRRRR..',
  '..RRRRKKRRRRRRRRKKRRRR..',
  '..RRRRRRRPPPPPRRRRRRRR..',
  '...RRRRRRBBBBBRRRRRRR...',
  '...RRRRRRRDDDDRRRRRRR...',
  '....RRRRRRRRRRRRRRRR....',
  '.....RRRRRRRRRRRRRR.....',
  '.....RRRRR....RRRRR.TT..',
  '.....DRRR......RRRD.TT..',
  '.....DDD........DDD.T...',
  '......N..........N......',
  '........................',
]

const IMP_TENSE = [
  '..................S.....',
  '.....YY..........YY.S...',
  '....YHRR........RRHY....',
  '....RHRRR......RRRHR....',
  '...RRHRRRRRRRRRRRRHRR...',
  '...RRHHRRRRRRRRRRHHRR...',
  '..RRRRWKRRRRRRRRKWRRRR..',
  '..RRRRKKRRRRRRRRKKRRRR..',
  '..RRRRRRRPPPPPRRRRRRRR..',
  '...RRRRRRBBRRBBRRRRRR...',
  '...RRRRRRRDDDDRRRRRRR...',
  '....RRRRRRRRRRRRRRRR....',
  '.....RRRRRRRRRRRRRR.....',
  '.....RRRRR....RRRRR.TT..',
  '.....DRRR......RRRD.TT..',
  '.....DDD........DDD.T...',
  '......N..........N......',
  '........................',
]

const IMP_HAPPY = [
  '........................',
  '.....YY..........YY.....',
  '....YHRR........RRHY....',
  '....RHRRR......RRRHR....',
  '...RRHRRRRRRRRRRRRHRR...',
  '...RRWWRRRRRRRRRRWWRR...',
  '..RRRRWKRRRRRRRRKWRRRR..',
  '..RRRRRRRRRRRRRRRRRRRR..',
  '..RRRRRRBBBBBBBBRRRRRR..',
  '...RRRRRRBWWWWBRRRRRR...',
  '...RRRRRRRDDDDRRRRRRR...',
  '....RRRRRRRRRRRRRRRR....',
  '...RRRRRRR....RRRRRRR...',
  '...RRRRR........RRRRR.T.',
  '...DRRR..........RRRD.T.',
  '...DDD............DDD...',
  '....N..............N....',
  '........................',
]

const IMP_SINGED = [
  '........................',
  '.....TT..........TT.....',
  '....THRR........RRHT....',
  '....RHRRR......RRRHR....',
  '...RRHRRRRRRRRRRRRHRR...',
  '...RRHHRRRRRRRRRRHHRR...',
  '..RRRRKKRRRRRRRRKKRRRR..',
  '..RRRRRRRRRRRRRRRRRRRR..',
  '..RRRRRRRPPPPPRRRRRRRR..',
  '...RRRRRRBBBBBRRRRRRR...',
  '...RRRRRRRDDDDRRRRRRR...',
  '....RRRRRRRRRRRRRRRR....',
  '.....RRRRRRRRRRRRRR.....',
  '.....RRRRR....RRRRR.TT..',
  '.....DRRR......RRRD.TT..',
  '.....DDD........DDD.T...',
  '......M....M.....N......',
  '.......M..M.............',
]

export const IMP16_SPRITES = {
  idle: IMP_IDLE,
  blink: IMP_BLINK,
  tense: IMP_TENSE,
  happy: IMP_HAPPY,
  singed: IMP_SINGED,
}

export const CAGE16_SPRITE = [
  '...............CC...............',
  '...............CH...............',
  '...............CI...............',
  '...............CS...............',
  '........WWWWWWWWWWWWWWWW........',
  '.......WHLLLLLLLLLLLLLLHW.......',
  '.......WL..............LW.......',
  '.......WL.C..........C.LW.......',
  '.......WL..............LW.......',
  '.......WL.C..........C.LW.......',
  '.......WL..............LW.......',
  '.......WL.C..........C.LW.......',
  '.......WL..............LW.......',
  '.......WL.C..........C.LW.......',
  '.......WL..............LW.......',
  '.......WL.C..........C.LW.......',
  '.......WL..............LW.......',
  '.......WHLLLLLLLLLLLLLLHW.......',
  '........WWWWWWWWWWWWWWWW........',
  '.......DDDDDDDDDDDDDDDDDD.......',
  '......DGGGGGGGGGGGGGGGGGGD......',
  '......DGNNNNNNNNNNNNNNNNGD......',
  '......DGGGGGGGGGGGGGGGGGGD......',
  '.......DDDDDDDDDDDDDDDDDD.......',
]

export const EMBER16_SPRITE = [
  '......YY......',
  '.....YHHY.....',
  '....YHOOHY....',
  '...YHOOOOHY...',
  '..YHOYYYYOHY..',
  '..YHOKKKKOHY..',
  '.YHOOWWWWOOHY.',
  '.YHOOOOOOOOHY.',
  '..RHOOOOOOHR..',
  '...RRHOOOHRR..',
  '....RRRRRRR...',
  '.....RRRRR....',
]

export const GHOST_SPRITE = [
  '....WWWW....',
  '...WHHHHW...',
  '..WWKWWKWW..',
  '..WWWWWWWW..',
  '..WWPWWPWW..',
  '..WWWWWWWW..',
  '..W.WW.WW.W.',
  '..W..W..W...',
]

export const BAT_SPRITE = [
  'K..........K',
  'KK...KK...KK',
  '.KKKKKKKKKK.',
  '..KKKBBKKK..',
  '...KKKKKK...',
]

export const BAT_SPRITE_B = [
  '............',
  'KK........KK',
  '.KKK.KK.KKK.',
  '..KKKBBKKK..',
  '...KKKKKK...',
]

export const MINI_IMP = [
  '............',
  '...Y....Y...',
  '..YHRRRRHY..',
  '..RRKRRKRR..',
  '..RRRRRRRR..',
  '...RRRRRR...',
  '...RR..RR...',
  '...DD..DD...',
]

export const MINI_IMP_B = [
  '............',
  '...Y....Y...',
  '..YHRRRRHY..',
  '..RRKRRKRR..',
  '..RRRRRRRR..',
  '...RRRRRR...',
  '..RR....RR..',
  '..DD....DD..',
]

export const MINI_IMP_TOWEL = [
  '............',
  '...Y....Y...',
  '..YHRRRRHY..',
  '..RRKRRKRR..',
  '.WWRRRRRRWW.',
  '..WRRRRRRW..',
  '...RR..RR...',
  '...DD..DD...',
]

export const RAVEN_SPRITE = [
  '............',
  '.....KKK....',
  '..KKKKKKK...',
  '.KKKKKKWKK..',
  '..KKKKKKK...',
  '...KK.KK....',
]

export const NPC_PALETTE: Record<string, string> = {
  K: '#1a0a08',
  W: '#efe8dc',
  H: '#fff6d8',
  R: '#e23b2f',
  Y: '#f5d24a',
  D: '#9e1f1a',
  B: '#1a0a08',
  P: '#f0a0a8',
}
