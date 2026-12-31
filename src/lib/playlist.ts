export type TrackCategory = 'hindi' | 'english';

export interface PartyTrack {
  id: string;
  title: string;
  artist: string;
  subtitle: string;
  category: TrackCategory;
  vibeTag: string;
  lyricsHook: string;
  accentGradient: string;
  youtubeIds: string[];
  durationLabel: string;
}

// 10 curated Hindi & English New Year's Eve Party Bangers (#1 Hookah Bar default auto-play)
export const PARTY_PLAYLIST: PartyTrack[] = [
  {
    id: 'hookah-bar',
    title: 'Hookah Bar',
    artist: 'Himesh Reshammiya',
    subtitle: 'Khiladi 786 • NYE Rooftop Anthem',
    category: 'hindi',
    vibeTag: 'AUTO-PLAY #1 🔥',
    lyricsHook: 'Tera pyaar, pyaar, pyaar… Hookah Bar! 🔥',
    accentGradient: 'linear-gradient(135deg, #FF692D 0%, #D4A24C 55%, #3B1B3E 100%)',
    youtubeIds: ['b4b1cMVZOUU', 'EvMKzUCifiU', 'rCwnaOQJoms', '5v4CM1VctOw'],
    durationLabel: '4:14',
  },
  {
    id: 'party-all-night',
    title: 'Party All Night',
    artist: 'Yo Yo Honey Singh',
    subtitle: 'Boss • Full Volume Banger',
    category: 'hindi',
    vibeTag: 'DESI BASS',
    lyricsHook: 'Aaj raat party all night — Dhaka rooftop! 🎉',
    accentGradient: 'linear-gradient(135deg, #E11D48 0%, #F59E0B 60%, #1E1B4B 100%)',
    youtubeIds: ['Wd7H311MrWA', 'NO2R_vOPrYo', '10g-oRFXWUc'],
    durationLabel: '4:41',
  },
  {
    id: 'kala-chashma',
    title: 'Kala Chashma',
    artist: 'Badshah & Neha Kakkar',
    subtitle: 'Baar Baar Dekho • Dance Floor Hit',
    category: 'hindi',
    vibeTag: 'SWAG BEAT',
    lyricsHook: 'Tenu kala chashma jachda ae! 🕶️',
    accentGradient: 'linear-gradient(135deg, #F59E0B 0%, #EF4444 55%, #111827 100%)',
    youtubeIds: ['k4yXQkG2s1E', '4WRJHbL4dAk', 'nASSRoBYf4I'],
    durationLabel: '3:07',
  },
  {
    id: 'badtameez-dil',
    title: 'Badtameez Dil',
    artist: 'Benny Dayal • Pritam',
    subtitle: 'Yeh Jawaani Hai Deewani • Classic',
    category: 'hindi',
    vibeTag: 'SQUAD VIBE',
    lyricsHook: 'Badtameez dil maane na, maane na! 💃',
    accentGradient: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 55%, #0F172A 100%)',
    youtubeIds: ['II2EO3Nw4m0', 'B9CGEsexO24', 'xIfD52iDmGs'],
    durationLabel: '4:12',
  },
  {
    id: 'kar-gayi-chull',
    title: 'Kar Gayi Chull',
    artist: 'Badshah & Fazilpuria',
    subtitle: 'Kapoor & Sons • House Party',
    category: 'hindi',
    vibeTag: 'ROOFTOP HYPE',
    lyricsHook: 'Arre ladki beautiful, kar gayi chull! ✨',
    accentGradient: 'linear-gradient(135deg, #FB923C 0%, #F43F5E 55%, #1E293B 100%)',
    youtubeIds: ['NTHz9ephYTw', 'iwlUeXLPvf0', '25wNUS3Pw1w'],
    durationLabel: '3:07',
  },
  {
    id: 'blinding-lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    subtitle: 'Midnight Neon Synthwave Anthem',
    category: 'english',
    vibeTag: 'MIDNIGHT 2027',
    lyricsHook: "I'm blinded by the lights — Hello 2027! 🌃",
    accentGradient: 'linear-gradient(135deg, #EF4444 0%, #F59E0B 50%, #0E1A3D 100%)',
    youtubeIds: ['fHI8X4OXluQ', '4NRXx6U8ABQ', 'o6ytLPKscrU'],
    durationLabel: '3:20',
  },
  {
    id: 'uptown-funk',
    title: 'Uptown Funk',
    artist: 'Mark Ronson ft. Bruno Mars',
    subtitle: 'Ultimate New Year Groove',
    category: 'english',
    vibeTag: 'FUNK GROOVE',
    lyricsHook: "Don't believe me, just watch! 🎆",
    accentGradient: 'linear-gradient(135deg, #E8BA4C 0%, #D97706 52%, #1E1B4B 100%)',
    youtubeIds: ['OPf0YbXqDm0', 'W8FUmkw3a4U', '7Ya2U8XN_Zw'],
    durationLabel: '4:30',
  },
  {
    id: 'levitating',
    title: 'Levitating',
    artist: 'Dua Lipa ft. DaBaby',
    subtitle: 'Future Nostalgia • Starlight Pop',
    category: 'english',
    vibeTag: 'DISCO POP',
    lyricsHook: "Moonlight, you're my starlight — levitating! 🌙",
    accentGradient: 'linear-gradient(135deg, #22D3EE 0%, #EC4899 58%, #0E1A3D 100%)',
    youtubeIds: ['TUVcZfQe-Kw', 'WHuBW3qKm9g', '5G-rzr2FxTw'],
    durationLabel: '3:50',
  },
  {
    id: 'party-rock-anthem',
    title: 'Party Rock Anthem',
    artist: 'LMFAO',
    subtitle: 'Global Countdown Club Classic',
    category: 'english',
    vibeTag: 'HIGH ENERGY',
    lyricsHook: 'Party rock is in the house tonight! 🔊',
    accentGradient: 'linear-gradient(135deg, #10B981 0%, #F59E0B 55%, #0F172A 100%)',
    youtubeIds: ['KQ6zr6kCPj8', '6F4BBXAhkBc', 'GvuSYrQGLNE'],
    durationLabel: '6:16',
  },
  {
    id: 'apt',
    title: 'APT.',
    artist: 'ROSÉ & Bruno Mars',
    subtitle: 'Global Viral Squad Singalong',
    category: 'english',
    vibeTag: 'VIRAL HIT',
    lyricsHook: 'Apateu, apateu! 31st Night squad chant! 🥂',
    accentGradient: 'linear-gradient(135deg, #FB7185 0%, #FFCA62 55%, #27153B 100%)',
    youtubeIds: ['ekr2nIex040', '8Ebqe2Dbzls', 'JIddQ2m4oXw'],
    durationLabel: '2:53',
  },
];
