// The same cast and letters for each new reader. Addresses are under .test.
export const people = {
  tara: ['Tara Nair', 'tara@pipal.test'],
  prof: ['Prof. Dev Sen', 'dev.sen@meridian.test'],
  press: ['The Indigo Post', 'hello@indigopost.test', true],
  club: ['Lake Sketch Club', 'meet@lakesketch.test', true],
  power: ['Lumen Electric', 'bills@lumenelectric.test'],
  avi: ['Avin Rao', 'avin@paperboat.test'],
  mia: ['Mira Kale', 'mira@paperboat.test'],
  nikhil: ['Nikhil Bose', 'nikhil@pipal.test'],
  shop: ['Parcel & Pine', 'shop@parcelpine.test', true],
  library: ['Juniper Library', 'desk@juniper.test'],
  train: ['Crosswind Rail', 'tickets@crosswind.test'],
  theatre: ['Peacock Theatre', 'seats@peacock.test', true],
  chai: ['Chai Letters', 'editor@chailetters.test', true],
  garden: ['Garden Circle', 'seeds@gardencircle.test', true],
  music: ['Ambar Sound', 'studio@ambarsound.test'],
  vani: ['Vani Das', 'vani@pipal.test'],
  account: ['Dakiya', 'postmaster@dakiya.test']
};

// First line, then the rest of the letter. The picture in the Indigo Post
// is intentionally separate from the downloadable picture in Tara's note.
const amount = paise => '₹' + (paise / 100).toFixed(2);
function bill(units, rate, fee) {
  return 'Your made-up meter recorded ' + units + ' units. At ' + amount(rate) + ' per unit that comes to ' +
    amount(units * rate) + '. The fixed charge is ' + amount(fee) + '.\n\nTotal this month: ' +
    amount(units * rate + fee) + '. Nothing is payable on this sample bill.';
}
const singles = [
  ['tara', 'Postcard from the hills', 'I finished that drawing by the lake. The little red boat stayed still just long enough!\n\nI left a white border so you can put it up by the window. Tell me if the colours look right on your screen.\n\nTara', 'picture'],
  ['prof', 'Notes for Friday’s seminar', 'Please read the short note on paths before we meet. Bring one example of a connected space to the board.\n\nWe will start with the sketch on page one and leave time for questions.\n\nDev Sen\nDepartment of Mathematics', 'pdf'],
  ['press', 'A city in two colours', 'This week we visit a printing room above a tea shop. The only inks on the shelf are indigo and marigold.\n\nOur cover is a view across the rooftops just after sunrise. It took three tries to line up the two plates.', 'remote'],
  ['club', 'Saturday by the water', 'Meet us at the east steps at 8 am on 16 January. We will spend the first half hour drawing reflections.\n\nBring a pencil, a water bottle and something to sit on. A spare sketchbook is waiting if you need one.', 'calendar'],
  ['mia', 'The rooftop supper', 'The long table fits! Avin has the lanterns and I have the key. See everyone upstairs at six.\n\nPlease come up the green stairs behind the bakery. I’ll leave the side gate open.\n\nMira', 'thread'],
  ['power', 'December bill is ready', bill(54, 600, 2500)],
  ['shop', 'Your parcel is on its way', 'The brown paper parcel left our studio this morning. Look for two ink pads and a roll of cotton ribbon.\n\nOur rider will leave it at the desk in the front hall.'],
  ['nikhil', 'Which route to the old mill?', 'Is the footbridge open again? I have a free afternoon and want to try the path through the tamarind trees.'],
  ['library', 'A book is waiting for you', 'The River and the Road has just been returned. We set it aside on the blue shelf for the next three days.'],
  ['vani', 'Soup for a rainy day', 'Roast the carrots until the edges curl. Add a handful of red lentils and just enough stock to cover.\n\nThe squeeze of lime at the end makes all the difference.'],
  ['chai', 'Five minutes with a potter', 'Our guest this week makes cups with thumbprints instead of handles. The small ones take the longest to finish.'],
  ['avi', 'Have you seen my blue scarf?', 'I think I left it on the wooden bench near your door. Could you put it away for me if you spot it?'],
  ['train', 'Window seat confirmed', 'Seat 14 by the window is yours for the practice trip to Cloudbank. The platform will be marked on the board in the hall.\n\nThis is a made-up booking.'],
  ['garden', 'Seeds to sow in the shade', 'The courtyard gets only two hours of sun. We still found space for mint, parsley and a determined little fern.'],
  ['music', 'Studio time moved to eleven', 'The piano tuner needs an extra hour. Please meet us by the sound desk at eleven instead of ten.'],
  ['prof', 'Reading group · open sets', 'For the next meeting, draw two overlapping discs. Which points have a small open ball lying entirely in the overlap?'],
  ['tara', 'Your spare paintbrush', 'I washed the brush and tucked it into the pocket of your canvas bag. The handle has a little blue dot near the tip.'],
  ['theatre', 'A matinee under the trees', 'Our shadow play moves into the garden for a single afternoon. The front row is on woven mats.'],
  ['mia', 'Two extra chairs', 'The carpenter sent the folding chairs back. They squeak a little but the hinges are solid. Want them for the courtyard?'],
  ['press', 'Inside a handbound book', 'A thread passes through each folded section twice. Look closely at the spine and you can count the days of work.'],
  ['shop', 'We found the green ribbon', 'A new roll arrived with the morning delivery. We can cut a metre for you and hold it until closing time.'],
  ['library', 'One more week with the atlas', 'Your loan was extended. There is no queue for the atlas, so take your time with the coastal maps.'],
  ['nikhil', 'A very small repair', 'One screw was missing from the lamp. I found a match in the tin by the kitchen window. It works again.'],
  ['power', 'Meter reading recorded', 'We logged a sample reading of 54 units for the current cycle. This letter is for practice and needs no reply.'],
  ['club', 'How to pack a sketch kit', 'One pencil, a folded sheet and a stiff envelope will do. Clip the sheet to the envelope if it is windy.'],
  ['vani', 'Cinnamon or cardamom?', 'I am making the orange cake again. Last time you liked the corner piece with all the toasted almonds.'],
  ['avi', 'The yellow bicycle', 'I took the bicycle around the square. The new bell is much louder and the chain no longer catches.'],
  ['garden', 'Compost on the west path', 'Please take one small bag per balcony. Leave the empty sacks in the wooden crate so we can fill them again.'],
  ['press', 'Our favourite shop signs', 'A barber, a baker and a bicycle repairer all chose the same shade of blue. We asked the sign painter why.'],
  ['train', 'Your practice trip in numbers', 'The little train covered 42 kilometres in one hour and thirty minutes. Its average speed was 28 kilometres per hour.'],
  ['music', 'Listening room map', 'Turn left after the ticket window. The listening room is the second door past the courtyard, opposite the brass clock.'],
  ['chai', 'The breakfast edition', 'A cook with one pan and a wooden spoon shows us three ways to use yesterday’s rice.'],
  ['prof', 'A note on office hours', 'I will be in room 12 after the seminar. Bring the diagram you showed me and we can go over it together.'],
  ['tara', 'Rain over the ridge', 'The clouds lifted for a minute at sunset. I could see a white line of rain moving over the far fields.'],
  ['theatre', 'Costume desk volunteers', 'Can you sew on a button or tie a clean bow? We have an afternoon of small jobs before the dress rehearsal.'],
  ['library', 'Quiet room reopened', 'The reading lamps are back on the long table. Each desk has a pencil tray and a socket by the window.'],
  ['shop', 'Winter paper samples', 'The thick cream sheets take ink especially well. We added a small sample to the parcel for you to try.'],
  ['mia', 'A name for the cat', 'We tried Pepper and Biscuit. She ignored both but came running when someone opened the cupboard.'],
  ['power', 'November bill summary', bill(49, 600, 2500)],
  ['garden', 'Small pots for the school', 'The class needs twelve pots with drainage holes. Please rinse out any soil before dropping one at the gate.'],
  ['nikhil', 'Bookshop on the corner', 'They put out a crate of old field guides. I saved the one with the kingfisher on the cover for you.'],
  ['club', 'Ink wash practice', 'Make five squares in a row. Start with plain water and add a drop of ink to the brush before each new square.'],
  ['avi', 'Lunch after the market', 'I can meet you by the clock at half past one. The small place across the lane still makes those lemon potatoes.'],
  ['vani', 'The repaired umbrella', 'Open it slowly the first time. I used a little cotton thread to fasten the loose corner back to the frame.'],
  ['music', 'A softer drum', 'We laid a folded cloth on the drumhead for the last scene. Listen from the back row and tell us what you think.'],
  ['press', 'A lane full of lanterns', 'Every house kept one paper lamp by its front door. The pictures came out soft around the edges.'],
  ['prof', 'Seminar room changed', 'The old chalkboard has a new coat of paint. We will use room 8 until it dries.'],
  ['library', 'A new shelf for local stories', 'We have put the small magazines beside the window. There are six new issues and one handwritten index.'],
  ['chai', 'A letter from the tea stall', 'The owner knows who likes extra ginger before a single word is spoken. Our writer spent a morning at the counter.'],
  ['train', 'Lost and found at Cloudbank', 'We found a striped cloth bag in the waiting room. If it sounds familiar, tell the station desk what was inside.'],
  ['tara', 'Can you lend me a ruler?', 'The wooden one with the brass edge would be perfect. I want to trim the paper for a set of postcards.'],
  ['shop', 'A receipt for your notebook', 'One stitched notebook at ' + amount(18000) + ' and two pencils at ' + amount(1500) + ' each came to ' + amount(18000 + 2 * 1500) + '. This is a practice receipt.'],
  ['theatre', 'The last night of Paper Moon', 'The puppets return to their trunks after tonight. Stay for a short talk with the people behind the screen.'],
  ['mia', 'A spare set of keys', 'The new key has a round head. I put a length of red thread through it so we can tell the two apart.'],
  ['garden', 'When to water basil', 'Try the soil with a finger before reaching for the watering can. Our shaded pots stay damp for much longer.'],
  ['nikhil', 'A longer walk home', 'I followed the stream past the stone trough and came out behind the library. It adds ten minutes but avoids the traffic.'],
  ['power', 'Your sample bill explained', 'We multiply the number of units by the unit price, then add the fixed charge. No payment information is stored here.'],
  ['club', 'Drawing with a single line', 'Keep the pencil on the paper until the timer rings. A pair of shoes makes a good subject for a first attempt.'],
  ['avi', 'The missing chess piece', 'I found the white knight under the sofa. Next time we play, the small salt shaker can stay in the kitchen.'],
  ['music', 'Doors open at dusk', 'We have set aside a seat close to the aisle for the rehearsal. The musicians will take questions afterwards.'],
  ['vani', 'An easy way to dry herbs', 'Wrap the stems loosely with string and hang them where the air moves. The leaves should stay out of direct sun.'],
  ['press', 'The blue walls of Market Lane', 'There are seven different blues on the same block. We brought paint cards and tried to name each one.'],
  ['prof', 'First problem sheet', 'Take the intervals (0, 2) and (1, 3). Write their intersection and union, then sketch both on the same number line.'],
  ['library', 'Your reading card', 'You can borrow four books at a time on your made-up card. A stamp on the paper slip tells you when each is due.'],
  ['train', 'The early train has a new stop', 'The morning service now pauses at Fern Bridge. Please let the conductor know before you reach the river.'],
  ['theatre', 'Welcome to the balcony', 'We saved the programme from the opening show. Pick up a copy by the green curtains on your way in.'],
  ['chai', 'A first cup together', 'This small letter arrives once a week. We write about the people who keep a city fed from dawn to dusk.'],
  ['shop', 'How we wrap a parcel', 'Cotton string holds the paper in place. Slip a finger under the knot and pull the shorter end to open it.'],
  ['garden', 'The first seed swap', 'Bring a paper envelope and write the name of the plant on the front. We will share a little space on the potting table.'],
  ['account', 'Welcome to Dakiya', 'Your made-up mailbox is ready. Star a letter to keep it close, or write a note to a friend at a .test address.\n\nAll the mail and people here are fictional. No letter leaves Dakiya.']
];

const conversation = [
  ['avi', 'Lanterns are ready. The last string reaches all the way from the door to the water tank.'],
  ['tara', 'I’ll bring the little paper place cards and a pencil for any late additions.'],
  ['nikhil', 'I counted eleven people, including the two from the pottery room. I can carry up a stool.'],
  ['mia', 'Good news. The bakery has a long table we can borrow if it fits through the door.'],
  ['avi', 'I measured the landing. There is room to turn the corner if we take the legs off first.'],
  ['tara', 'I vote for six. That gives us half an hour of light before we need the lanterns.'],
  ['mia', 'Would six work for everybody? The roof is ours until nine and we need time to sweep.'],
  ['nikhil', 'I have a pot big enough for the rice. I can bring it upstairs wrapped in a towel.'],
  ['avi', 'Yes please. I can take care of the lights and find a few chairs from the studio.'],
  ['mia', 'Shall we have supper on the roof this week? It is finally cool enough to sit outside.']
];

const file = {
  pdf: { name: 'Paths and loops.pdf', asset: 'seminar.pdf', type: 'application/pdf' },
  picture: { name: 'Lake postcard.svg', asset: 'lake.svg', type: 'image/svg+xml' },
  calendar: { name: 'Lake sketch.ics', asset: 'sketch.ics', type: 'text/calendar' }
};
const minute = 60000;
export function seed(joined) {
  const recent = [6, 24, 51, 93, 125, 177, 263, 342, 450, 580, 930, 1112];
  function item(i, [sender, subject, words, kind], age, thread) {
    const id = 'm' + (i + 1);
    return { id, thread: thread || id, sender, subject, words,
      at: joined - age * minute, folder: 'inbox',
      unread: [0, 1, 3, 4, 7, 8, 13, 17, 24, 32, 47, 61].includes(i),
      starred: [1, 6, 15, 25, 40].includes(i),
      files: file[kind] ? [file[kind]] : [], remote: kind === 'remote' };
  }
  return [
    ...singles.map((row, i) => item(i, row, recent[i] || 1440 + (i - 12) * 437 + i % 3 * 53)),
    ...conversation.map(([sender, words], i) => item(singles.length + i, [sender, singles[4][1], words], 170 + i * 121, 'm5'))
  ];
}
