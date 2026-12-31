export type PlayerCategory = 'both' | 'cricket' | 'football';

export interface PlayerEntry {
  name: string;
  sport: 'cricket' | 'football';
  aliases?: string[];
  hint?: string;
}

export const AZ_PLAYERS_DB: Record<string, PlayerEntry[]> = {
  A: [
    { name: 'AB de Villiers', sport: 'cricket', aliases: ['abd', 'de villiers'], hint: 'Mr. 360' },
    { name: 'Andrés Iniesta', sport: 'football', aliases: ['iniesta'], hint: 'Spain maestro' },
    { name: 'Arjen Robben', sport: 'football', aliases: ['robben'], hint: 'Cut inside king' },
    { name: 'Afridi', sport: 'cricket', aliases: ['shahid afridi', 'boom boom'], hint: 'Boom Boom' },
  ],
  B: [
    { name: 'Babar Azam', sport: 'cricket', aliases: ['babar'], hint: 'Pakistan batter' },
    { name: 'David Beckham', sport: 'football', aliases: ['beckham'], hint: 'Free-kick icon' },
    { name: 'Jude Bellingham', sport: 'football', aliases: ['bellingham'], hint: 'Real Madrid #5' },
    { name: 'Jasprit Bumrah', sport: 'cricket', aliases: ['bumrah'], hint: 'Yorker king' },
  ],
  C: [
    { name: 'Cristiano Ronaldo', sport: 'football', aliases: ['ronaldo', 'cr7', 'cristiano'], hint: 'SIUUU!' },
    { name: 'Chris Gayle', sport: 'cricket', aliases: ['gayle'], hint: 'Universe Boss' },
    { name: 'Pat Cummins', sport: 'cricket', aliases: ['cummins'], hint: 'Aussie captain' },
    { name: 'Thibaut Courtois', sport: 'football', aliases: ['courtois'], hint: 'Madrid keeper' },
  ],
  D: [
    { name: 'MS Dhoni', sport: 'cricket', aliases: ['dhoni', 'msd', 'thala'], hint: 'Captain Cool' },
    { name: 'Kevin De Bruyne', sport: 'football', aliases: ['kdb', 'de bruyne'], hint: 'Assist king' },
    { name: 'Ángel Di María', sport: 'football', aliases: ['di maria', 'dimaria'], hint: 'World Cup hero' },
    { name: 'David Warner', sport: 'cricket', aliases: ['warner'], hint: 'Aussie opener' },
    { name: 'Didier Drogba', sport: 'football', aliases: ['drogba'], hint: 'Chelsea legend' },
  ],
  E: [
    { name: 'Erling Haaland', sport: 'football', aliases: ['haaland'], hint: 'Goal machine' },
    { name: 'Eoin Morgan', sport: 'cricket', aliases: ['morgan'], hint: 'England WC captain' },
    { name: 'Eden Hazard', sport: 'football', aliases: ['hazard'], hint: 'Belgian magician' },
    { name: 'Ebadot Hossain', sport: 'cricket', aliases: ['ebadot'], hint: 'Salute bowler 🇧🇩' },
  ],
  F: [
    { name: 'Faf du Plessis', sport: 'cricket', aliases: ['faf', 'du plessis'], hint: 'SA captain' },
    { name: 'Frenkie de Jong', sport: 'football', aliases: ['de jong'], hint: 'Dutch midfielder' },
    { name: 'Phil Foden', sport: 'football', aliases: ['foden'], hint: 'City star' },
    { name: 'Fakhar Zaman', sport: 'cricket', aliases: ['fakhar'], hint: 'Big hitter' },
  ],
  G: [
    { name: 'Gareth Bale', sport: 'football', aliases: ['bale'], hint: 'Bicycle kick' },
    { name: 'Shubman Gill', sport: 'cricket', aliases: ['gill'], hint: 'Prince of India' },
    { name: 'Antoine Griezmann', sport: 'football', aliases: ['griezmann'], hint: 'France #7' },
    { name: 'Adam Gilchrist', sport: 'cricket', aliases: ['gilchrist', 'gilly'], hint: 'Keeper legend' },
  ],
  H: [
    { name: 'Hardik Pandya', sport: 'cricket', aliases: ['hardik', 'pandya'], hint: 'Clutch all-rounder' },
    { name: 'Thierry Henry', sport: 'football', aliases: ['henry'], hint: 'Arsenal king' },
    { name: 'Harry Kane', sport: 'football', aliases: ['kane'], hint: 'England captain' },
    { name: 'Hashim Amla', sport: 'cricket', aliases: ['amla'], hint: 'Classic SA bat' },
  ],
  I: [
    { name: 'Imran Khan', sport: 'cricket', aliases: ['imran'], hint: '92 WC legend' },
    { name: 'Zlatan Ibrahimović', sport: 'football', aliases: ['zlatan', 'ibrahimovic'], hint: 'The Lion' },
    { name: 'Ishan Kishan', sport: 'cricket', aliases: ['ishan'], hint: 'Pocket dynamo' },
    { name: 'Isco', sport: 'football', aliases: ['isco'], hint: 'Silky dribbler' },
  ],
  J: [
    { name: 'Ravindra Jadeja', sport: 'cricket', aliases: ['jadeja', 'sir jadeja'], hint: 'Sword celebration' },
    { name: 'Vinícius Júnior', sport: 'football', aliases: ['vini', 'vinicius'], hint: 'Real Madrid #7' },
    { name: 'Jos Buttler', sport: 'cricket', aliases: ['buttler'], hint: 'T20 destroyer' },
    { name: 'Jorginho', sport: 'football', aliases: ['jorginho'], hint: 'Penalty hop' },
  ],
  K: [
    { name: 'Virat Kohli', sport: 'cricket', aliases: ['kohli', 'vk', 'virat'], hint: 'King Kohli' },
    { name: 'Kylian Mbappé', sport: 'football', aliases: ['mbappe', 'kylian'], hint: 'French rocket' },
    { name: 'Kaká', sport: 'football', aliases: ['kaka'], hint: 'Ballon d’Or 07' },
    { name: 'Kane Williamson', sport: 'cricket', aliases: ['williamson', 'kane williamson'], hint: 'NZ gentleman' },
  ],
  L: [
    { name: 'Lionel Messi', sport: 'football', aliases: ['messi', 'lm10', 'leo'], hint: 'GOAT 🐐' },
    { name: 'Litton Das', sport: 'cricket', aliases: ['litton', 'liton'], hint: 'BD classy opener 🇧🇩' },
    { name: 'Luka Modrić', sport: 'football', aliases: ['modric'], hint: 'Outside-boot king' },
    { name: 'Brian Lara', sport: 'cricket', aliases: ['lara'], hint: '400* legend' },
  ],
  M: [
    { name: 'Mashrafe Mortaza', sport: 'cricket', aliases: ['mashrafe', 'mash'], hint: 'BD Captain 🇧🇩' },
    { name: 'Mahmudullah Riyad', sport: 'cricket', aliases: ['mahmudullah', 'riyad'], hint: 'Silent killer 🇧🇩' },
    { name: 'Mohamed Salah', sport: 'football', aliases: ['salah', 'mo salah'], hint: 'Egyptian King' },
    { name: 'Diego Maradona', sport: 'football', aliases: ['maradona'], hint: 'Hand of God' },
  ],
  N: [
    { name: 'Neymar Jr', sport: 'football', aliases: ['neymar', 'njr'], hint: 'Samba skills' },
    { name: 'Manuel Neuer', sport: 'football', aliases: ['neuer'], hint: 'Sweeper keeper' },
    { name: 'Nicholas Pooran', sport: 'cricket', aliases: ['pooran'], hint: 'Six machine' },
    { name: 'Mushfiqur Rahim', sport: 'cricket', aliases: ['mushfiq', 'mushfiqur'], hint: 'Mr. Dependable 🇧🇩' },
  ],
  O: [
    { name: 'Mesut Özil', sport: 'football', aliases: ['ozil', 'mesut ozil'], hint: 'Assist wizard' },
    { name: 'Victor Osimhen', sport: 'football', aliases: ['osimhen'], hint: 'Masked striker' },
    { name: 'Ollie Pope', sport: 'cricket', aliases: ['pope'], hint: 'England batter' },
    { name: 'Martin Ødegaard', sport: 'football', aliases: ['odegaard'], hint: 'Arsenal captain' },
  ],
  P: [
    { name: 'Pelé', sport: 'football', aliases: ['pele'], hint: '3× World Cup' },
    { name: 'Paul Pogba', sport: 'football', aliases: ['pogba'], hint: 'France star' },
    { name: 'Ricky Ponting', sport: 'cricket', aliases: ['ponting', 'punter'], hint: 'Punter' },
    { name: 'Pedri', sport: 'football', aliases: ['pedri'], hint: 'Barça golden boy' },
  ],
  Q: [
    { name: 'Quinton de Kock', sport: 'cricket', aliases: ['qdk', 'de kock'], hint: 'SA keeper-opener' },
    { name: 'Ricardo Quaresma', sport: 'football', aliases: ['quaresma'], hint: 'Trivela master' },
    { name: 'Abdul Qadir', sport: 'cricket', aliases: ['qadir'], hint: 'Spin magician' },
  ],
  R: [
    { name: 'Rohit Sharma', sport: 'cricket', aliases: ['rohit', 'hitman'], hint: 'Hitman' },
    { name: 'Ronaldinho', sport: 'football', aliases: ['ronaldinho'], hint: 'Pure joy' },
    { name: 'Sergio Ramos', sport: 'football', aliases: ['ramos'], hint: '92:48 header' },
    { name: 'Rashid Khan', sport: 'cricket', aliases: ['rashid'], hint: 'Afghan spin king' },
  ],
  S: [
    { name: 'Shakib Al Hasan', sport: 'cricket', aliases: ['shakib', 'sah75'], hint: '#1 All-rounder 🇧🇩' },
    { name: 'Sachin Tendulkar', sport: 'cricket', aliases: ['sachin', 'tendulkar'], hint: '100 centuries' },
    { name: 'Luis Suárez', sport: 'football', aliases: ['suarez'], hint: 'El Pistolero' },
    { name: 'Son Heung-min', sport: 'football', aliases: ['son', 'sonny'], hint: 'Spurs captain' },
  ],
  T: [
    { name: 'Tamim Iqbal', sport: 'cricket', aliases: ['tamim'], hint: 'BD opener 🇧🇩' },
    { name: 'Taskin Ahmed', sport: 'cricket', aliases: ['taskin'], hint: 'BD pace rocket 🇧🇩' },
    { name: 'Toni Kroos', sport: 'football', aliases: ['kroos'], hint: 'Pass perfection' },
    { name: 'Fernando Torres', sport: 'football', aliases: ['torres'], hint: 'El Niño' },
  ],
  U: [
    { name: 'Umar Akmal', sport: 'cricket', aliases: ['akmal'], hint: 'Pakistan batter' },
    { name: 'Umran Malik', sport: 'cricket', aliases: ['umran'], hint: '155 kmph express' },
    { name: 'Usman Khawaja', sport: 'cricket', aliases: ['khawaja'], hint: 'Aussie opener' },
    { name: 'Samuel Umtiti', sport: 'football', aliases: ['umtiti'], hint: '2018 WC header' },
  ],
  V: [
    { name: 'Virgil van Dijk', sport: 'football', aliases: ['van dijk', 'vvd'], hint: 'Liverpool wall' },
    { name: 'Federico Valverde', sport: 'football', aliases: ['valverde'], hint: 'Rocket shot' },
    { name: 'Virender Sehwag', sport: 'cricket', aliases: ['sehwag'], hint: 'Multan Sultan' },
    { name: 'Marco Verratti', sport: 'football', aliases: ['verratti'], hint: 'Italian engine' },
  ],
  W: [
    { name: 'Wasim Akram', sport: 'cricket', aliases: ['wasim'], hint: 'Sultan of Swing' },
    { name: 'Shane Warne', sport: 'cricket', aliases: ['warne'], hint: 'Ball of the Century' },
    { name: 'Wayne Rooney', sport: 'football', aliases: ['rooney'], hint: 'Man Utd legend' },
    { name: 'Kyle Walker', sport: 'football', aliases: ['walker'], hint: 'Speed demon' },
  ],
  X: [
    { name: 'Xavi Hernández', sport: 'football', aliases: ['xavi'], hint: 'Tiki-taka brain' },
    { name: 'Xabi Alonso', sport: 'football', aliases: ['xabi', 'alonso'], hint: 'Long-ball king' },
    { name: 'Granit Xhaka', sport: 'football', aliases: ['xhaka'], hint: 'Long-shot cannon' },
  ],
  Y: [
    { name: 'Lamine Yamal', sport: 'football', aliases: ['yamal'], hint: 'Barça prodigy' },
    { name: 'Yuvraj Singh', sport: 'cricket', aliases: ['yuvraj', 'yuvi'], hint: '6 sixes icon' },
    { name: 'Yousuf Youhana', sport: 'cricket', aliases: ['mohammad yousuf'], hint: 'Pakistan legend' },
  ],
  Z: [
    { name: 'Zinedine Zidane', sport: 'football', aliases: ['zidane', 'zizou'], hint: 'Volley legend' },
    { name: 'Zaheer Khan', sport: 'cricket', aliases: ['zaheer'], hint: 'Swing specialist' },
    { name: 'Hakim Ziyech', sport: 'football', aliases: ['ziyech'], hint: 'Left-foot magic' },
  ],
};

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const CALL_TRUTH_ROAST_PROMPTS: string[] = [
  '2026-er kon friend shobcheye beshi "bKash server down" diye chanda baki rakhse? 😂💸',
  'Ai call-e ke shobcheye agey "Ammu dakche" bole vaghbe? 📵',
  'Free BBQ + Paratha dile tomar highest record koyta paratha? Be honest! 🫓',
  'Sing 2 lines of "Hookah Bar" or "Laage Ura Dhura" RIGHT NOW on the call! 🎤🔥',
  '2026-er shobcheye funniest university / rooftop memory bolo! 👑',
  '2027-e kon 1ta bad habit chharba (no lying allowed!)? 😅',
  'Messi নাকি Ronaldo — ar Cricket-e Shakib নাকি Kohli? 1 second-e answer dao! ⚽🏏',
  'Say the first letter of your secret 2026 crush on voice! 👀',
  'Who on this rooftop would survive a Dhaka traffic jam best? 🛵',
  'Give a 10-second emotional Oscar speech thanking your squad for 2026! 🏆',
  'Tell everyone the weirdest excuse you ever used to skip a 8:00 AM class! 😴',
  'Shout "HAPPY NEW YEAR 2027, DHAKA!" loud enough to wake the neighbors! 🎆',
];

export function getPlayersForLetter(letter: string, category: PlayerCategory): PlayerEntry[] {
  const list = AZ_PLAYERS_DB[letter.toUpperCase()] || [];
  if (category === 'both') return list;
  const filtered = list.filter((p) => p.sport === category);
  return filtered.length ? filtered : list;
}

export function checkPlayerGuess(
  letter: string,
  category: PlayerCategory,
  rawGuess: string
): { matched: boolean; matchedName?: string } {
  const L = (letter || '').toUpperCase().slice(0, 1);
  const g = (rawGuess || '').trim().toLowerCase().replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ');
  if (!g || g.length < 3) return { matched: false };

  const candidates = getPlayersForLetter(L, category);
  for (const c of candidates) {
    const cname = c.name.toLowerCase().replace(/[^a-z\s]/g, '');
    if (cname === g || cname.includes(g) || g.includes(cname)) {
      return { matched: true, matchedName: c.name };
    }
    for (const a of c.aliases || []) {
      const al = a.toLowerCase().replace(/[^a-z\s]/g, '');
      if (al && (al === g || g.includes(al))) {
        return { matched: true, matchedName: c.name };
      }
    }
  }
  // Friendly fallback: if the guess starts with the target letter and looks like a real multi-char name, let asker award or reject
  return { matched: false };
}
