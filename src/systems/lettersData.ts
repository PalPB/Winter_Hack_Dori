import type { ChapterId } from '../types';

export interface BaLetterData {
  chapterId: ChapterId;
  title: string;
  festival: string;
  moral: string;
  voiceLine: string;
  opening: string;
  childhoodStory: string;
  kindChoiceLine: string;
  defaultChoiceLine: string;
  closing: string;
  cliffhanger: string;
  silhouetteSvg: string;
}

export interface PassportStampInfo {
  chapterId: ChapterId;
  festival: string;
  region: string;
  moral: string;
  icon: string;
  color: string;
}

export const PASSPORT_STAMPS: PassportStampInfo[] = [
  { chapterId: 'ch1_ahmedabad', festival: 'Uttarayan', region: 'Old Ahmedabad', moral: 'Compassion', icon: '🪁', color: '#e07a24' },
  { chapterId: 'ch2_punjab', festival: 'Lohri', region: 'Punjab Village', moral: 'Courage', icon: '🔥', color: '#c44536' },
  { chapterId: 'ch3_tamilnadu', festival: 'Pongal', region: 'Tamil Nadu', moral: 'Gratitude', icon: '🌾', color: '#2e8b57' },
  { chapterId: 'ch4_assam', festival: 'Magh Bihu', region: 'Assam', moral: 'Togetherness', icon: '🏮', color: '#1e847f' },
  { chapterId: 'ch5_prayagraj', festival: 'Magh Mela', region: 'Prayagraj', moral: 'Discipline', icon: '🪔', color: '#d49a2a' },
  { chapterId: 'ch6_finale', festival: 'Republic Day', region: 'One India', moral: 'Unity', icon: '🇮🇳', color: '#ff9933' },
];

export const BA_LETTERS: Record<string, BaLetterData> = {
  ch1_ahmedabad: {
    chapterId: 'ch1_ahmedabad',
    title: 'Letter from Ba — Skies of Old Ahmedabad',
    festival: 'Uttarayan • Compassion',
    moral: 'Compassion',
    voiceLine: '“Look up at the evening kites, beta… the sky only feels wide when we leave room for every wing.”',
    opening: 'My dearest beta,',
    childhoodStory:
      'When I was your age on this very terrace, I cried when my favourite yellow kite snapped. My father pointed to a tiny sparrow resting on the chabutro and said: a kite can be bought again tomorrow, but a living wing cannot.',
    kindChoiceLine:
      'Today I saw you pause without hesitation to help someone in need — that warm star you earned shines brighter than any trophy kite.',
    defaultChoiceLine:
      'Today you cleared the sharp strings from our Pol so every bird can fly free at dawn.',
    closing: 'Keep this Compassion patch close to your heart. — Your Ba',
    cliffhanger: 'The next patch is already glowing warm inside my Memory Box… I can almost smell woodsmoke and roasted peanuts.',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f0932b"/><stop offset="100%" stop-color="#4a2232"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g1)"/>
      <circle cx="255" cy="36" r="18" fill="#ffe599" opacity="0.85"/>
      <polygon points="82,22 96,36 82,50 68,36" fill="#1b1826"/><path d="M82,50 Q92,66 76,78" stroke="#1b1826" fill="none" stroke-width="1.5"/>
      <polygon points="154,14 164,25 154,36 144,25" fill="#1b1826"/>
      <path d="M205,40 Q212,33 219,40 Q226,33 233,40" stroke="#ffeaa7" stroke-width="2.2" fill="none"/>
      <path d="M0,110 L0,76 L46,76 L46,62 L92,62 L92,82 L148,82 L148,58 L196,58 L196,74 L250,74 L250,64 L320,64 L320,110 Z" fill="#1b1826"/>
    </svg>`,
  },
  ch2_punjab: {
    chapterId: 'ch2_punjab',
    title: 'Letter from Ba — Embers of Punjab',
    festival: 'Lohri • Courage',
    moral: 'Courage',
    voiceLine: '“Listen to the dhol fading into the mustard fields… courage is simply warmth shared in the dark.”',
    opening: 'My brave little traveller,',
    childhoodStory:
      'Years ago, a cold wind blew through a Punjabi village where I spent Lohri with my sister. I was shy and afraid to step near the tall bonfire, until an elder pressed warm rewri into my palm and told me the song of Dulla Bhatti.',
    kindChoiceLine:
      'I heard how you shared your last sweet with a hungry child by the courtyard — that quiet kindness takes the truest courage of all.',
    defaultChoiceLine:
      'You gathered every lost winter bundle so no child in the village had to shiver tonight.',
    closing: 'May the Courage patch keep your spirit steady. — Your Ba',
    cliffhanger: 'The next patch is already glowing green and gold… can you hear the dawn conch and sugarcane leaves rustling south?',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2c2448"/><stop offset="65%" stop-color="#a83b2d"/><stop offset="100%" stop-color="#f0932b"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g2)"/>
      <circle cx="160" cy="78" r="32" fill="#ffbe55" opacity="0.35"/>
      <path d="M160,36 Q178,60 172,82 Q160,72 148,82 Q142,60 160,36 Z" fill="#ffe066"/>
      <path d="M160,50 Q169,66 165,82 L155,82 Q151,66 160,50 Z" fill="#ff6b2b"/>
      <circle cx="95" cy="30" r="2" fill="#ffe08a"/><circle cx="140" cy="24" r="2.2" fill="#ffe08a"/><circle cx="185" cy="22" r="2" fill="#ffe08a"/><circle cx="225" cy="34" r="1.8" fill="#ffe08a"/>
      <path d="M0,110 L0,82 L120,82 L160,86 L200,82 L320,82 L320,110 Z" fill="#1c1418"/>
    </svg>`,
  },
  ch3_tamilnadu: {
    chapterId: 'ch3_tamilnadu',
    title: 'Letter from Ba — Sunlight of Tamil Nadu',
    festival: 'Pongal • Gratitude',
    moral: 'Gratitude',
    voiceLine: '“When the clay pot boils over, beta, it is the earth smiling back at every hand that tended it.”',
    opening: 'My thoughtful beta,',
    childhoodStory:
      'On my first visit south during Pongal, I watched women draw glowing white kolams at dawn before the sun had even touched the palm fronds. They told me the rice flour feeds the ants too — even our doorstep art is an offering of thanks.',
    kindChoiceLine:
      'When you paused to help a tired farmer carry water and share your warmth, the whole courtyard felt brighter.',
    defaultChoiceLine:
      'From the irrigated paddies to the garlanded bullock, you honoured every hand behind our daily meal.',
    closing: 'Carry this Gratitude patch wherever you eat and travel. — Your Ba',
    cliffhanger: 'The next patch is already glowing in crimson and white… bamboo fires are rising beside the Brahmaputra.',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b9c8c"/><stop offset="100%" stop-color="#f6c93b"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g3)"/>
      <circle cx="160" cy="54" r="26" fill="#fff5cc" opacity="0.88"/>
      <path d="M55,110 Q60,62 66,34" stroke="#1b2b20" stroke-width="5" fill="none"/>
      <path d="M66,34 Q42,26 28,44 M66,34 Q88,24 102,42 M66,34 Q64,14 48,18" stroke="#1b2b20" stroke-width="3.5" fill="none"/>
      <ellipse cx="160" cy="86" rx="18" ry="14" fill="#2c1c14"/><ellipse cx="160" cy="72" rx="13" ry="6" fill="#fffdf5"/>
      <path d="M0,110 L0,90 L320,90 L320,110 Z" fill="#1b2b20"/>
    </svg>`,
  },
  ch4_assam: {
    chapterId: 'ch4_assam',
    title: 'Letter from Ba — Feast of Assam',
    festival: 'Magh Bihu • Togetherness',
    moral: 'Togetherness',
    voiceLine: '“A feast is never measured by how full the table is, beta — only by whether every chair has a friend.”',
    opening: 'My kind-hearted beta,',
    childhoodStory:
      'I still remember sitting on a woven mat beside a Meji fire in Assam, eating warm til pitha off a fresh banana leaf while Bihu drums echoed through the bamboo groves. No one asked who you were — they only asked if you had eaten enough.',
    kindChoiceLine:
      'You made sure the lonely elder had the warmest seat at the banana-leaf feast — that is the heart of Togetherness.',
    defaultChoiceLine:
      'Walking beside the elder to the Meji fire reminded the whole village that no one belongs on the outside.',
    closing: 'Stitch this Togetherness patch beside the others. — Your Ba',
    cliffhanger: 'One winter patch remains… a gentle silver mist is calling from the sacred rivers of Prayagraj.',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e6f6b"/><stop offset="100%" stop-color="#e08a38"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g4)"/>
      <polygon points="160,26 184,86 136,86" fill="#2a1c14"/>
      <path d="M160,18 Q172,38 166,52 Q160,44 154,52 Q148,38 160,18 Z" fill="#ffd166"/>
      <rect x="42" y="64" width="46" height="24" fill="#1a241c"/><polygon points="36,64 65,42 94,64" fill="#1a241c"/>
      <rect x="232" y="64" width="46" height="24" fill="#1a241c"/><polygon points="226,64 255,42 284,64" fill="#1a241c"/>
      <path d="M0,110 L0,86 L320,86 L320,110 Z" fill="#162119"/>
    </svg>`,
  },
  ch5_prayagraj: {
    chapterId: 'ch5_prayagraj',
    title: 'Letter from Ba — Mist of Prayagraj',
    festival: 'Magh Mela • Discipline',
    moral: 'Discipline',
    voiceLine: '“When the river mist grows still, beta, you can finally hear what truly matters.”',
    opening: 'My peaceful beta,',
    childhoodStory:
      'At dawn by the Triveni Sangam, my grandmother taught me to light a tiny leaf diya and watch it drift into the mist. She said discipline is not harshness — it is gently letting go of noise so our hands stay steady for others.',
    kindChoiceLine:
      'Sharing warm khichdi and guiding a weary traveller with calm patience earned you another glowing Warmth Star.',
    defaultChoiceLine:
      'Through quiet seva along the riverbank, you discovered the strength hidden in stillness.',
    closing: 'All five patches now shine on our quilt. Come home to Ahmedabad for 26 January. — Your Ba',
    cliffhanger: 'All five patches are glowing in unison! The Tricolour awaits in Old Ahmedabad…',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3c5a82"/><stop offset="65%" stop-color="#e8b888"/><stop offset="100%" stop-color="#234866"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g5)"/>
      <circle cx="160" cy="48" r="20" fill="#fff0c4" opacity="0.82"/>
      <rect x="0" y="66" width="320" height="44" fill="#1b3c54" opacity="0.88"/>
      <ellipse cx="95" cy="84" rx="8" ry="3" fill="#ffd166"/><circle cx="95" cy="80" r="3" fill="#fff5cc"/>
      <ellipse cx="160" cy="90" rx="9" ry="3.5" fill="#ffd166"/><circle cx="160" cy="85" r="3.5" fill="#fff5cc"/>
      <ellipse cx="228" cy="82" rx="7" ry="3" fill="#ffd166"/><circle cx="228" cy="78" r="2.8" fill="#fff5cc"/>
    </svg>`,
  },
  ch6_finale: {
    chapterId: 'ch6_finale',
    title: 'Letter from Ba — One Thread, One India',
    festival: 'Republic Day • Unity',
    moral: 'Unity',
    voiceLine: '“Look at every friend standing beneath one sky — different festivals, one thread.”',
    opening: 'My dearest beta,',
    childhoodStory:
      'Every patch on this winter quilt came from a different corner of India, stitched with different colours and songs. Yet when winter arrives, it is their stitch together that keeps us warm.',
    kindChoiceLine:
      'Every kind choice you made along the road wove extra gold into our quilt — the whole Pol is smiling with you.',
    defaultChoiceLine:
      'Today you brought Gujarat, Punjab, Tamil Nadu, Assam, and Prayagraj into one courtyard of song and friendship.',
    closing: 'Never forget that every small kindness adds another thread to our nation. — With all my love, Ba',
    cliffhanger: 'Listen closely… if you find all 6 golden Memory Feathers hidden across the chapters, a secret door in Ba’s Attic will open.',
    silhouetteSvg: `<svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g6" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff9933"/><stop offset="50%" stop-color="#fff8ea"/><stop offset="100%" stop-color="#138808"/></linearGradient></defs>
      <rect width="320" height="110" rx="10" fill="url(#g6)"/>
      <circle cx="160" cy="54" r="14" fill="none" stroke="#000080" stroke-width="2.5"/>
      <line x1="160" y1="20" x2="160" y2="96" stroke="#1b263b" stroke-width="3"/>
      <path d="M0,110 L0,84 L320,84 L320,110 Z" fill="#1b263b"/>
    </svg>`,
  },
};

export const BA_NAVRATRI_MEMORY = {
  title: "Ba's Navratri Memory — The Garba Circle",
  subtitle: 'Autumn Nights in Old Ahmedabad (Navratri, not Winter)',
  story:
    '“Before winter’s Uttarayan kites ever fill the sky, autumn brings Navratri to our Pol. We place a lit earthen garbo lamp in the centre, dress in mirror-worked chaniya choli and kediyu, and step in concentric circles — three claps, a graceful turn, and dandiya sticks clicking in pairs while the dholi and singer keep the night alive.”',
  note: 'Garba belongs to Navratri — that is why we honour it here in Ba’s Memory Book and during the Republic Day cultural evening showcase!',
};

export const BA_ATTIC_SECRET_LETTER = {
  title: "Ba's Attic — The Last Golden Letter",
  subtitle: 'Unlocked by gathering all 6 Memory Feathers',
  body: [
    'Beta, if you are holding all six golden feathers in my quiet attic, then you followed the golden thread all the way home.',
    'That golden bird was never just a story. Whenever someone chooses compassion on a crowded rooftop, courage beside a cold fire, gratitude at a harvest pot, togetherness at a feast, or quiet discipline by a misty river, a single golden feather falls into the world.',
    'One day, when you tell these winter stories to children of your own, hand them this wooden firki and tell them: India is not merely a map of places — it is a quilt of kindnesses we stitch every single day.',
    'With endless warmth, — Your Ba',
  ],
};
