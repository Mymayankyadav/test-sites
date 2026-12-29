// The same twelve invented phones are stocked by each of the three shops.
export const COLORS = [
  { name: 'Ink', hex: '#293344' },
  { name: 'Sea', hex: '#527d85' },
  { name: 'Clay', hex: '#c68265' }
];
export const MEMORY = [128, 256];
export const PHONES = [
  ['nila-5', 'Nila 5', 'Nila', 'Room for every little thing.', 'A bright everyday phone, with a steady camera and a battery made for the long way home.', '6.4-inch OLED', '5,000 mAh', '50 MP', 'Nila River 5', 3999900, 14],
  ['nila-mini', 'Nila Mini', 'Nila', 'Small in the hand. Big on the day.', 'A light, pocket-friendly phone with a crisp screen and the same simple Nila controls.', '5.8-inch OLED', '4,300 mAh', '48 MP', 'Nila River 3', 2499900, 10],
  ['aamra-one', 'Aamra One', 'Aamra', 'A fresh start, every morning.', 'A balanced phone with a clean screen, quick charging and a camera that keeps things natural.', '6.5-inch OLED', '5,100 mAh', '50 MP', 'Aamra Seed 4', 2799900, 16],
  ['aamra-pro', 'Aamra Pro', 'Aamra', 'A little more room to make.', 'A sharp display and a flexible three-camera system for notes, sketches and everyday discoveries.', '6.7-inch OLED', '5,200 mAh', '64 MP', 'Aamra Seed 6', 4799900, 8],
  ['tara-lite', 'Tara Lite', 'Tara', 'All the essentials, lightly done.', 'A straightforward phone with clear calls, a roomy battery and an easy-to-read display.', '6.3-inch LCD', '5,000 mAh', '32 MP', 'Tara Beam 2', 1499900, 18],
  ['tara-max', 'Tara Max', 'Tara', 'Stay out a little longer.', 'A broad screen and a large battery, with space for your maps, photos and late-night reading.', '6.8-inch OLED', '6,000 mAh', '50 MP', 'Tara Beam 5', 3399900, 9],
  ['vaayu-s', 'Vaayu S', 'Vaayu', 'A clear view of your world.', 'A smooth-scrolling display, comfortable edges and a bright lens in one neat package.', '6.6-inch OLED', '5,100 mAh', '64 MP', 'Vaayu Breeze 5', 3599900, 12],
  ['vaayu-note', 'Vaayu Note', 'Vaayu', 'A place for passing thoughts.', 'A generous display for reading and lists, with a textured back that feels at home in your hand.', '6.7-inch LCD', '5,400 mAh', '50 MP', 'Vaayu Breeze 3', 2599900, 11],
  ['megha-8', 'Megha 8', 'Megha', 'Make space for ordinary wonders.', 'A friendly everyday phone with reliable basics, soft corners and a simple camera app.', '6.4-inch LCD', '5,000 mAh', '48 MP', 'Megha Cloud 3', 2099900, 15],
  ['megha-fold', 'Megha Fold', 'Megha', 'Open up another possibility.', 'A made-up folding phone with a wide inner display and a useful little screen on the outside.', '7.2-inch folding OLED', '4,800 mAh', '64 MP', 'Megha Cloud 7', 6799900, 6],
  ['peepal-go', 'Peepal Go', 'Peepal', 'Good things, within reach.', 'A simple starting point: a clear display, expandable storage and enough battery for the day.', '6.1-inch LCD', '4,800 mAh', '32 MP', 'Peepal Leaf 2', 1199900, 20],
  ['peepal-plus', 'Peepal Plus', 'Peepal', 'A little extra, every day.', 'A larger screen, a brighter camera and a warm matte finish for the things you do most.', '6.5-inch OLED', '5,200 mAh', '50 MP', 'Peepal Leaf 4', 2299900, 13]
].map(([id, name, brand, tagline, description, display, battery, camera, chip, price, stock]) => ({
  id, name, brand, tagline, description, colors: COLORS.map((c) => ({ ...c })), memory: [...MEMORY],
  specs: { display, battery, camera, chip }, price, stock
}));

export const PRICES = Object.fromEntries(PHONES.map((p) => [p.id, p.price]));
