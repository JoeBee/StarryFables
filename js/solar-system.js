/**
 * Starry Fables — Solar System Worlds (Moon & 7 Major Planets)
 * Local stargazing guides, visual styling, cosmic fun facts, and read-aloud ancient fables
 * so the Moon and planets work seamlessly alongside all 88 constellations.
 */

const SolarSystemData = (() => {
  const BODIES = {
    sun: {
      id: 'sun',
      name: 'Sun',
      meaning: 'Our Daytime Star',
      culture: 'Ancient Greek (Helios) & World Lore',
      symbol: '☀️',
      color: '#ffe27a',
      glowColor: 'rgba(255, 206, 84, 0.56)',
      ring: false,
      spotTip:
        'Never look directly at the Sun with naked eyes, binoculars, or a telescope without certified solar filters! Use this live sky map to safely see where the Sun sits among the daytime constellations.',
      funFact:
        'Sunlight takes about 8 minutes and 20 seconds to travel 150 million kilometers to Earth—and the Sun contains 99.86% of the entire mass of our Solar System!',
      story:
        'Long before clocks or calendars existed, ancient storytellers watched the golden Sun arc across the heavens each day and pictured Helios, the shining charioteer of the dawn. Every morning, as rosy-fingered Aurora opened the eastern gates of the sky, Helios harnessed four swift, fire-breathing horses to his gleaming golden chariot and climbed high over land and sea, bringing warmth, color, and life to every meadow and forest below. By late afternoon he guided his team gently down the western slope toward the cool waters of Oceanus, where a golden boat waited to carry him quietly beneath the northern rim of the world back to the east before sunrise.',
    },
    moon: {
      id: 'moon',
      name: 'Moon',
      meaning: "Earth's Silver Companion",
      culture: 'World Lore & Ancient Greek (Selene)',
      symbol: '🌙',
      color: '#f5efe0',
      glowColor: 'rgba(240, 232, 205, 0.42)',
      ring: false,
      spotTip:
        'Even a pair of simple binoculars transforms the Moon! Look along the terminator—the shadowy line between lunar day and night—where craters cast dramatic long shadows.',
      funFact:
        'The Moon is drifting away from Earth by about 3.8 centimeters every year—roughly the same speed your fingernails grow—and always shows us the same face because its spin matches its orbit.',
      story:
        'In ancient Greece, storytellers looked up at the silvery glow gliding across the night and imagined Selene, the radiant goddess of the Moon. Each evening, after her brother Helios guided the fiery chariot of the Sun below the western sea, Selene stepped into her own luminous silver chariot drawn by two snow-white winged steeds. Wearing a glowing crescent crown, she drove quietly across the dark velvet sky so travelers, sailors, and midnight creatures could still find their way home. One night, gazing down upon the quiet mountains of Caria, Selene saw a peaceful young shepherd named Endymion sleeping beneath the pines. Captivated by his serene spirit, she asked Zeus to grant him eternal, dream-filled youth so she could visit him with gentle beams of moonlight every clear night. Whenever the Moon spills pale silver across rooftops and fields, people of old said Selene was leaning down to whisper softly to the sleeping Earth.',
    },
    mercury: {
      id: 'mercury',
      name: 'Mercury',
      meaning: 'The Swift Messenger Planet',
      culture: 'Ancient Roman & Greek (Hermes)',
      symbol: '☿',
      color: '#cfd5df',
      glowColor: 'rgba(207, 213, 223, 0.35)',
      ring: false,
      spotTip:
        'Mercury stays close to the Sun, so look low near the western horizon shortly after sunset or low in the east just before dawn during its widest swings away from the Sun.',
      funFact:
        'Mercury zips around the Sun in just 88 Earth days—faster than any other planet—yet a single sunrise-to-sunrise day on its cratered surface lasts 176 Earth days!',
      story:
        'Long ago, skywatchers marveled at a nimble little point of light that darted quickly from one side of the Sun to the other, vanishing in the twilight almost as soon as it appeared. The Romans named this fleet-footed wanderer Mercury, after the clever messenger of the gods who wore winged sandals and a winged cap. In ancient tales, Mercury could race between Mount Olympus, the mortal world, and the far corners of the sea in the blink of an eye. Because he moved so swiftly, ancient astronomers once wondered if the evening spark and the morning spark were two different stars altogether—until keen observers realized it was the very same quick traveler looping tirelessly around the Sun.',
    },
    venus: {
      id: 'venus',
      name: 'Venus',
      meaning: 'The Evening & Morning Star',
      culture: 'Ancient Roman & Greek (Aphrodite)',
      symbol: '♀',
      color: '#fff4d6',
      glowColor: 'rgba(255, 240, 198, 0.5)',
      ring: false,
      spotTip:
        'Venus is the brightest planet in our sky—often shining steadily like a dazzling lantern in the twilight west after sunset or east before sunrise, far brighter than any star.',
      funFact:
        'Venus spins backward compared to almost every other planet, so if you could stand beneath its thick golden clouds, you would see the Sun rise in the west and set in the east!',
      story:
        'Before any other star dares to appear at dusk, and long after the rest fade at dawn, one jewel gleams with breathtaking brilliance in the twilight sky. Ancient Romans named this radiant lantern Venus, the goddess of beauty and grace, while earlier skywatchers in Babylon honored her as Ishtar, Queen of Heaven. Mariners steered by her steady light, and poets wrote of her as the Evening Star welcoming the night and the Morning Star announcing the coming day. High above her shimmering cloud tops, Venus catches sunlight like a mirror, reminding every stargazer that our closest planetary neighbor is the brightest beacon in the twilight heavens.',
    },
    mars: {
      id: 'mars',
      name: 'Mars',
      meaning: 'The Red Planet',
      culture: 'Ancient Roman & Greek (Ares)',
      symbol: '♂',
      color: '#ff8a5b',
      glowColor: 'rgba(255, 130, 82, 0.48)',
      ring: false,
      spotTip:
        'Look for a steady, warm rusty-orange light that does not twinkle like nearby stars. Every two years Mars approaches Earth closely and blazes dramatically bright in the midnight sky.',
      funFact:
        'Mars gets its famous rusty color from iron-oxide dust blanketing its deserts, and it is home to Olympus Mons—a giant volcano nearly three times taller than Mount Everest!',
      story:
        'When ancient stargazers noticed a fiery amber star marching steadily across the constellations—sometimes even pausing and looping backward before surging ahead again—they knew it could be no ordinary star. Because its warm crimson hue reminded them of glowing embers and shields in battle, the Romans named it Mars, the bold god of courage and protector of Rome. Today, robotic rovers and helicopters built by explorers on Earth roll across its dusty red valleys, turning an ancient mythical lantern into a real neighboring world.',
    },
    jupiter: {
      id: 'jupiter',
      name: 'Jupiter',
      meaning: 'King of the Planets',
      culture: 'Ancient Roman & Greek (Zeus)',
      symbol: '♃',
      color: '#f5dcb4',
      glowColor: 'rgba(245, 220, 180, 0.48)',
      ring: false,
      spotTip:
        'Jupiter shines with a steady, creamy-white brilliance second only to Venus among planets. Even small binoculars reveal up to four tiny pinpricks of light lined up beside it—its giant Galilean moons!',
      funFact:
        'Jupiter is so colossal that more than 1,300 Earths could fit inside it, and its famous Great Red Spot is a swirling storm larger than our entire planet that has raged for centuries.',
      story:
        'Gliding majestically along the zodiac, taking about one whole year to visit each constellation, this grand golden-white beacon earned the name of Jupiter, king of the Roman gods and ruler of the sky. Ancient storytellers admired how calmly and steadily it moved compared to the restless inner planets. Centuries later, when Galileo pointed one of the first telescopes at Jupiter in 1610, he gasped to see four bright moons—Io, Europa, Ganymede, and Callisto—dancing around the giant planet night after night, proving that not everything in the cosmos circles the Earth.',
    },
    saturn: {
      id: 'saturn',
      name: 'Saturn',
      meaning: 'The Ringed Jewel of Time',
      culture: 'Ancient Roman & Greek (Cronus)',
      symbol: '♄',
      color: '#f0d89a',
      glowColor: 'rgba(240, 216, 154, 0.45)',
      ring: true,
      spotTip:
        'Saturn glows with a calm, pale buttery-gold light along the zodiac. Through even a small backyard telescope, its breathtaking icy rings immediately spring into view.',
      funFact:
        'Saturn’s famous rings stretch over 280,000 kilometers wide yet are often thinner than a two-story house—and Saturn itself is so light for its size that it would float in a giant bathtub!',
      story:
        'Moving at the most patient, unhurried pace of all the bright naked-eye planets—taking nearly thirty years to make a single grand circuit of the sky—Saturn reminded ancient Romans of the measured passage of seasons and harvests. They named it after Saturn, the wise ancient god of time and abundance. For thousands of years nobody guessed the secret it carried, until early telescopes revealed glowing golden rings encircling the distant giant like a celestial crown made of billions of sparkling ice crystals.',
    },
    uranus: {
      id: 'uranus',
      name: 'Uranus',
      meaning: 'The Tilted Ice Giant',
      culture: 'Ancient Greek (Ouranos, Sky Father)',
      symbol: '⛢',
      color: '#8ee6f0',
      glowColor: 'rgba(142, 230, 240, 0.36)',
      ring: false,
      spotTip:
        'Under very dark skies Uranus sits right at the edge of unaided human vision, but binoculars easily pick out its tiny, calm pale-aqua disc against the background stars.',
      funFact:
        'Uranus rolls around the Sun tipped completely onto its side at a 98-degree tilt, giving each of its poles 42 straight years of sunlight followed by 42 years of winter night!',
      story:
        'For millennia, skywatchers believed Saturn marked the very edge of the planetary family. Then in 1781, musician and astronomer William Herschel peered through his handmade telescope and spotted a pale blue-green gem slowly drifting among the stars of Gemini. It was the first new planet ever discovered with a telescope! Astronomers named this serene aquamarine world Uranus, honoring the ancient Greek primordial spirit of the starry sky itself—father of Saturn and grandfather of Jupiter.',
    },
    neptune: {
      id: 'neptune',
      name: 'Neptune',
      meaning: 'The Deep Azure World',
      culture: 'Ancient Roman & Greek (Poseidon)',
      symbol: '♆',
      color: '#6ea4ff',
      glowColor: 'rgba(110, 164, 255, 0.38)',
      ring: false,
      spotTip:
        'Too faint for naked eyes alone, Neptune appears through binoculars or a small telescope as a tiny, steady sapphire-blue point along the ecliptic path.',
      funFact:
        'Neptune was the first planet discovered by pure mathematics before anyone saw it—astronomers calculated where an unseen planet must be hiding by studying its gravitational tug on Uranus!',
      story:
        'Far out in the dim frontier of our Solar System orbits a windswept cobalt world thirty times farther from the Sun than Earth. In 1846, mathematicians noticed Uranus straying slightly off its predicted track and deduced that an invisible outer neighbor must be tugging on it. On the very first night astronomers aimed a telescope at the calculated spot, there shone a deep ocean-blue gem! Honoring its rich sea-like color, skywatchers named it Neptune, after the Roman god of the vast, mysterious oceans.',
    },
  };

  function getMeta(id) {
    return BODIES[id] || null;
  }

  return {
    BODIES,
    getMeta,
  };
})();
