// Authentic Pavagadh Parikrama 44 km Route Data
// Walked clockwise (hill on the right hand). Angles follow the real compass bearing of each place from the summit;
// km values are proportional to position on the ring, so treat them as approximate.

import { trailR, CLIMB } from './layout.js';
export const TOTAL_KM = 44.0;

export const STOPS = [
  {
    id: 'vagheshwari-start',
    order: 1,
    km: 0.0,
    angle: -1.0123, // bearing 32 deg from north
    day: 1, hour: 6,
    type: 'temple',
    color: 0xff8c00,
    badge: 'Start • Shakti Shrine',
    name: 'Vagheshwari Mata Mandir',
    subtitle: 'Starting point of the 44 km Parikrama, at the foothill in Champaner',
    description:
      'Pilgrims gather here at dawn to take the sacred Sankalp (vow), apply kumkum tilak, ring the brass temple bell, and begin the circumambulation around the holy Pavagadh Hill chanting "Jay Maa Mahakali!"',
    actions: [
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The resonant bell echoes across the foothills of Pavagadh!' },
      { id: 'tilak', label: '🕉️ Take Tilak & Sankalp', punya: 25, stamina: 10, water: 0, msg: 'Sankalp taken! May Maa Mahakali bless your 44 km journey.' },
      { id: 'prasad', label: '🥥 Offer Coconut & Prasad', punya: 30, stamina: 5, water: 5, msg: 'Offering accepted. Blessed prasad fills you with devotion.' }
    ]
  },  {
    id: 'camp-taleti',
    order: 2,
    km: 2.9,
    angle: -0.5934, // bearing 56 deg from north
    day: 1, hour: 7.5,
    type: 'camp',
    color: 0x2ecc71,
    badge: 'Seva Camp 1',
    name: 'Taleti Jal & Chai Seva Camp',
    subtitle: 'Free Community Water, Masala Chai & Rest Canopy',
    description:
      'Run by local volunteers and the Parikrama Seva Samiti. Cool earthen matka water, steaming masala chai, and shady canopies welcome walking yatris.',
    actions: [
      { id: 'water', label: '💧 Refill Water (Matka Jal)', punya: 5, stamina: 10, water: 100, msg: 'Cool earthen-pot water completely refreshes your hydration!' },
      { id: 'chai', label: '☕ Drink Masala Chai & Rest', punya: 10, stamina: 35, water: 20, msg: 'Warm spiced chai energizes you for the trail ahead.' }
    ]
  },  {
    id: 'taplalav-hanuman',
    order: 3,
    km: 5.5,
    angle: -0.2269, // bearing 77 deg from north
    day: 1, hour: 9,
    type: 'temple',
    color: 0xff5722,
    badge: 'Temple Darshan',
    name: 'Taplavav Shri Hanumanji Mandir',
    subtitle: 'Ancient Hanuman Shrine in the forest east of the hill',
    description:
      'Devotees pause under the forest trees to offer sindoor, recite Hanuman Chalisa, and draw strength for the long forest stretch ahead.',
    actions: [
      { id: 'bell', label: '🔔 Ring Brass Bell', punya: 15, stamina: 0, water: 0, msg: 'Jay Bajrangbali! The bell rings across the forest.' },
      { id: 'chalisa', label: '🙏 Recite Hanuman Chalisa', punya: 35, stamina: 15, water: 0, msg: 'Your spirit feels fearless and steady for the pilgrimage.' },
      { id: 'water', label: '💦 Wash Face with Cool Water', punya: 5, stamina: 15, water: 40, msg: 'Fresh forest water cools your face.' }
    ]
  },  {
    id: 'chhatardivav-shiv',
    order: 4,
    km: 8.7,
    angle: 0.2269, // bearing 103 deg from north
    day: 1, hour: 11,
    type: 'temple',
    color: 0xffb300,
    badge: 'Historic Shiva Temple',
    name: 'Chhatardivav Shri Shiv Mandir',
    subtitle: 'Ancient Stepwell (Vav) & Lord Shiva Shrine',
    description:
      'One of the revered historic sites on the Champaner-Pavagadh circuit. Pilgrims perform Jal Abhishek on the Shivling chanting "Om Namah Shivaya".',
    actions: [
      { id: 'abhishek', label: '🪔 Perform Jal Abhishek', punya: 40, stamina: 10, water: -10, msg: 'Har Har Mahadev! Sacred water poured over the Shivling.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The peaceful chime lingers inside the stone mandap.' }
    ]
  },  {
    id: 'camp-jungle',
    order: 5,
    km: 11.7,
    angle: 0.6632, // bearing 128 deg from north
    day: 1, hour: 13,
    type: 'camp',
    color: 0x2ecc71,
    badge: 'Seva Camp 2 • Maha Prasad',
    name: 'Forest Path Bhojan & Medical Camp',
    subtitle: 'Free Midday Maha Prasad Meal & First-Aid Tent',
    description:
      'Volunteers serve hot khichdi, kadhi, puri, and sweet shira to thousands of pilgrims. A medical desk provides bandages, ORS, and foot care.',
    actions: [
      { id: 'bhojan', label: '🍲 Eat Maha Prasad (Lunch)', punya: 20, stamina: 100, water: 50, msg: 'Delicious hot Maha Prasad restores your full stamina!' },
      { id: 'ors', label: '🩹 Medical Tent & ORS Drink', punya: 10, stamina: 30, water: 100, msg: 'Feet cared for and hydration fully restored.' }
    ]
  },  {
    id: 'kot-kali',
    order: 6,
    km: 15.2,
    angle: 1.1519, // bearing 156 deg from north
    day: 1, hour: 15,
    type: 'temple',
    color: 0xe63946,
    badge: 'Forest Devi Shrine',
    name: 'Kot Kali Mata Mandir',
    subtitle: 'Forest shrine of Maa Mahakali and Kaal Bhairav Dada',
    description:
      'As the afternoon sun softens, yatris reach this serene Devi shrine surrounded by ancient trees. Pilgrims light earthen diyas and pray for a safe night halt.',
    actions: [
      { id: 'diya', label: '🪔 Light Earthen Diya', punya: 35, stamina: 10, water: 0, msg: 'A warm flame glows at Kot Kali Mata Mandir.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'Jay Maa Kali! The forest echoes with devotion.' }
    ]
  },
  {
    id: 'siddhnath-shiv',
    order: 7,
    km: 20.9,
    angle: 1.9722, // bearing 203 deg from north
    day: 1, hour: 17.4,
    type: 'temple',
    color: 0xffb300,
    badge: 'Shiva Temple',
    name: 'Siddhnath Mahadev Mandir',
    subtitle: 'The last temple before the Tajpura night halt',
    description:
      'The light turns golden as yatris offer water at Siddhnath Mahadev and gather for the last stretch to Tajpura.',
    actions: [
      { id: 'abhishek', label: '🪔 Perform Jal Abhishek', punya: 40, stamina: 10, water: -10, msg: 'Har Har Mahadev! Sacred water poured over the Shivling.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The bell rings softly through the trees.' },
      { id: 'rest', label: '🧘 Sit in Silence', punya: 25, stamina: 30, water: 0, msg: 'Om Namah Shivaya. Your breath slows and your legs recover.' }
    ]
  },  {
    id: 'tajpur-night-stay',
    order: 8,
    km: 25.8,
    angle: 2.6704, // bearing 243 deg from north
    day: 1, hour: 19.6,
    type: 'night',
    color: 0x9b59b6,
    badge: 'Night Halt • Mega Tent City',
    name: 'Tajpura Narayan Dham Night Stay',
    subtitle: 'Narayan Bapu Ashram Area — Tents, Campfire, Dinner & Dayro',
    description:
      'The heart of the 2-day Pavagadh Parikrama! Hundreds of pilgrims rest in large white & saffron tents, enjoy hot dinner Maha Prasad, gather around warm campfires, and listen to soulful Gujarati Dayro & bhajans under the stars.',
    actions: [
      { id: 'dayro', label: '🎶 Join Gujarati Dayro & Bhajans', punya: 45, stamina: 20, water: 0, msg: 'Soulful Dayro & folk bhajans fill the starry Tajpura night!' },
      { id: 'dinner', label: '🍽️ Night Maha Prasad Dinner', punya: 20, stamina: 80, water: 80, msg: 'Warm community dinner refreshes every pilgrim.' },
      { id: 'sleep', label: '⛺ Sleep in Tent (Advance to Day 2 Dawn)', punya: 30, stamina: 100, water: 100, advanceToDawn: true, msg: 'You rest peacefully in the camp tent. Day 2 dawns bright!' }
    ]
  },  {
    id: 'camp-chhas',
    order: 9,
    km: 31.8,
    angle: -2.7576, // bearing 292 deg from north
    day: 2, hour: 8,
    type: 'camp',
    color: 0x2ecc71,
    badge: 'Seva Camp 3 • Refreshment',
    name: 'Chhas & Nasta Seva Camp',
    subtitle: 'Cooling Buttermilk (Chhas), Water & Shade on the Second Morning',
    description:
      'The first camp of the second morning. Volunteers offer chilled masala chhas (buttermilk) and encouraging cheers of "Jay Maa Mahakali!"',
    actions: [
      { id: 'chhas', label: '🥛 Drink Chilled Masala Chhas', punya: 15, stamina: 50, water: 100, msg: 'Refreshing Gujarati chhas cools you down instantly!' },
      { id: 'rest', label: '🪑 Rest Under Shade Canopy', punya: 5, stamina: 40, water: 10, msg: 'Legs rested and ready for the final stretch!' }
    ]
  },
  {
    id: 'kedareshwar-shiv',
    order: 10,
    km: 37.4,
    angle: -1.9548, // bearing 338 deg from north
    day: 2, hour: 10,
    type: 'temple',
    color: 0xffb300,
    badge: 'Day 2 • Dhaba Dungri',
    name: 'Kedareshwar Mahadev, Dhaba Dungri',
    subtitle: 'Hill shrine on the northern side of Pavagadh',
    description:
      'The second day belongs to Mahadev. Yatris stop at Dhaba Dungri, where Kedareshwar Mahadev is worshipped.',
    actions: [
      { id: 'abhishek', label: '🪔 Perform Jal Abhishek', punya: 40, stamina: 10, water: -10, msg: 'Har Har Mahadev! Sacred water poured over the Shivling.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The bell rings softly through the trees.' },
      { id: 'rest', label: '🧘 Sit in Silence', punya: 25, stamina: 30, water: 0, msg: 'Om Namah Shivaya. Your breath slows and your legs recover.' }
    ]
  },
  {
    id: 'gupteshwar-shiv',
    order: 11,
    km: 39.5,
    angle: -1.6581, // bearing 355 deg from north
    day: 2, hour: 11.5,
    type: 'temple',
    color: 0xffb300,
    badge: 'Day 2 • Shiva Temple',
    name: 'Gupteshwar Mahadev',
    subtitle: 'Shrine below the northern cliffs',
    description:
      'Close under the cliffs of Pavagadh, the sangh pauses at Gupteshwar Mahadev before the final stretch.',
    actions: [
      { id: 'abhishek', label: '🪔 Perform Jal Abhishek', punya: 40, stamina: 10, water: -10, msg: 'Har Har Mahadev! Sacred water poured over the Shivling.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The bell rings softly through the trees.' },
      { id: 'rest', label: '🧘 Sit in Silence', punya: 25, stamina: 30, water: 0, msg: 'Om Namah Shivaya. Your breath slows and your legs recover.' }
    ]
  },
  {
    id: 'khuneshwar-shiv',
    order: 12,
    km: 41.7,
    angle: -1.3439, // bearing 13 deg from north
    day: 2, hour: 13,
    type: 'temple',
    color: 0xffb300,
    badge: 'Day 2 • Forest Shiva Shrine',
    name: 'Khuneshwar Mahadev',
    subtitle: 'Forest shrine known for its monsoon waterfall',
    description:
      'The last of the three Shiva shrines of Day 2. In the monsoon a waterfall runs beside it.',
    actions: [
      { id: 'abhishek', label: '🪔 Perform Jal Abhishek', punya: 40, stamina: 10, water: -10, msg: 'Har Har Mahadev! Sacred water poured over the Shivling.' },
      { id: 'bell', label: '🔔 Ring Temple Bell', punya: 15, stamina: 0, water: 0, msg: 'The bell rings softly through the trees.' },
      { id: 'rest', label: '🧘 Sit in Silence', punya: 25, stamina: 30, water: 0, msg: 'Om Namah Shivaya. Your breath slows and your legs recover.' }
    ]
  },  {
    id: 'vagheshwari-finish',
    order: 13,
    km: 44.0,
    angle: -1.0123, // bearing 32 deg from north
    day: 2, hour: 16.5,
    type: 'temple',
    color: 0xff9800,
    badge: 'Purnahuti • Completion',
    name: 'Vagheshwari Mata (Parikrama Finish)',
    subtitle: 'Complete the Sacred 44 km Circle',
    description:
      'Return to Vagheshwari Mata Mandir to complete your sacred Pavagadh Parikrama. Receive the final blessings and celebrate with fellow yatris!',
    actions: [
      { id: 'finish', label: '🙏 Complete Parikrama (Purnahuti)', punya: 120, stamina: 50, water: 50, isFinal: true, msg: 'Parikrama Sampurna! Jay Maa Mahakali!' }
    ]
  },  {
    id: 'mahakali-summit',
    order: 14,
    km: 44.0,
    angle: -0.7679, // bearing 46 deg from north
    day: 2, hour: 17.6,
    isSummit: true, optional: true,
    type: 'temple',
    color: 0xffd700,
    badge: 'After the Parikrama • Summit Darshan',
    name: 'Shree Mahakali Mataji Temple',
    subtitle: 'Optional climb: Shakti Peeth at the top of Pavagadh',
    description:
      'High atop the ancient volcanic peak sits the grand red-and-gold shrine of Maa Mahakali. Pilgrims ring the great temple bell, offer red chunri & coconut, light diyas, and behold the breathtaking panorama of Gujarat below.',
    actions: [
      { id: 'aarti', label: '🪔 Perform Mahakali Aarti', punya: 100, stamina: 30, water: 0, msg: 'Jay Maa Mahakali! The summit glows with divine energy.' },
      { id: 'bell', label: '🔔 Ring Grand Summit Bell', punya: 40, stamina: 0, water: 0, msg: 'The powerful chime carries across the entire Pavagadh valley!' },
      { id: 'chunri', label: '🌺 Offer Red Chunri & Coconut', punya: 60, stamina: 20, water: 20, msg: 'Maa Mahakali blesses you with peace, strength, and devotion.' }
    ]
  }
];

const OFF = {'vagheshwari-start': 16, 'camp-taleti': 15, 'taplalav-hanuman': 48, 'chhatardivav-shiv': -45, 'camp-jungle': 17, 'kot-kali': 62, 'siddhnath-shiv': -52, 'tajpur-night-stay': 40, 'camp-chhas': -16, 'kedareshwar-shiv': 55, 'gupteshwar-shiv': -42, 'khuneshwar-shiv': 34, 'vagheshwari-finish': 16, 'mahakali-summit': 0};
for (const s of STOPS) {
  s.off = OFF[s.id];
  if (s.isSummit) { s.angle = CLIMB; s.radius = 6; } else s.radius = trailR(s.angle) + s.off;
}

export function getStopWorldPos(stop) {
  return {
    x: Math.cos(stop.angle) * stop.radius,
    z: Math.sin(stop.angle) * stop.radius
  };
}
