/**
 * Starry Fables — Local Constellation & Ancient Fables Library
 * 100% locally stored J2000 star coordinates, accurate stick figures,
 * stargazing guides, fun facts, and read-aloud ancient stories.
 */

const ConstellationData = (() => {
  // Spectral color palette for realistic star rendering
  const STAR_COLORS = {
    O: '#9bb8ff',
    B: '#b4ccff',
    A: '#e4eeff',
    F: '#fff8ea',
    G: '#ffe8b6',
    K: '#ffcb86',
    M: '#ff9d6b',
  };

  /**
   * 24 iconic constellations spanning Northern, Equatorial, and Southern skies
   * across all four seasons, with accurate J2000 star positions.
   */
  const CONSTELLATIONS = [
    {
      id: 'orion',
      name: 'Orion',
      meaning: 'The Great Hunter',
      culture: 'Ancient Greek',
      season: 'Winter',
      hemisphere: 'Equatorial (Visible Worldwide)',
      symbol: '🏹',
      accentColor: '#7dc4ff',
      center: { ra: 5.55, dec: 2.5 },
      radius: 15,
      stars: [
        { name: 'Betelgeuse', ra: 5.919, dec: 7.407, mag: 0.45, color: 'M' }, // 0: left shoulder
        { name: 'Bellatrix', ra: 5.419, dec: 6.350, mag: 1.64, color: 'B' },  // 1: right shoulder
        { name: 'Alnitak', ra: 5.679, dec: -1.943, mag: 1.77, color: 'O' },   // 2: belt left
        { name: 'Alnilam', ra: 5.603, dec: -1.202, mag: 1.69, color: 'B' },   // 3: belt center
        { name: 'Mintaka', ra: 5.533, dec: -0.299, mag: 2.23, color: 'O' },   // 4: belt right
        { name: 'Saiph', ra: 5.796, dec: -9.670, mag: 2.09, color: 'B' },     // 5: left foot
        { name: 'Rigel', ra: 5.242, dec: -8.202, mag: 0.13, color: 'B' },     // 6: right foot
        { name: 'Meissa', ra: 5.585, dec: 9.934, mag: 3.39, color: 'O' },     // 7: head
        { name: 'Hatysa', ra: 5.590, dec: -5.910, mag: 2.77, color: 'O' },    // 8: sword tip (near Orion Nebula)
        { name: 'Tabit', ra: 4.830, dec: 6.961, mag: 3.19, color: 'F' },      // 9: shield/bow top
        { name: 'Pi4 Ori', ra: 4.853, dec: 5.605, mag: 3.69, color: 'B' },    // 10: shield mid
        { name: 'Pi5 Ori', ra: 4.904, dec: 2.441, mag: 3.72, color: 'B' },    // 11: shield bottom
        { name: 'Nu Ori', ra: 6.126, dec: 14.768, mag: 4.42, color: 'B' },    // 12: raised club
      ],
      lines: [
        [7, 0], [7, 1], [0, 1],
        [0, 2], [1, 4],
        [2, 3], [3, 4],
        [2, 5], [4, 6], [5, 6],
        [3, 8],
        [1, 10], [9, 10], [10, 11],
        [0, 12],
      ],
      spotTip:
        'Look for three bright, evenly spaced stars in a neat diagonal row—that is Orion’s Belt! Above it glows reddish-orange Betelgeuse, and below it shines icy blue-white Rigel.',
      funFact:
        'Hanging just below Orion’s Belt is the Orion Nebula, a glowing cosmic nursery where brand-new stars are being born right now!',
      story:
        'Long ago in ancient Greece, Orion was known as the greatest hunter on Earth, tall enough to stride through the deepest seas. He loved exploring the forests beside Artemis, the moonlit goddess of the hunt. But Orion grew proud and boasted that no creature on Earth could ever match him. Hearing his boast, Mother Earth sent a giant scorpion to humble the mighty hunter. After a fierce battle beneath the stars, Artemis grieved deeply for her fallen friend. She asked Zeus, king of the sky, to lift Orion into the heavens so he would never be forgotten. Zeus placed Orion among the winter stars with his gleaming belt and sword, and put the Scorpion on the exact opposite side of the sky—so even today, as Scorpius rises in the summer, Orion quietly slips below the horizon.',
    },

    {
      id: 'ursa-major',
      name: 'Ursa Major',
      meaning: 'The Great Bear (Big Dipper)',
      culture: 'Ancient Greek & World Lore',
      season: 'Spring (Circumpolar in North)',
      hemisphere: 'Northern Sky',
      symbol: '🐻',
      accentColor: '#f6c96b',
      center: { ra: 11.3, dec: 55.5 },
      radius: 17,
      stars: [
        { name: 'Dubhe', ra: 11.062, dec: 61.751, mag: 1.79, color: 'K' },     // 0: bowl top-front
        { name: 'Merak', ra: 11.031, dec: 56.382, mag: 2.37, color: 'A' },     // 1: bowl bottom-front
        { name: 'Phecda', ra: 11.897, dec: 53.695, mag: 2.44, color: 'A' },    // 2: bowl bottom-back
        { name: 'Megrez', ra: 12.257, dec: 57.033, mag: 3.31, color: 'A' },    // 3: bowl top-back
        { name: 'Alioth', ra: 12.900, dec: 55.960, mag: 1.77, color: 'A' },    // 4: handle 1
        { name: 'Mizar', ra: 13.399, dec: 54.925, mag: 2.27, color: 'A' },     // 5: handle 2
        { name: 'Alkaid', ra: 13.792, dec: 49.313, mag: 1.86, color: 'B' },    // 6: handle tip
        { name: 'Muscida', ra: 8.504, dec: 60.718, mag: 3.36, color: 'G' },    // 7: bear nose
        { name: 'Talitha', ra: 8.987, dec: 48.042, mag: 3.14, color: 'A' },    // 8: front paw
        { name: 'Tania Australis', ra: 10.372, dec: 41.499, mag: 3.06, color: 'M' }, // 9: mid paw
        { name: 'Alula Borealis', ra: 11.308, dec: 33.094, mag: 3.48, color: 'K' },  // 10: hind paw
      ],
      lines: [
        [0, 1], [1, 2], [2, 3], [3, 0], // Big Dipper bowl
        [3, 4], [4, 5], [5, 6],         // Big Dipper handle
        [0, 7], [7, 8], [1, 8],         // Bear head & front leg
        [1, 9], [2, 10],                // Bear legs
      ],
      spotTip:
        'Start by finding the famous Big Dipper—a giant ladle made of seven bright stars in the northern sky. Follow the two front stars of its bowl, Merak and Dubhe, straight to the North Star!',
      funFact:
        'Look closely at Mizar, the middle star in the Big Dipper’s handle—sharp eyes can spot its tiny companion star, Alcor, right beside it!',
      story:
        'In an ancient forest lived a gentle maiden named Callisto, who was so loved by the sky king Zeus that Zeus’s jealous queen, Hera, turned Callisto into a great shaggy bear. Years later, Callisto’s own son, Arcas, wandered into the woods as a young hunter. When the bear rushed forward with joy to hug her son, Arcas did not recognize his mother and raised his bow! Just in time, Zeus stepped in to save them both. He transformed Arcas into a little bear, grabbed both bears gently by their tails, and swung them high into the starry sky—which is why, people joke, the Great Bear in the sky has such an unusually long, swooping tail! Up in the north, Callisto circles forever beside her son, safe from harm.',
    },

    {
      id: 'ursa-minor',
      name: 'Ursa Minor',
      meaning: 'The Little Bear (Little Dipper)',
      culture: 'Ancient Greek',
      season: 'Summer (Visible All Year in North)',
      hemisphere: 'Northern Sky',
      symbol: '🧭',
      accentColor: '#9be7ff',
      center: { ra: 15.2, dec: 78.5 },
      radius: 12,
      stars: [
        { name: 'Polaris', ra: 2.530, dec: 89.264, mag: 1.98, color: 'F' },    // 0: North Star (tail tip)
        { name: 'Yildun', ra: 17.537, dec: 86.586, mag: 4.35, color: 'A' },    // 1: handle
        { name: 'Epsilon UMi', ra: 16.766, dec: 82.037, mag: 4.21, color: 'G' }, // 2: handle
        { name: 'Zeta UMi', ra: 15.734, dec: 77.794, mag: 4.29, color: 'A' },  // 3: bowl join
        { name: 'Eta UMi', ra: 16.292, dec: 75.755, mag: 4.95, color: 'F' },   // 4: bowl bottom
        { name: 'Pherkad', ra: 15.345, dec: 71.834, mag: 3.05, color: 'A' },   // 5: bowl front bottom
        { name: 'Kochab', ra: 14.845, dec: 74.156, mag: 2.08, color: 'K' },    // 6: bowl front top
      ],
      lines: [
        [0, 1], [1, 2], [2, 3],
        [3, 6], [6, 5], [5, 4], [4, 3],
      ],
      spotTip:
        'Use the two pointer stars at the front of the Big Dipper’s bowl and draw an imaginary line five times their distance—you will land right on Polaris, the tip of the Little Dipper’s handle!',
      funFact:
        'Polaris sits almost directly above Earth’s North Pole, so as the whole night sky slowly spins around us, Polaris stays faithfully in one spot like a cosmic compass.',
      story:
        'Ursa Minor is the Little Bear, young Arcas, lifted into the stars to stay close to his mother, the Great Bear. When Queen Hera saw the two bears shining happily in heaven, she asked the ocean gods never to let them rest beneath the waves. That is why, in the northern sky, the Little Bear never sets below the horizon! Instead, Arcas swings endlessly around the tip of his starry tail—Polaris, the North Star. For thousands of years, sailors steering wooden ships across dark oceans and travelers crossing wide deserts looked up for the Little Bear’s tail to guide them safely home.',
    },

    {
      id: 'cassiopeia',
      name: 'Cassiopeia',
      meaning: 'The Starry Queen',
      culture: 'Ancient Greek',
      season: 'Autumn (Circumpolar in North)',
      hemisphere: 'Northern Sky',
      symbol: '👑',
      accentColor: '#f8a5ff',
      center: { ra: 1.0, dec: 60.5 },
      radius: 11,
      stars: [
        { name: 'Caph', ra: 0.153, dec: 59.150, mag: 2.27, color: 'F' },       // 0
        { name: 'Schedar', ra: 0.675, dec: 56.537, mag: 2.24, color: 'K' },    // 1
        { name: 'Gamma Cas', ra: 0.945, dec: 60.717, mag: 2.47, color: 'B' },  // 2
        { name: 'Ruchbah', ra: 1.430, dec: 60.235, mag: 2.68, color: 'A' },    // 3
        { name: 'Segin', ra: 1.907, dec: 63.670, mag: 3.38, color: 'B' },      // 4
      ],
      lines: [
        [0, 1], [1, 2], [2, 3], [3, 4],
      ],
      spotTip:
        'Look directly across the North Star from the Big Dipper! Cassiopeia forms a bold, unmistakable zig-zag shaped like a giant W or M resting right inside the Milky Way.',
      funFact:
        'Cassiopeia sits right along the glowing band of the Milky Way, packed with twinkling star clusters you can even spot with binoculars!',
      story:
        'Queen Cassiopeia ruled a coastal kingdom long ago and loved gazing at herself in golden mirrors. One sunny morning, she boasted loudly that she and her daughter Andromeda were far more dazzling than the sea nymphs of Poseidon. Furious at her vanity, the sea god sent a roaring sea monster toward her shore—until the hero Perseus came to the rescue! Even after peace returned, Poseidon wanted Cassiopeia to remember a lesson in humility. He placed the Queen on her royal throne among the northern stars, circling tightly around the North Star so that for half of every night, Queen Cassiopeia has to hang upside-down in her chair, holding on tight so her crown won’t tumble out!',
    },

    {
      id: 'draco',
      name: 'Draco',
      meaning: 'The Guardian Dragon',
      culture: 'Ancient Greek',
      season: 'Summer (Circumpolar in North)',
      hemisphere: 'Northern Sky',
      symbol: '🐉',
      accentColor: '#67e8c9',
      center: { ra: 16.5, dec: 64.0 },
      radius: 19,
      stars: [
        { name: 'Eltanin', ra: 17.943, dec: 51.489, mag: 2.24, color: 'K' },   // 0: dragon eye
        { name: 'Rastaban', ra: 17.507, dec: 52.301, mag: 2.79, color: 'G' },  // 1: head
        { name: 'Kuma', ra: 17.537, dec: 55.184, mag: 4.88, color: 'A' },      // 2: head
        { name: 'Grumium', ra: 17.892, dec: 56.873, mag: 3.75, color: 'K' },   // 3: head
        { name: 'Altais', ra: 19.209, dec: 67.662, mag: 3.07, color: 'G' },    // 4: coil
        { name: 'Aldhibah', ra: 17.146, dec: 65.715, mag: 3.17, color: 'B' },  // 5: coil
        { name: 'Athebyne', ra: 16.400, dec: 61.514, mag: 2.74, color: 'G' },  // 6: coil
        { name: 'Edasich', ra: 15.415, dec: 58.966, mag: 3.29, color: 'K' },   // 7: body
        { name: 'Thuban', ra: 14.073, dec: 64.376, mag: 3.65, color: 'A' },    // 8: ancient north star!
        { name: 'Kappa Dra', ra: 12.558, dec: 69.788, mag: 3.87, color: 'B' }, // 9: tail
        { name: 'Giausar', ra: 11.523, dec: 69.331, mag: 3.85, color: 'M' },   // 10: tail tip
      ],
      lines: [
        [0, 1], [1, 2], [2, 3], [3, 0], // Diamond dragon head
        [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10],
      ],
      spotTip:
        'Look for a four-star diamond shape (the Dragon’s head) near bright Vega, then trace its long, winding tail snaking right between the Big Dipper and the Little Dipper!',
      funFact:
        'Nearly 5,000 years ago, when the Great Pyramids of Egypt were being built, Draco’s star Thuban was Earth’s North Star instead of Polaris!',
      story:
        'High at the edge of the ancient world grew a magical orchard bearing shimmering golden apples. To keep the orchard safe, Queen Hera chose a sleepless, star-scaled dragon named Ladon who coiled around the golden tree and watched day and night without ever blinking. When the mighty hero Hercules arrived on one of his famous quests to fetch three golden apples, he outsmarted the watchful guardian. Saddened by the loss of her loyal dragon, Hera lifted Ladon tenderly into the northern heavens. Today, Draco still curls lazily around the North Star, forever standing watch over the sparkling golden stars of the night sky.',
    },

    {
      id: 'cygnus',
      name: 'Cygnus',
      meaning: 'The Swan (Northern Cross)',
      culture: 'Ancient Greek',
      season: 'Summer & Autumn',
      hemisphere: 'Northern Sky',
      symbol: '🦢',
      accentColor: '#a6d8ff',
      center: { ra: 20.4, dec: 41.0 },
      radius: 14,
      stars: [
        { name: 'Deneb', ra: 20.690, dec: 45.280, mag: 1.25, color: 'A' },     // 0: tail
        { name: 'Sadr', ra: 20.370, dec: 40.257, mag: 2.23, color: 'F' },      // 1: chest/center
        { name: 'Albireo', ra: 19.512, dec: 27.960, mag: 3.08, color: 'K' },   // 2: beak
        { name: 'Gienah', ra: 20.770, dec: 33.970, mag: 2.48, color: 'K' },    // 3: left wing
        { name: 'Fawaris', ra: 19.750, dec: 45.131, mag: 2.87, color: 'B' },   // 4: right wing
        { name: 'Zeta Cyg', ra: 21.216, dec: 30.227, mag: 3.21, color: 'G' },  // 5: left wingtip
        { name: 'Kappa Cyg', ra: 19.285, dec: 53.368, mag: 3.79, color: 'G' }, // 6: right wingtip
      ],
      lines: [
        [0, 1], [1, 2],       // Swan body / neck
        [6, 4], [4, 1], [1, 3], [3, 5], // Outstretched wings
      ],
      spotTip:
        'Look high overhead on warm summer nights for a giant graceful cross—the Northern Cross—flying straight down the bright river of the Milky Way. Deneb marks the swan’s bright tail!',
      funFact:
        'Deneb looks bright even though it is roughly 2,600 light-years away—it shines nearly 200,000 times brighter than our Sun!',
      story:
        'Long ago, two devoted friends named Phaethon and Cycnus loved racing beside a gleaming river. One fateful day, Phaethon tried to steer the fiery chariot of the Sun across the sky, lost control, and tumbled into the rushing waters below. Faithful Cycnus dived into the river again and again, searching through the deep currents for his lost friend, refusing to give up even as twilight fell. Touched by such deep, unbreakable friendship, the gods transformed Cycnus into a graceful white swan and lifted him into the heavens. Every summer night, Cygnus spreads wide luminous wings and glides peacefully down the starry river of the Milky Way.',
    },

    {
      id: 'lyra',
      name: 'Lyra',
      meaning: 'The Enchanted Harp',
      culture: 'Ancient Greek',
      season: 'Summer',
      hemisphere: 'Northern Sky',
      symbol: '🎵',
      accentColor: '#90f2ff',
      center: { ra: 18.85, dec: 36.5 },
      radius: 8,
      stars: [
        { name: 'Vega', ra: 18.616, dec: 38.784, mag: 0.03, color: 'A' },      // 0: dazzling blue-white
        { name: 'Epsilon Lyr', ra: 18.739, dec: 39.670, mag: 4.67, color: 'A' }, // 1: double-double
        { name: 'Zeta Lyr', ra: 18.746, dec: 37.605, mag: 4.36, color: 'A' },  // 2
        { name: 'Sheliak', ra: 18.835, dec: 33.363, mag: 3.52, color: 'B' },   // 3
        { name: 'Sulafat', ra: 18.982, dec: 32.690, mag: 3.25, color: 'B' },   // 4
        { name: 'Delta2 Lyr', ra: 18.908, dec: 36.899, mag: 4.22, color: 'M' }, // 5
      ],
      lines: [
        [0, 1], [1, 2], [2, 0],
        [2, 3], [3, 4], [4, 5], [5, 2],
      ],
      spotTip:
        'Spot Vega—one of the brightest, bluest diamond-like stars in the summer sky—and look right beside it for a neat little parallelogram of four stars forming the harp’s frame.',
      funFact:
        'Vega forms one corner of the famous Summer Triangle along with Deneb in Cygnus and Altair in Aquila!',
      story:
        'Orpheus was the finest musician who ever lived. Apollo himself gifted him a golden lyre—a small hand-held harp—whose music was pure magic. Whenever Orpheus plucked its strings, howling winds grew calm, rivers paused to listen, and even fierce lions curled up like sleepy kittens at his feet. Orpheus’s music was so full of love and wonder that when his earthly journey ended, the Muses did not want his songs to vanish from the world. Zeus sent a great eagle to carry Orpheus’s golden lyre high into the summer sky. Shining brightly with dazzling Vega, Lyra reminds everyone who looks up that kindness and music echo forever.',
    },

    {
      id: 'aquila',
      name: 'Aquila',
      meaning: 'The Great Eagle',
      culture: 'Ancient Greek',
      season: 'Summer & Autumn',
      hemisphere: 'Equatorial (Visible Worldwide)',
      symbol: '🦅',
      accentColor: '#ffd480',
      center: { ra: 19.75, dec: 4.0 },
      radius: 13,
      stars: [
        { name: 'Altair', ra: 19.846, dec: 8.868, mag: 0.76, color: 'A' },     // 0: eagle eye/heart
        { name: 'Tarazed', ra: 19.771, dec: 10.613, mag: 2.72, color: 'K' },   // 1: upper flank
        { name: 'Alshain', ra: 19.922, dec: 6.407, mag: 3.71, color: 'G' },    // 2: lower flank
        { name: 'Okab', ra: 19.090, dec: 13.863, mag: 2.99, color: 'A' },      // 3: tail
        { name: 'Delta Aql', ra: 19.425, dec: 3.115, mag: 3.36, color: 'F' },  // 4: mid body
        { name: 'Theta Aql', ra: 20.188, dec: -0.821, mag: 3.24, color: 'B' }, // 5: left wing
        { name: 'Lambda Aql', ra: 19.104, dec: -4.883, mag: 3.43, color: 'B' }, // 6: right wing
      ],
      lines: [
        [1, 0], [0, 2],
        [0, 4], [4, 3],
        [4, 5], [4, 6],
      ],
      spotTip:
        'Look for Altair, the southernmost bright star of the Summer Triangle! You can recognize Altair instantly because it has a slightly dimmer guardian star flanking it closely on either side.',
      funFact:
        'Altair spins so ridiculously fast—completing a full rotation in under 9 hours—that it is squished slightly flat at its poles like a cosmic pumpkin!',
      story:
        'High atop cloudy Mount Olympus lived Aquila, the swiftest and bravest golden eagle in all creation. Whenever Zeus hurled his crackling thunderbolts across the stormy sky, it was faithful Aquila who swooped through the clouds to gather every single bolt and bring it back safely. Aquila was also gentle when needed, once carrying a kind young shepherd boy gently on his wide wings all the way to the palace of the gods without dropping a single feather. To honor Aquila’s courage and loyalty, Zeus set the great eagle soaring right beside the Milky Way, with dazzling Altair gleaming brightly at his heart.',
    },

    {
      id: 'taurus',
      name: 'Taurus',
      meaning: 'The Celestial Bull',
      culture: 'Ancient Greek & Mesopotamian',
      season: 'Winter',
      hemisphere: 'Equatorial (Visible Worldwide)',
      symbol: '🐂',
      accentColor: '#ffaa6e',
      center: { ra: 4.5, dec: 17.5 },
      radius: 14,
      stars: [
        { name: 'Aldebaran', ra: 4.599, dec: 16.509, mag: 0.87, color: 'K' },  // 0: fiery eye
        { name: 'Ain', ra: 4.477, dec: 19.180, mag: 3.53, color: 'K' },        // 1: other eye
        { name: 'Prima Hyadum', ra: 4.330, dec: 15.628, mag: 3.65, color: 'K' }, // 2: snout tip
        { name: 'Theta2 Tau', ra: 4.478, dec: 15.871, mag: 3.40, color: 'A' }, // 3: face
        { name: 'Elnath', ra: 5.438, dec: 28.607, mag: 1.65, color: 'B' },     // 4: upper horn tip
        { name: 'Tianguan', ra: 5.627, dec: 21.143, mag: 2.97, color: 'B' },   // 5: lower horn tip
        { name: 'Alcyone (Pleiades)', ra: 3.791, dec: 24.105, mag: 2.87, color: 'B' }, // 6: Seven Sisters!
        { name: 'Lambda Tau', ra: 4.011, dec: 12.490, mag: 3.41, color: 'B' }, // 7: chest
      ],
      lines: [
        [4, 1], [1, 2], [2, 3], [3, 0], [0, 5], // V-shaped face & long horns
        [2, 7], [1, 6],                         // shoulder & Pleiades cluster
      ],
      spotTip:
        'Follow Orion’s three belt stars upward and to the right! They point straight to orange Aldebaran, the fiery eye of the Bull, nestled in a V-shaped face with the tiny glittering Pleiades cluster riding on his shoulder.',
      funFact:
        'Taurus is one of the oldest constellations ever recorded—some scientists believe Ice Age cave paintings in Lascaux, France depicted Taurus and the Pleiades over 17,000 years ago!',
      story:
        'Long ago by the sparkling Mediterranean shore, Princess Europa was gathering wildflowers with her friends when a magnificent snow-white bull wandered calmly onto the meadow. His horns curved like a gleaming crescent moon, and his eyes were as warm as amber. The gentle bull knelt in the grass, and when Europa climbed curiously onto his back, he sprang joyfully into the sunlit sea and carried her across the turquoise waves to the beautiful island of Crete! In truth, the white bull was Zeus in disguise, and to remember that wondrous voyage across the waves, he placed the proud head and sweeping horns of Taurus high in the winter sky, carrying the shimmering Seven Sisters on his shoulder.',
    },

    {
      id: 'gemini',
      name: 'Gemini',
      meaning: 'The Starry Twins',
      culture: 'Ancient Greek',
      season: 'Winter & Spring',
      hemisphere: 'Northern & Equatorial',
      symbol: '👯',
      accentColor: '#ffe099',
      center: { ra: 7.1, dec: 22.5 },
      radius: 13,
      stars: [
        { name: 'Pollux', ra: 7.755, dec: 28.026, mag: 1.16, color: 'K' },     // 0: Twin 1 head
        { name: 'Castor', ra: 7.577, dec: 31.888, mag: 1.58, color: 'A' },     // 1: Twin 2 head
        { name: 'Alhena', ra: 6.629, dec: 16.399, mag: 1.93, color: 'A' },     // 2: Pollux foot
        { name: 'Wasat', ra: 7.335, dec: 21.982, mag: 3.53, color: 'F' },      // 3: Pollux waist
        { name: 'Mebsuta', ra: 6.732, dec: 25.131, mag: 3.06, color: 'G' },    // 4: Castor waist
        { name: 'Tejat', ra: 6.383, dec: 22.514, mag: 2.87, color: 'M' },      // 5: Castor foot
        { name: 'Propus', ra: 6.248, dec: 22.507, mag: 3.31, color: 'M' },     // 6: Castor toe
        { name: 'Kappa Gem', ra: 7.741, dec: 24.398, mag: 3.57, color: 'G' },  // 7: Pollux arm
      ],
      lines: [
        [1, 0],             // Arms linked / heads side by side
        [1, 4], [4, 5], [5, 6], // Castor body
        [0, 3], [3, 2],     // Pollux body
        [0, 7],             // Outstretched hand
      ],
      spotTip:
        'Look high above and to the left of Orion’s red star Betelgeuse for two bright stars standing side by side like twin lanterns—golden Pollux and crisp white Castor!',
      funFact:
        'Castor looks like a single star to our eyes, but through powerful telescopes it is actually an amazing family of SIX stars orbiting each other!',
      story:
        'Castor and Pollux were twin brothers who did everything together—sailing with Jason and the Argonauts, calming rough storms for frightened sailors, and always looking out for one another. There was only one difference between them: Pollux was immortal, while Castor was mortal. When Castor’s time on Earth came to an end, Pollux was heartbroken and refused to live forever without his brother. He begged Zeus to let him share his immortality with Castor. Moved by such loyal brotherly love, Zeus granted his wish and lifted both twins into the night sky, standing shoulder-to-shoulder forever as Gemini—the friendly guiding stars of travelers and siblings everywhere.',
    },

    {
      id: 'canis-major',
      name: 'Canis Major',
      meaning: 'The Great Dog',
      culture: 'Ancient Greek & Egyptian',
      season: 'Winter',
      hemisphere: 'Southern & Equatorial',
      symbol: '🐕',
      accentColor: '#8ce3ff',
      center: { ra: 6.85, dec: -22.5 },
      radius: 11,
      stars: [
        { name: 'Sirius', ra: 6.752, dec: -16.716, mag: -1.46, color: 'A' },   // 0: brightest star in night sky!
        { name: 'Mirzam', ra: 6.378, dec: -17.956, mag: 1.98, color: 'B' },    // 1: front paw
        { name: 'Muliphein', ra: 7.063, dec: -15.633, mag: 4.11, color: 'B' }, // 2: ear/head
        { name: 'Wezen', ra: 7.140, dec: -26.393, mag: 1.83, color: 'F' },     // 3: hip
        { name: 'Adhara', ra: 6.977, dec: -28.972, mag: 1.50, color: 'B' },    // 4: hind leg
        { name: 'Furud', ra: 6.338, dec: -30.063, mag: 3.02, color: 'B' },     // 5: hind paw
        { name: 'Aludra', ra: 7.402, dec: -29.303, mag: 2.45, color: 'B' },    // 6: wagging tail
      ],
      lines: [
        [2, 0], [0, 1],
        [0, 3], [3, 4], [4, 5], [3, 6],
      ],
      spotTip:
        'Draw a straight line down and left through Orion’s three belt stars—it points directly to Sirius, the single brightest, most sparkling star in the entire night sky!',
      funFact:
        'Sirius is one of Earth’s closest stellar neighbors at just 8.6 light-years away. Because it sits low for northern observers, Earth’s air makes it sparkle like a flashing rainbow diamond!',
      story:
        'Canis Major is Laelaps, the swiftest and most loyal hound of ancient legend, who bounded faithfully at the heels of Orion the Hunter. Stories say Laelaps was so fast he could outrun the wind itself! In ancient Egypt, people watched eagerly every year for his gleaming heart-star, Sirius, to rise just before the morning sun—for it announced the life-giving waters of the Nile River and a joyful new year. Zeus honored the devoted dog by placing him right behind Orion in the winter sky, where he still trots happily across the starry fields with blazing Sirius shining on his collar.',
    },

    {
      id: 'leo',
      name: 'Leo',
      meaning: 'The Starry Lion',
      culture: 'Ancient Greek & Babylonian',
      season: 'Spring',
      hemisphere: 'Northern & Equatorial',
      symbol: '🦁',
      accentColor: '#ffcf66',
      center: { ra: 10.6, dec: 16.5 },
      radius: 14,
      stars: [
        { name: 'Regulus', ra: 10.140, dec: 11.967, mag: 1.36, color: 'B' },   // 0: heart
        { name: 'Eta Leo', ra: 10.122, dec: 16.763, mag: 3.48, color: 'A' },   // 1: chest
        { name: 'Algieba', ra: 10.333, dec: 19.841, mag: 2.01, color: 'K' },   // 2: mane
        { name: 'Adhafera', ra: 10.278, dec: 23.417, mag: 3.44, color: 'F' },  // 3: neck
        { name: 'Ras Elased', ra: 9.764, dec: 23.774, mag: 2.97, color: 'G' }, // 4: nose
        { name: 'Algenubi', ra: 9.879, dec: 26.007, mag: 3.88, color: 'K' },   // 5: ear
        { name: 'Zosma', ra: 11.235, dec: 20.524, mag: 2.56, color: 'A' },     // 6: back
        { name: 'Chertan', ra: 11.237, dec: 15.430, mag: 3.34, color: 'A' },   // 7: hip
        { name: 'Denebola', ra: 11.818, dec: 14.572, mag: 2.14, color: 'A' },  // 8: tail tuft
      ],
      lines: [
        [0, 1], [1, 2], [2, 3], [3, 5], [5, 4], // Backward question mark (Sickle / Lion's mane)
        [2, 6], [6, 8], [8, 7], [7, 0], [6, 7], // Body & tail triangle
      ],
      spotTip:
        'Look underneath the Big Dipper’s bowl! You will spot a crisp backward question mark of stars—the Lion’s flowing mane—ending at bright blue-white Regulus, with a neat triangle forming his tail.',
      funFact:
        'Every November, the famous Leonid meteor shower appears to streak right out of Leo’s mane as Earth glides through ancient comet dust!',
      story:
        'Long ago in the sunny valleys of Nemea roamed a magnificent lion whose golden coat shimmered like spun starlight—so tough that no arrow or spear could scratch it. When the brave hero Hercules was given twelve impossible tasks to prove his courage, his very first challenge was to face the Nemean Lion. Hercules set aside his weapons and matched the great beast with sheer determination and strength. Admiring the lion’s fearless spirit and royal grace, Zeus lifted the golden lion into the springtime sky. Look up on clear spring evenings, and you can still see Leo crouching proudly with Regulus, the “Little King,” shining right inside his brave heart.',
    },

    {
      id: 'virgo',
      name: 'Virgo',
      meaning: 'The Harvest Maiden',
      culture: 'Ancient Greek',
      season: 'Spring',
      hemisphere: 'Equatorial (Visible Worldwide)',
      symbol: '🌾',
      accentColor: '#a6e4ff',
      center: { ra: 13.3, dec: -3.0 },
      radius: 16,
      stars: [
        { name: 'Spica', ra: 13.420, dec: -11.161, mag: 0.98, color: 'B' },    // 0: ear of wheat
        { name: 'Porrima', ra: 12.694, dec: -1.450, mag: 2.74, color: 'F' },   // 1: center
        { name: 'Auva', ra: 12.927, dec: 3.397, mag: 3.38, color: 'M' },       // 2: waist
        { name: 'Vindemiatrix', ra: 13.036, dec: 10.959, mag: 2.85, color: 'G' }, // 3: raised hand
        { name: 'Heze', ra: 13.578, dec: -0.596, mag: 3.38, color: 'A' },      // 4: shoulder
        { name: 'Zaniah', ra: 12.332, dec: -0.667, mag: 3.89, color: 'A' },    // 5: head
        { name: 'Zavijava', ra: 11.845, dec: 1.765, mag: 3.59, color: 'F' },   // 6: crown
        { name: 'Syrma', ra: 14.267, dec: -6.001, mag: 4.07, color: 'F' },     // 7: hem
      ],
      lines: [
        [6, 5], [5, 1], [1, 2], [2, 3],
        [2, 4], [4, 7], [4, 0], [1, 0],
      ],
      spotTip:
        'Follow the curve of the Big Dipper’s handle: “Arc to Arcturus, then speed on to Spica!” Bright icy-blue Spica marks the sheaf of golden grain held in Virgo’s hand.',
      funFact:
        'Looking toward Virgo peeks out into the Virgo Cluster—a giant cosmic neighborhood containing more than 1,300 distant galaxies!',
      story:
        'In the springtime tales of ancient Greece, Virgo shines for Persephone, the joyful maiden of blossoms and growing things, and her mother Demeter, goddess of the harvest. Each year when Persephone returned from the quiet winter underworld to greet her mother, green shoots burst through the soil, orchards bloomed, and golden wheat waved across the hills. Ancient farmers watched the evening sky for Virgo and her bright blue star Spica—meaning “ear of grain”—rising in spring as a starry promise that warm days, blooming flowers, and a bountiful harvest were on their way.',
    },

    {
      id: 'bootes',
      name: 'Boötes',
      meaning: 'The Sky Herdsman',
      culture: 'Ancient Greek',
      season: 'Spring & Summer',
      hemisphere: 'Northern Sky',
      symbol: '🪁',
      accentColor: '#ffb366',
      center: { ra: 14.6, dec: 30.0 },
      radius: 13,
      stars: [
        { name: 'Arcturus', ra: 14.261, dec: 19.182, mag: -0.05, color: 'K' }, // 0: brilliant orange-gold!
        { name: 'Izar', ra: 14.750, dec: 27.074, mag: 2.35, color: 'K' },      // 1: right side
        { name: 'Seginus', ra: 14.535, dec: 38.308, mag: 3.04, color: 'A' },   // 2: left shoulder
        { name: 'Nekkar', ra: 15.032, dec: 40.391, mag: 3.49, color: 'G' },    // 3: top of kite
        { name: 'Delta Boo', ra: 15.258, dec: 33.315, mag: 3.46, color: 'G' }, // 4: right shoulder
        { name: 'Rho Boo', ra: 14.531, dec: 30.371, mag: 3.57, color: 'K' },   // 5: left side
        { name: 'Muphrid', ra: 13.911, dec: 18.398, mag: 2.68, color: 'G' },   // 6: foot
      ],
      lines: [
        [0, 5], [5, 2], [2, 3], [3, 4], [4, 1], [1, 0], // Giant kite / ice-cream cone!
        [0, 6],
      ],
      spotTip:
        'Follow the gentle curve of the Big Dipper’s handle outward—“Arc to Arcturus!” That blazing amber-orange star is the bottom tip of a giant starry kite or ice-cream cone.',
      funFact:
        'Arcturus is a giant orange star about 25 times wider than our Sun and is the brightest star in the entire Northern Celestial Hemisphere!',
      story:
        'Look closely at the starry kite of Boötes, and you are meeting the gentle Herdsman of the Skies—sometimes called the Bear Keeper! Long ago, people noticed how faithfully this tall starry figure followed behind the Great Bear every single night as the northern sky turned like a giant merry-go-round. One ancient tale tells of a kind inventor named Philomelus, who built the very first wagon and plow to help farmers grow enough bread for everyone. Impressed by his generosity and clever mind, the gods lifted him into the heavens as Boötes, lighting his shepherd’s lantern with fiery orange Arcturus so he could watch kindly over the Great Bear and the fields below.',
    },

    {
      id: 'corona-borealis',
      name: 'Corona Borealis',
      meaning: 'The Northern Crown',
      culture: 'Ancient Greek',
      season: 'Spring & Summer',
      hemisphere: 'Northern Sky',
      symbol: '💍',
      accentColor: '#e2b8ff',
      center: { ra: 15.75, dec: 30.0 },
      radius: 7,
      stars: [
        { name: 'Alphecca', ra: 15.578, dec: 26.715, mag: 2.22, color: 'A' },  // 0: Crown Jewel
        { name: 'Nusakan', ra: 15.464, dec: 29.106, mag: 3.66, color: 'F' },   // 1
        { name: 'Theta CrB', ra: 15.549, dec: 31.359, mag: 4.14, color: 'B' }, // 2
        { name: 'Gamma CrB', ra: 15.712, dec: 26.296, mag: 3.81, color: 'A' }, // 3
        { name: 'Delta CrB', ra: 15.826, dec: 26.068, mag: 4.59, color: 'G' }, // 4
        { name: 'Epsilon CrB', ra: 15.960, dec: 26.878, mag: 4.14, color: 'K' }, // 5
        { name: 'Iota CrB', ra: 16.025, dec: 29.851, mag: 4.98, color: 'A' },  // 6
      ],
      lines: [
        [2, 1], [1, 0], [0, 3], [3, 4], [4, 5], [5, 6],
      ],
      spotTip:
        'Look just to the east of Boötes’s starry kite for a delicate, smiling arc of seven stars—like a little glowing tiara or crescent necklace—with bright Alphecca sparkling right in the middle!',
      funFact:
        'Many Native American storytellers also saw this curved ring of stars as a cozy celestial campfire or a circle of sky-sisters dancing together!',
      story:
        'Long ago on the island of Crete, clever Princess Ariadne helped a hero escape a winding maze using nothing more than a simple ball of golden thread. Later, when Ariadne felt lonely on a quiet island shore, the joyful god Dionysus found her and cheered her heart. On their wedding day, Dionysus gifted Ariadne a breathtaking crown forged by the master smith Hephaestus, set with gleaming gems that sparkled like sunlight on ocean waves. When the celebration reached its peak, Dionysus tossed the radiant crown high into the twilight sky so the whole world could share their happiness. Its jewels instantly became stars, shining ever since as Corona Borealis—the Northern Crown.',
    },

    {
      id: 'scorpius',
      name: 'Scorpius',
      meaning: 'The Giant Scorpion',
      culture: 'Ancient Greek & Polynesian',
      season: 'Summer',
      hemisphere: 'Southern & Equatorial',
      symbol: '🦂',
      accentColor: '#ff7d6b',
      center: { ra: 16.8, dec: -31.0 },
      radius: 15,
      stars: [
        { name: 'Antares', ra: 16.490, dec: -26.432, mag: 1.06, color: 'M' },  // 0: fiery red heart
        { name: 'Acrab', ra: 16.091, dec: -19.805, mag: 2.56, color: 'B' },    // 1: upper claw
        { name: 'Dschubba', ra: 16.006, dec: -22.622, mag: 2.29, color: 'B' }, // 2: forehead
        { name: 'Fang', ra: 15.981, dec: -26.114, mag: 2.89, color: 'B' },     // 3: lower claw
        { name: 'Larawag', ra: 16.836, dec: -34.293, mag: 2.29, color: 'K' },  // 4: body curve
        { name: 'Sargas', ra: 17.622, dec: -42.998, mag: 1.86, color: 'F' },   // 5: lower tail bend
        { name: 'Shaula', ra: 17.560, dec: -37.104, mag: 1.62, color: 'B' },   // 6: stinger tip
        { name: 'Lesath', ra: 17.513, dec: -37.296, mag: 2.70, color: 'B' },   // 7: twin stinger
        { name: 'Tau Sco', ra: 16.598, dec: -28.216, mag: 2.82, color: 'B' },  // 8: below Antares
        { name: 'Zeta Sco', ra: 16.900, dec: -42.362, mag: 3.62, color: 'K' }, // 9: bottom hook
      ],
      lines: [
        [1, 2], [2, 3], [2, 0],
        [0, 8], [8, 4], [4, 9], [9, 5], [5, 6], [6, 7],
      ],
      spotTip:
        'Look low in the southern sky on warm summer evenings for a huge, unmistakable fishhook or J-shape of bright stars, with glowing ruby-red Antares beating right at its heart!',
      funFact:
        'In Polynesia and Hawaii, this same sweeping hook of stars is celebrated as Maui’s magical fishhook, which legend says pulled the Hawaiian islands up from the ocean floor!',
      story:
        'Scorpius is one of the few constellations that truly looks just like its name—from its three clawed stars in front to its curling tail and twin starry stingers! In ancient Greece, Mother Earth sent this mighty scorpion to teach the boastful hunter Orion a lesson in humility. Zeus honored the scorpion by lifting it into the summer night sky, giving it a blazing red heart star named Antares—meaning “rival of Mars.” And to keep the peace in heaven, Zeus placed Orion and Scorpius on opposite ends of the sky so they never meet: when Scorpius creeps up in the summer evening, Orion has already hurried safely away!',
    },

    {
      id: 'sagittarius',
      name: 'Sagittarius',
      meaning: 'The Archer (The Teapot)',
      culture: 'Ancient Greek & Babylonian',
      season: 'Summer',
      hemisphere: 'Southern & Equatorial',
      symbol: '🫖',
      accentColor: '#ffd088',
      center: { ra: 18.7, dec: -27.5 },
      radius: 11,
      stars: [
        { name: 'Kaus Australis', ra: 18.403, dec: -34.385, mag: 1.79, color: 'B' }, // 0: bottom of spout
        { name: 'Kaus Media', ra: 18.350, dec: -29.828, mag: 2.72, color: 'K' },     // 1: upper spout join
        { name: 'Alnasl', ra: 18.097, dec: -30.424, mag: 2.98, color: 'K' },         // 2: spout tip!
        { name: 'Kaus Borealis', ra: 18.466, dec: -25.422, mag: 2.82, color: 'K' },  // 3: lid knob
        { name: 'Nunki', ra: 18.921, dec: -26.297, mag: 2.05, color: 'B' },          // 4: upper handle
        { name: 'Ascella', ra: 19.043, dec: -29.880, mag: 2.60, color: 'A' },        // 5: lower handle
        { name: 'Tau Sgr', ra: 19.116, dec: -27.670, mag: 3.32, color: 'K' },        // 6: outer handle
        { name: 'Phi Sgr', ra: 18.761, dec: -26.991, mag: 3.17, color: 'B' },        // 7: pot center
      ],
      lines: [
        [2, 1], [1, 0], [0, 2],       // Teapot spout triangle
        [1, 3], [3, 7], [7, 1],       // Teapot lid
        [7, 4], [4, 6], [6, 5], [5, 7], // Teapot handle
        [0, 5],                       // Teapot base
      ],
      spotTip:
        'Look just left of Scorpius’s curled tail for a cozy, unmistakable “Teapot” of bright stars—on a dark night, the glowing Milky Way rises right out of its spout like magical starry steam!',
      funFact:
        'When you point your phone at the spout of Sagittarius’s Teapot, you are looking straight toward the swirling heart of our entire Milky Way galaxy!',
      story:
        'Long ago, the wisest teacher in all of Greece was a gentle centaur—half human, half swift horse—who taught young heroes music, medicine, kindness, and how to read the stars. Legend says he drew the very first star maps to help sailors find their way across stormy seas! To honor his wisdom and steady aim, the gods lifted the starry Archer into the southern summer sky, aiming his golden arrow straight toward the glowing heart of the Milky Way. Today, stargazers of all ages also love spotting the bright Teapot tucked inside Sagittarius, forever pouring out shimmering clouds of starlight.',
    },

    {
      id: 'pegasus',
      name: 'Pegasus',
      meaning: 'The Winged Horse',
      culture: 'Ancient Greek',
      season: 'Autumn',
      hemisphere: 'Northern & Equatorial',
      symbol: '🪽',
      accentColor: '#b3c7ff',
      center: { ra: 22.9, dec: 19.5 },
      radius: 15,
      stars: [
        { name: 'Markab', ra: 23.079, dec: 15.205, mag: 2.49, color: 'B' },    // 0: Square SW
        { name: 'Scheat', ra: 23.063, dec: 28.083, mag: 2.44, color: 'M' },    // 1: Square NW
        { name: 'Algenib', ra: 0.221, dec: 15.184, mag: 2.83, color: 'B' },    // 2: Square SE
        { name: 'Alpheratz', ra: 0.140, dec: 29.091, mag: 2.07, color: 'B' },  // 3: Square NE (shared with Andromeda)
        { name: 'Enif', ra: 21.736, dec: 9.875, mag: 2.38, color: 'K' },       // 4: Horse nose
        { name: 'Biham', ra: 22.170, dec: 6.198, mag: 3.53, color: 'A' },      // 5: Neck
        { name: 'Homam', ra: 22.691, dec: 10.831, mag: 3.41, color: 'B' },     // 6: Neck join
        { name: 'Matar', ra: 22.717, dec: 30.221, mag: 2.93, color: 'G' },     // 7: Front leg
      ],
      lines: [
        [0, 1], [1, 3], [3, 2], [2, 0], // Great Square of Pegasus
        [0, 6], [6, 5], [5, 4],         // Neck & nose
        [1, 7],                         // Front leg
      ],
      spotTip:
        'Look high in the autumn sky for the Great Square of Pegasus—four bright stars forming a giant, tidy diamond or baseball field in the stars!',
      funFact:
        'Orbiting the quiet star 51 Pegasi in this constellation was the very first exoplanet ever discovered circling a Sun-like star outside our Solar System!',
      story:
        'With snow-white coat and shimmering feathered wings as wide as clouds, Pegasus was the most magical horse ever dreamed of. Wherever his golden hooves struck a mountainside, a sparkling freshwater spring bubbled up—including the famous spring of the Muses, whose waters inspired poets and dreamers! Pegasus carried lightning bolts for Zeus and helped heroes soar above towering mountains. After years of faithful service across the clouds, Zeus welcomed Pegasus into the starry stables of Mount Olympus. Every autumn night, you can spot the giant Great Square of Pegasus galloping upside-down across the sky on wings of starlight.',
    },

    {
      id: 'andromeda',
      name: 'Andromeda',
      meaning: 'The Chained Princess',
      culture: 'Ancient Greek',
      season: 'Autumn',
      hemisphere: 'Northern Sky',
      symbol: '🌌',
      accentColor: '#c9a6ff',
      center: { ra: 1.1, dec: 36.5 },
      radius: 13,
      stars: [
        { name: 'Alpheratz', ra: 0.140, dec: 29.091, mag: 2.07, color: 'B' },  // 0: head (corner of Pegasus)
        { name: 'Delta And', ra: 0.655, dec: 30.861, mag: 3.27, color: 'K' },  // 1: shoulder
        { name: 'Mirach', ra: 1.162, dec: 35.621, mag: 2.07, color: 'M' },     // 2: waist
        { name: 'Almach', ra: 2.065, dec: 42.330, mag: 2.10, color: 'K' },     // 3: foot
        { name: 'Mu And', ra: 0.946, dec: 38.500, mag: 3.86, color: 'A' },     // 4: points to M31 Galaxy!
        { name: 'Nu And (M31)', ra: 0.830, dec: 41.079, mag: 4.53, color: 'B' }, // 5: right beside Andromeda Galaxy
        { name: 'Pi And', ra: 0.616, dec: 33.719, mag: 4.34, color: 'B' },     // 6: arm
      ],
      lines: [
        [0, 1], [1, 2], [2, 3],
        [0, 6], [6, 4], [4, 5],
        [2, 4],
      ],
      spotTip:
        'Start from the northeastern corner of the Great Square of Pegasus (Alpheratz) and trace two curving streams of stars stretching toward Cassiopeia. Just above Mirach hides a faint, misty oval—the Andromeda Galaxy!',
      funFact:
        'The Andromeda Galaxy (M31) is the farthest thing you can see with your own unaided eyes—its starlight traveled 2.5 million years to reach your eyes tonight!',
      story:
        'Andromeda was the kind-hearted princess whose boastful mother, Queen Cassiopeia, angered the sea god Poseidon. To save her kingdom from a furious sea monster, brave Andromeda stood calmly by the rocky cliffs at the edge of the crashing waves. Just as the monster rose from the foam, the hero Perseus came soaring through the sunset on winged sandals! Perseus rescued the princess, and the two became partners for life. To celebrate Andromeda’s quiet bravery and loyal heart, the goddess Athena placed her gracefully in the autumn sky, right beside Perseus and Pegasus—wearing a shimmering spiral galaxy of a trillion stars like a royal brooch.',
    },

    {
      id: 'perseus',
      name: 'Perseus',
      meaning: 'The Sky Hero',
      culture: 'Ancient Greek',
      season: 'Autumn & Winter',
      hemisphere: 'Northern Sky',
      symbol: '⚔️',
      accentColor: '#7ee0ff',
      center: { ra: 3.4, dec: 44.5 },
      radius: 13,
      stars: [
        { name: 'Mirfak', ra: 3.405, dec: 49.861, mag: 1.79, color: 'F' },     // 0: hero's chest
        { name: 'Algol', ra: 3.136, dec: 40.956, mag: 2.12, color: 'B' },      // 1: winking Demon Star
        { name: 'Gamma Per', ra: 3.079, dec: 53.506, mag: 2.91, color: 'G' },  // 2: head
        { name: 'Delta Per', ra: 3.715, dec: 47.788, mag: 3.01, color: 'B' },  // 3: torso
        { name: 'Epsilon Per', ra: 3.964, dec: 40.010, mag: 2.90, color: 'B' }, // 4: knee
        { name: 'Atik', ra: 3.902, dec: 31.884, mag: 2.85, color: 'B' },       // 5: foot
        { name: 'Rho Per', ra: 3.086, dec: 38.840, mag: 3.39, color: 'M' },    // 6: shield
        { name: 'Eta Per', ra: 2.845, dec: 55.895, mag: 3.77, color: 'K' },    // 7: raised sword
      ],
      lines: [
        [7, 2], [2, 0], [0, 3], [3, 4], [4, 5],
        [0, 1], [1, 6],
      ],
      spotTip:
        'Look just beneath the W-shape of Cassiopeia along the Milky Way for a graceful curved arc of stars centered on bright yellow-white Mirfak, with the famous “winking” star Algol nearby.',
      funFact:
        'Every August, the dazzling Perseid meteor shower seems to rain down from Perseus—and Algol actually dims and brightens every 2.87 days as a companion star eclipses it!',
      story:
        'Perseus was a clever young hero armed not just with courage, but with wonderful gifts from the gods: winged sandals from Hermes, a polished mirror-shield from Athena, and a cap of invisibility. By looking only at her reflection in his shiny shield, Perseus outsmarted the snake-haired Medusa without ever turning to stone. Flying home over the sparkling sea, he spotted brave Princess Andromeda in danger, swooped down from the clouds, and saved the day! Today, Perseus stands proudly in the northern autumn sky beside Andromeda, holding up his winking star Algol like a magical lantern.',
    },

    {
      id: 'crux',
      name: 'Crux',
      meaning: 'The Southern Cross',
      culture: 'Southern Hemisphere Voyagers',
      season: 'Autumn & Winter (Circumpolar in South)',
      hemisphere: 'Southern Sky',
      symbol: '✨',
      accentColor: '#99e6ff',
      center: { ra: 12.45, dec: -60.2 },
      radius: 7,
      stars: [
        { name: 'Acrux', ra: 12.443, dec: -63.099, mag: 0.77, color: 'B' },    // 0: bottom of cross
        { name: 'Gacrux', ra: 12.519, dec: -57.113, mag: 1.59, color: 'M' },   // 1: top (warm red-orange)
        { name: 'Mimosa', ra: 12.795, dec: -59.689, mag: 1.25, color: 'B' },   // 2: left arm
        { name: 'Imai', ra: 12.252, dec: -58.749, mag: 2.79, color: 'B' },     // 3: right arm
        { name: 'Ginan', ra: 12.356, dec: -60.401, mag: 3.59, color: 'K' },    // 4: inner sparkle
      ],
      lines: [
        [1, 0], [2, 3],
      ],
      spotTip:
        'In the southern sky, look for four dazzling, jewel-bright stars forming a compact kite-cross embedded right in the Milky Way! Extend the long beam from Gacrux through Acrux about 4.5 times to find True South.',
      funFact:
        'Crux is the smallest of all 88 official constellations, yet it shines so brightly that it appears on the national flags of Australia, New Zealand, Brazil, Samoa, and Papua New Guinea!',
      story:
        'Long before compasses were invented, daring wayfinders sailed double-hulled canoes across the vast Pacific Ocean using the stars as their living map. High in the southern heavens shone Crux—a tiny, brilliant diamond cross nestled beside the dark cloud called the Coalsack. In Māori tradition, these stars are Te Punga, the mighty anchor stone holding the giant star-canoe steady in the sky; in Aboriginal Australian lore, they mark the gleaming crown of a great celestial tree. Though it is the smallest constellation in the whole sky, the Southern Cross has guided more southern explorers safely home than any other stars.',
    },

    {
      id: 'centaurus',
      name: 'Centaurus',
      meaning: 'The Wise Centaur',
      culture: 'Ancient Greek',
      season: 'Spring & Summer (Southern Sky)',
      hemisphere: 'Southern Sky',
      symbol: '🐎',
      accentColor: '#ffe299',
      center: { ra: 13.7, dec: -48.0 },
      radius: 17,
      stars: [
        { name: 'Alpha Centauri', ra: 14.660, dec: -60.834, mag: -0.01, color: 'G' }, // 0: Closest star system to Earth!
        { name: 'Hadar', ra: 14.064, dec: -60.373, mag: 0.61, color: 'B' },           // 1: Pointer star
        { name: 'Menkent', ra: 14.111, dec: -36.370, mag: 2.06, color: 'K' },         // 2: shoulder
        { name: 'Muhlifain', ra: 12.692, dec: -48.960, mag: 2.17, color: 'A' },       // 3: torso
        { name: 'Epsilon Cen', ra: 13.665, dec: -53.466, mag: 2.29, color: 'B' },     // 4: lower chest
        { name: 'Eta Cen', ra: 14.592, dec: -42.158, mag: 2.33, color: 'B' },         // 5: back
        { name: 'Zeta Cen', ra: 13.926, dec: -47.288, mag: 2.55, color: 'B' },        // 6: heart
        { name: 'Iota Cen', ra: 13.343, dec: -36.712, mag: 2.75, color: 'A' },        // 7: head
      ],
      lines: [
        [7, 2], [2, 6], [6, 4], [4, 1], [1, 0],
        [6, 5], [6, 3], [3, 4],
      ],
      spotTip:
        'Look right beside the Southern Cross for two ultra-bright “Pointer Stars”—golden Alpha Centauri and blue-white Hadar—leading upward into the sweeping figure of the Centaur.',
      funFact:
        'Alpha Centauri is the closest star system to our Sun, just 4.3 light-years away! Its tiny red neighbor, Proxima Centauri, even has an Earth-sized planet orbiting it.',
      story:
        'While most centaurs of ancient myth were wild and rowdy, Chiron was gentle, patient, and endlessly curious. He lived in a cozy mountain cave where he brewed herbal teas, played soft melodies on his harp, and taught young heroes—including Achilles and Jason—how to be kind, brave, and wise. Chiron loved the night sky so dearly that he helped organize the constellations into stories children could remember. When his long, generous life came to a close, Zeus lifted the beloved teacher into the southern stars as Centaurus, shining brightest at his hooves with Alpha Centauri—our very closest starry neighbor.',
    },

    {
      id: 'aquarius',
      name: 'Aquarius',
      meaning: 'The Water Bearer',
      culture: 'Ancient Babylonian & Greek',
      season: 'Autumn',
      hemisphere: 'Equatorial (Visible Worldwide)',
      symbol: '🏺',
      accentColor: '#66d9ff',
      center: { ra: 22.3, dec: -9.5 },
      radius: 14,
      stars: [
        { name: 'Sadalsuud', ra: 21.526, dec: -5.571, mag: 2.90, color: 'G' }, // 0: Luckiest of the Lucky
        { name: 'Sadalmelik', ra: 22.096, dec: -0.320, mag: 2.95, color: 'G' }, // 1: shoulder
        { name: 'Sadachbia', ra: 22.361, dec: -1.387, mag: 3.86, color: 'A' }, // 2: water jar
        { name: 'Zeta Aqr', ra: 22.481, dec: -0.020, mag: 3.65, color: 'F' },  // 3: jar center
        { name: 'Eta Aqr', ra: 22.589, dec: -0.118, mag: 4.04, color: 'B' },   // 4: jar spout
        { name: 'Skat', ra: 22.911, dec: -15.821, mag: 3.27, color: 'A' },     // 5: flowing stream
        { name: 'Albali', ra: 20.794, dec: -9.496, mag: 3.78, color: 'A' },    // 6: outstretched hand
        { name: 'Ancha', ra: 22.281, dec: -7.783, mag: 4.17, color: 'G' },     // 7: waist
      ],
      lines: [
        [6, 0], [0, 1], [1, 2], [2, 3], [3, 4], // Arm & Y-shaped Water Jar
        [1, 7], [7, 5],                         // Cascading water stream
      ],
      spotTip:
        'Look just south of the Great Square of Pegasus in autumn for a tiny, graceful Y-shape of stars—that is the Water Jar—pouring a quiet cascade of stars down toward bright Fomalhaut.',
      funFact:
        'Inside Aquarius floats the breathtaking Helix Nebula, a giant glowing ring of stardust nicknamed the “Eye of the Sky”!',
      story:
        'In the misty gardens of ancient Troy lived a gentle shepherd prince named Ganymede, who cared tenderly for his flock in the mountain meadows. Looking down from Mount Olympus, Zeus admired Ganymede’s warm smile and graceful spirit, and sent his golden eagle to invite the young prince to become the royal cupbearer of the gods. From a gleaming starry pitcher, Ganymede poured sweet nectar and refreshing rain for the thirsty Earth below. Ancient peoples in Babylon and Egypt welcomed Aquarius each autumn as the friendly Water Bearer—pouring cool, gentle rains that brought life back to rivers and fields.',
    },

    {
      id: 'aries',
      name: 'Aries',
      meaning: 'The Golden Ram',
      culture: 'Ancient Greek',
      season: 'Autumn & Winter',
      hemisphere: 'Northern & Equatorial',
      symbol: '🐏',
      accentColor: '#ffe082',
      center: { ra: 2.35, dec: 21.5 },
      radius: 9,
      stars: [
        { name: 'Hamal', ra: 2.120, dec: 23.462, mag: 2.01, color: 'K' },      // 0: ram's brow
        { name: 'Sheratan', ra: 1.911, dec: 20.808, mag: 2.64, color: 'A' },   // 1: horn
        { name: 'Mesarthim', ra: 1.892, dec: 19.294, mag: 3.88, color: 'A' },  // 2: horn tip
        { name: 'Botein', ra: 3.194, dec: 19.727, mag: 4.35, color: 'K' },     // 3: body
        { name: '41 Ari', ra: 2.833, dec: 27.260, mag: 3.61, color: 'B' },     // 4: fleece
      ],
      lines: [
        [2, 1], [1, 0], [0, 4], [4, 3],
      ],
      spotTip:
        'Look halfway between the Pleiades cluster in Taurus and the Great Square of Pegasus! Three bright stars—Hamal, Sheratan, and Mesarthim—form a neat crooked little arc like a ram’s curving horn.',
      funFact:
        'Over 2,000 years ago, the Sun stood right inside Aries on the very first day of spring—earning it the title of the first sign of the ancient zodiac!',
      story:
        'Long ago, two young royal siblings named Phrixus and Helle were in terrible trouble, trapped by a wicked stepmother’s scheme. Hearing their cries for help, their mother—a gentle cloud nymph—sent a wondrous winged ram whose curly wool glowed like pure spun gold! The golden ram scooped both children safely onto his soft back and leaped into the sunset sky, flying over mountains and gleaming seas to safety. In gratitude for the brave ram’s rescue, the golden fleece became the most famous treasure in ancient myth, and Zeus lifted the winged Golden Ram high into the autumn stars as Aries, forever leaping through the clouds.',
    },
  ];

  /**
   * Additional bright real sky stars (not duplicated in the 24 constellations)
   * so the real sky looks authentic everywhere you point your phone!
   */
  const EXTRA_BRIGHT_STARS = [
    { name: 'Capella', ra: 5.278, dec: 45.998, mag: 0.08, color: 'G' },
    { name: 'Canopus', ra: 6.399, dec: -52.696, mag: -0.74, color: 'F' },
    { name: 'Procyon', ra: 7.655, dec: 5.225, mag: 0.34, color: 'F' },
    { name: 'Achernar', ra: 1.629, dec: -57.237, mag: 0.46, color: 'B' },
    { name: 'Fomalhaut', ra: 22.961, dec: -29.622, mag: 1.16, color: 'A' },
    { name: 'Miaplacidus', ra: 9.220, dec: -69.717, mag: 1.67, color: 'A' },
    { name: 'Alnair', ra: 22.137, dec: -46.961, mag: 1.74, color: 'B' },
    { name: 'Peacock', ra: 20.427, dec: -56.735, mag: 1.94, color: 'B' },
    { name: 'Alphard', ra: 9.460, dec: -8.659, mag: 1.99, color: 'K' },
    { name: 'Diphda', ra: 0.726, dec: -17.987, mag: 2.04, color: 'K' },
    { name: 'Rasalhague', ra: 17.582, dec: 12.560, mag: 2.08, color: 'A' },
    { name: 'Atria', ra: 16.811, dec: -69.028, mag: 1.91, color: 'K' },
    { name: 'Avior', ra: 8.375, dec: -59.509, mag: 1.86, color: 'K' },
    { name: 'Suhail', ra: 9.133, dec: -43.433, mag: 2.23, color: 'K' },
    { name: 'Aspidiske', ra: 9.285, dec: -59.275, mag: 2.21, color: 'A' },
    { name: 'Menkalinan', ra: 5.992, dec: 44.948, mag: 1.90, color: 'A' },
    { name: 'Ankaa', ra: 0.438, dec: -42.306, mag: 2.40, color: 'K' },
    { name: 'Alderamin', ra: 21.310, dec: 62.586, mag: 2.45, color: 'A' },
    { name: 'Sabik', ra: 17.173, dec: -15.725, mag: 2.43, color: 'A' },
    { name: 'Menkar', ra: 3.038, dec: 4.090, mag: 2.54, color: 'M' },
    { name: 'Unukalhai', ra: 15.738, dec: 6.426, mag: 2.63, color: 'K' },
    { name: 'Zubeneschamali', ra: 15.283, dec: -9.383, mag: 2.61, color: 'B' },
    { name: 'Zubenelgenubi', ra: 14.848, dec: -16.042, mag: 2.75, color: 'A' },
    { name: 'Cor Caroli', ra: 12.934, dec: 38.318, mag: 2.89, color: 'A' },
    { name: 'Gienah Corvi', ra: 12.263, dec: -17.542, mag: 2.58, color: 'B' },
    { name: 'Kraz', ra: 12.573, dec: -23.397, mag: 2.65, color: 'G' },
    { name: 'Kornephoros', ra: 16.504, dec: 21.490, mag: 2.78, color: 'G' },
    { name: 'Rasalgethi', ra: 17.244, dec: 14.390, mag: 3.31, color: 'M' },
    { name: 'Cebalrai', ra: 17.725, dec: 4.567, mag: 2.76, color: 'K' },
    { name: 'Arneb', ra: 5.546, dec: -17.822, mag: 2.58, color: 'F' },
    { name: 'Nihal', ra: 5.471, dec: -20.759, mag: 2.81, color: 'G' },
    { name: 'Phact', ra: 5.661, dec: -34.074, mag: 2.65, color: 'B' },
    { name: 'Naos', ra: 8.060, dec: -40.003, mag: 2.21, color: 'O' },
    { name: 'Regor', ra: 8.159, dec: -47.337, mag: 1.75, color: 'O' },
    { name: 'Alsephina', ra: 8.745, dec: -54.709, mag: 1.93, color: 'A' },
    { name: 'Deneb Algedi', ra: 21.784, dec: -16.127, mag: 2.85, color: 'A' },
    { name: 'Dabih', ra: 20.350, dec: -14.781, mag: 3.05, color: 'G' },
    { name: 'Gomeisa', ra: 7.453, dec: 8.289, mag: 2.89, color: 'B' },
    { name: 'Mothallah', ra: 1.885, dec: 29.579, mag: 3.42, color: 'F' },
    { name: 'Acamar', ra: 2.971, dec: -40.305, mag: 2.88, color: 'A' },
    { name: 'Cursa', ra: 5.131, dec: -5.086, mag: 2.78, color: 'A' },
    { name: 'Alphecca Meridiana', ra: 19.158, dec: -37.904, mag: 4.11, color: 'A' },
    { name: 'Errai', ra: 23.656, dec: 77.632, mag: 3.21, color: 'K' },
    { name: 'Alfirk', ra: 21.478, dec: 70.561, mag: 3.23, color: 'B' },
    { name: 'Sualocin', ra: 20.660, dec: 15.912, mag: 3.77, color: 'B' },
    { name: 'Rotanev', ra: 20.626, dec: 14.595, mag: 3.64, color: 'F' },
    { name: 'Tiaki', ra: 22.711, dec: -46.885, mag: 2.11, color: 'M' },
  ];

  /**
   * Deterministic seeded faint starfield distributed uniformly on the celestial sphere.
   * Because these stars have fixed (RA, Dec), they move naturally with the real sky!
   */
  function generateFaintStarfield(count = 620) {
    const stars = [];
    const colorKeys = ['B', 'A', 'A', 'F', 'F', 'G', 'G', 'K', 'K', 'M'];
    let seed = 421973;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    for (let i = 0; i < count; i++) {
      const ra = rand() * 24;
      const u = rand() * 2 - 1; // uniform sin(dec)
      const dec = Math.asin(u) * (180 / Math.PI);
      const mag = 3.6 + Math.pow(rand(), 0.7) * 2.3; // mag 3.6 to 5.9
      const color = colorKeys[Math.floor(rand() * colorKeys.length)];
      const twinklePhase = rand() * Math.PI * 2;
      stars.push({ ra, dec, mag, color, twinklePhase });
    }
    return stars;
  }

  const FAINT_STARS = generateFaintStarfield(620);

  return {
    STAR_COLORS,
    CONSTELLATIONS,
    EXTRA_BRIGHT_STARS,
    FAINT_STARS,
  };
})();
