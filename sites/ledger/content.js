// Original fiction for LEDGER. Every place, person and event below is invented.
const paras = text => text.trim().split(/\n\s*\n/);

export const ARTICLES = [
  {
    id: 'river-minute', title: 'The river bell returns, one careful crossing at a time',
    section: 'Town', dek: 'Live notes from a small ferry landing as its repaired bell is put back to work.',
    byline: 'Mira Venn', lang: 'en', kind: 'live', at: '2026-12-29T10:00:00+05:30', future: false,
    cover: 'images/river-minute.svg',
    paragraphs: paras(`The first person to hear the bell at River Minute Landing this morning was not waiting for a boat. Orel Fen had come to collect a sack of empty bottles from the ferry office. He stopped with the sack over his shoulder, listened to the short second note, and looked up at the roof. After eleven days of handwritten departure notices, the landing had its familiar voice again.

The bell was taken down after a loose support made it tilt against the timber beam. Boat keeper Sella Mor insisted that the repair should include the beam, not simply a tighter bolt. For most of the closure, passengers found a small drawing pinned beside the timetable: a bell, a beam, and an arrow pointing to the part nobody usually noticed. The drawing was made by one of the workshop apprentices.

This morning's crossing is a gradual return to the usual routine. The first boat carries only the keeper, a second crew member, and two sandbags used to check its balance. Passengers wait behind a painted line on the upper path. The lower step remains damp, and a crew member is asking people to leave bicycles on the rack until the boarding call. There is no celebration planned, although someone has brought a tin of short biscuits.

Several residents say the temporary silence changed the shape of their mornings. A bell is not an exact clock, but its two departure notes tell nearby shopkeepers when to put out the first crate and tell walkers whether to hurry. Neighbour Pavi Renn said she missed the sound without missing the rush that sometimes followed it. During the repair she began reaching the landing early enough to sit on the wall.

The workshop has returned the old clapper rather than fitting a brighter replacement. A new leather strip now separates the mounting plate from the beam. Mor described the aim as keeping the bell recognisable while allowing its support to move a little with the weather. The removed wood will be kept in the ferry office so residents can see the split that prompted the work.

Our reporter is staying at the landing through the first public trips. The notes below follow boarding, access, and the short journey to Willow Bank. They are observations from this fictional morning, not an emergency service or a transport promise. The order of the notes follows a repeating demonstration cycle, with a fresh observation displayed every twenty seconds.`),
    liveUpdates: [
      '10:00 — The keeper rings two short notes. The test boat is leaving the upper landing with the repair crew aboard.',
      '10:02 — The test boat has reached Willow Bank. A crew member checks the return ramp before passengers are invited down.',
      '10:04 — Boarding begins at River Minute. Bicycles are being loaded after the first group of foot passengers.',
      '10:06 — The public crossing is under way. Seven passengers and two bicycles are aboard; the bench nearest the bow remains empty.',
      '10:08 — A volunteer has moved the handwritten notice to the upper path, where it can be read without using the steps.',
      '10:10 — The first public group is ashore at Willow Bank. The keeper is allowing extra time for a passenger with a wheeled shopping bag.',
      '10:12 — The return boat approaches the landing. The repaired bell is still being rung by hand, with no automatic signal.',
      '10:14 — Both landing gates are open. The crew pauses for another check of the bell support before the next demonstration cycle.'
    ]
  },
  {
    id: 'market-count', title: 'Five counters, one market morning',
    section: 'Ideas', dek: 'A modest count records 250 more visits. What it can tell the bazaar, and what it cannot.',
    byline: 'Nerin Vale', lang: 'en', kind: 'data', at: '2026-12-29T09:30:00+05:30', future: false,
    cover: 'images/market-count.svg',
    paragraphs: paras(`At Reed Gate, the volunteer with the clipboard stood beside the empty flower tubs. At Canal Yard, another counted from a folding chair under a striped awning. Five pairs of volunteers spent the same half hour recording people entering their corners of the Morrow Market on two successive market mornings. Their sheets, checked together at the end of each session, offer a small picture of a busier bazaar.

Across the five entrances, recorded visits rose from 1,000 in the earlier session to 1,250 in the later one. That is an increase of 250 visits, or 25 per cent of the earlier total. Every entrance showed an increase, although the changes were not equal. Reed Gate and Bell Steps each recorded sixty additional visits. South Arcade recorded thirty more, the smallest numerical rise in the group.

The word visits matters. Volunteers counted entries, not individual residents. Someone who left through one entrance and returned through another could be counted twice. They did not record names, ages, purchases, or the length of a stay. A person passing through the market on the way to a bus stop was included in the same way as a person buying a week's vegetables. These are doorway counts, not a customer census.

Both observations ran from half past nine until ten. The organisers kept the counting positions and instructions the same. They also noted obvious interruptions: one delivery trolley briefly narrowed Bell Steps during the first session, while a pavement musician drew a small stationary crowd near Brick Court during the second. Neither incident was used to adjust the published figures. The original totals are shown in the table.

The market committee had recently moved a noticeboard and opened a second gap in the canvas fence at Canal Yard. It would be tempting to credit those changes for all the extra entries. The count cannot establish that connection. Weather, stall attendance, errands, and simple chance may also have influenced the two mornings. There were no comparison entrances elsewhere and no attempt to hold those other conditions constant.

For stallholder Iven Sore, the useful result is less dramatic than a claim of success. The figures give the committee a shared starting point for a conversation that previously relied on memories of busy moments. He would like another pair of counts before changing the delivery timetable. Flower seller Ama Pell wants the next observation to include the quiet quarter hour before closing, when a different set of problems appears.

The chart uses the same zero baseline and the same scale for both sessions. A longer bar means more recorded entries; it does not stand for money spent. The table keeps the exact values available for anyone who wants to check the arithmetic. The committee plans to keep the pencil sheets in its public notice folder, including the awkward notes and crossed-out subtotals that were corrected before these figures were added together.`),
    table: {
      caption: 'Recorded entries during the same 30-minute window on two fictional market mornings.',
      headers: ['Entrance', 'Earlier count', 'Later count', 'Additional visits'],
      rows: [['Reed Gate',200,260,60],['Brick Court',180,225,45],['Bell Steps',240,300,60],['South Arcade',160,190,30],['Canal Yard',220,275,55],['Total',1000,1250,250]]
    },
    chart: {src:'images/market-count-chart.svg',alt:'Paired horizontal bars on a common zero-to-300 scale: Reed Gate 200 and 260; Brick Court 180 and 225; Bell Steps 240 and 300; South Arcade 160 and 190; Canal Yard 220 and 275.',caption:'Earlier and later counts, drawn directly from the five entrance rows. The total rises from 1,000 to 1,250.'}
  },
  {
    id:'three-streets', title:'Three streets learning to share a single square',
    section:'Town', dek:'A walk through the deliveries, benches, and small agreements that hold Lark Square together.',
    byline:'Tavi Orr', lang:'en', kind:'parts', at:'2026-12-29T08:45:00+05:30', future:false,
    cover:'images/three-streets.svg', paragraphs:[],
    parts:[
      {title:'1. The hour of the handcarts',paragraphs:paras(`Before the shutters rise on Lark Square, the square belongs to people carrying things. A flour sack crosses from Basin Street. Two crates of bulbs arrive from Needle Lane. From Copper Walk comes a handcart with one wheel that makes a dry clicking sound. Each route meets beside the old fountain, which has been filled with gravel since its pipe broke three winters ago.

The new delivery agreement looks unimpressive on paper. Heavy carts use the north edge before nine. Smaller deliveries can cross the centre after the benches have been wiped. Nobody has a reserved path, and the note says a person moving slowly should not be hurried. The rules were written during a meeting that lasted longer than the deliveries they now govern.

At first, baker Vela Dorn worried that a shared timetable would become an excuse to blame anyone running late. She changed her mind when the fruit seller offered to receive her flour on mornings when the bakery door stayed locked. The agreement began to work when people found ways to help each other meet it. A printed sheet alone could not have carried the sacks.

By a quarter past nine the clicking cart is gone. Its owner has left a small wedge under the loose fountain cover, an improvised repair that will stay until the caretaker arrives. The square has already changed jobs.`)},
      {title:'2. Where the benches face',paragraphs:paras(`The two new benches face one another, which proved more controversial than their colour. One group wanted a clear view down Copper Walk. Another wanted somewhere to sit without watching traffic. During a trial week, the caretaker moved the benches every evening and marked their previous positions with chalk. The pale rectangles made the argument visible without making any position permanent.

On the third morning, a child used the facing benches as the two shores of an imaginary river. On the fourth, three older neighbours stayed long enough to share a flask. On the fifth, a shop assistant discovered that she could read in the corner seat without the afternoon light catching the page. None of these uses appeared in the caretaker's original list.

The benches now sit at a slight angle rather than directly opposite. There is room between them for a wheeled bag or a small pushchair. The end nearest the fountain has been left open, after residents pointed out that a planter would turn the route into a narrow channel. The planter is beside the noticeboard instead, where it receives the same attention from a determined sparrow.

Their final position may still change. For the moment, the caretaker has kept the chalk. It is easier to move a line on a paving stone than to defend a decision simply because somebody once called it final.`)},
      {title:'3. A square after closing',paragraphs:paras(`After the shops close, Lark Square becomes a route home. Light from a kitchen window reaches the fountain, while a lamp outside the repair stall illuminates the uneven paving beside Needle Lane. Residents asked for a brighter central lamp. The eventual change was smaller: the caretaker turned the existing shade and trimmed a branch that had begun to cover it.

On our evening visit, the square is neither crowded nor empty. A neighbour pauses to read the noticeboard. Someone crosses without stopping. A shopkeeper counts the folded chairs before bringing them inside. Two friends settle on the facing benches and let their conversation fall quiet. The place accommodates all of them without requiring a shared purpose.

There are unresolved details. The gravel fountain collects paper after windy nights. The handcart route still passes a drain that catches narrow wheels. A request for a public tap has been returned with questions about who would close it at night. The residents' notebook lists these matters beside completed jobs, so progress does not erase the remaining work.

What has changed is the way the three streets speak about the centre. They used to describe it as the space between their shops. Now, more often, they call it the square. That small shift does not repair the drain or carry the flour. It does suggest that the next argument will begin with something held in common.`)}
    ]
  },
  {
    id:'twenty-windows',title:'Twenty windows, twenty ways to greet a street',
    section:'Culture',dek:'Drawings from the imaginary town of Brindle: workrooms, quiet corners, and the view from the pavement.',
    byline:'Drawings by Elia Moss; words by Ivo Fenn',lang:'en',kind:'gallery',at:'2026-12-29T08:20:00+05:30',future:false,
    cover:'images/twenty-windows.svg',
    paragraphs:paras(`A window is a small arrangement between a room and a street. Some offer a clear view inside. Others show only a curtain, a plant, or the reflected shape of a building opposite. For this picture essay, illustrator Elia Moss imagined a walk through Brindle and drew twenty windows that might be encountered along the way. No photograph or real address sits behind these drawings.

The sequence begins with places of work. The bakery displays its morning loaves on a deep sill. At the repair room, a lamp points towards a half-open radio. A florist's high shelf leaves the lower pane clear enough for a child to look through. These rooms make different offers to a passer-by: something to buy, a service to request, or simply evidence that somebody is already at work.

Further along the walk, the windows become less declarative. A kitchen has two cups and no visible occupant. A reading room shows the backs of books. A curtain in the blue house has been tied unevenly, leaving one corner lower than the other. Moss kept those small imbalances because perfectly arranged windows began to look like shop displays even when they belonged to private rooms.

Each drawing uses the same square frame, but the buildings do not share a single style. Some openings have an arch. Others are broad and plain. A few are divided by thick timber bars. The repeated size makes it possible to compare their choices without pretending that the houses were designed together. The sequence is a collection of neighbours, not a catalogue of matching parts.

The final images return to the pavement. A bicycle waits beneath a narrow pane. A notice has been placed where a departing visitor will see it. The last window contains only a shaded lamp, with the rest of the room left unreadable. It offers no clue about the person inside and does not need to. A street can feel inhabited without every private story being made available to it.`),
    images:Array.from({length:20},(_,i)=>({src:`images/window-${String(i+1).padStart(2,'0')}.svg`,alt:[
      'An arched bakery window with three loaves on a warm sill.','A blue repair-room window showing a desk lamp and an open radio.','A florist window filled with three tall stems in different vases.','A kitchen window with two cups and a small red kettle.','A reading-room window with an uneven row of coloured books.','A window behind a blue curtain tied higher on its left side.','A workshop window with wooden tools hanging above a bench.','A narrow window above a bicycle leaning against the wall.','A green grocery window with stacked boxes of round fruit.','A square window with a sleeping cat on the inner sill.','A canal-side window reflecting blue water beneath a bridge.','A sewing-room window with a spool, fabric, and a small machine.','A conservatory window showing broad leaves and a watering can.','A potter window with three finished bowls and a tall jug.','A window with a folded paper notice and an empty chair.','A tea-room window with three hanging cups and a round table.','A clock-maker window showing two clocks with different faces.','A music-room window with a silent bowed instrument on a stand.','A high window beside a coat hook and a pair of muddy boots.','A night window with a single shaded lamp behind a dark pane.'
    ][i],caption:[
      'The baker places the smallest loaf nearest the glass.','The repair lamp leaves one bright circle on the bench.','The florist keeps the bottom of the pane clear.','Two cups wait beside a kettle that has lost its lid.','The reading room has no rule about matching book heights.','One curtain tie sits a little higher than the other.','A tool returns to its hook before the next job begins.','The bicycle belongs to someone who expects to leave soon.','Fruit boxes turn the lower pane into a patchwork of circles.','The warmest part of the sill has already been claimed.','The canal appears in the glass even when nobody looks out.','A scrap of cloth remains beneath the sewing-machine foot.','Leaves overlap the view without closing it completely.','The potter leaves room between the finished pieces.','A note is angled towards the person about to go outside.','The cups hang above a table just large enough for two.','Two clock faces share a window and disagree about nothing urgent.','The instrument rests; this is a picture of a quiet room.','Mud stays by the door while the coat dries above it.','One lamp is enough to say that the room is occupied.'
    ][i]}))
  },
  {
    id:'hindi-library',title:'छोटी पाठशाला की खिड़की अब शाम को भी खुलती है',
    section:'Culture',dek:'काल्पनिक कस्बे नीलसर में किताबों का एक कमरा अपने पाठकों के समय के अनुसार बदल रहा है।',
    byline:'रावी सेन',lang:'hi',kind:'article',at:'2026-12-29T08:00:00+05:30',future:false,
    cover:'images/hindi-library.svg',
    paragraphs:paras(`नीलसर की पुरानी पाठशाला में शाम की पहली रोशनी किसी बड़े समारोह के लिए नहीं जली। दरवाज़े के पास रखी मेज़ पर एक हरा लैंप आया, खिड़की की कुंडी खोली गई और बाहर की तख्ती पर नया समय लिख दिया गया। अब यह काल्पनिक पुस्तकालय सप्ताह में तीन दिन सूरज ढलने के बाद भी खुला रहेगा। बदलाव छोटा है, लेकिन उन पाठकों के लिए उपयोगी है जो दिन में दुकान, खेत या अपने घर के काम से बाहर नहीं निकल पाते।

पुस्तकालय संभालने वाली मीरा तवल ने बताया कि शाम का विचार बच्चों की बैठक से निकला। बच्चे चाहते थे कि उनके घर के बड़े लोग भी वह कमरा देखें जहाँ वे चित्रों वाली किताबें पढ़ते हैं। पहले रविवार का प्रस्ताव रखा गया, फिर मालूम हुआ कि कई दुकानदारों के लिए रविवार सबसे व्यस्त दिन है। आखिरकार अलग-अलग परिवारों से बात करके तीन शामें चुनी गईं। अगले महीने समय की फिर समीक्षा होगी।

नई व्यवस्था के लिए नई अलमारियाँ नहीं खरीदी गईं। दो पुरानी मेज़ों को जोड़कर बीच में रखा गया है। खिड़की के सामने की कुर्सी हटाई गई, ताकि वहाँ से आने-जाने का रास्ता खुला रहे। एक छोटी चौकी पर बड़े अक्षरों वाली किताबें रखी हैं। कमरे का नक्शा बनाने वाले बच्चों ने कहा कि किताब तक पहुँचने के लिए किसी को पहले कुर्सी नहीं खिसकानी चाहिए।

पहली शाम दर्जी हेमु पाल अपने अधूरे कपड़े का थैला लेकर आए। उन्होंने कोई किताब घर नहीं ली। आधा घंटा बैठकर एक यात्रा-वृत्तांत पढ़ा और लौटते समय अपना नाम आगंतुक रजिस्टर में लिख दिया। उनके बाद आईं सरला नीर ने बगीचे की किताब माँगी, लेकिन पौधों की सूची से अधिक ध्यान उसमें बने चित्रों पर दिया। पुस्तकालय में उस दिन किसी ने यह नहीं पूछा कि पढ़ना कितना पूरा हुआ।

बच्चों के लिए एक नियम बदला है। अब लौटाई गई किताब सीधे अलमारी में रखने की जगह पहले खिड़की के पास वाली टोकरी में जाएगी। अगले पाठक को पुस्तक देने से पहले उसके पन्ने देखे जाएँगे। मीरा के अनुसार यह निगरानी नहीं, देखभाल का तरीका है। पिछले महीने दो किताबों में ढीले पन्ने मिले थे, जिन्हें समय पर जोड़ दिया जाता तो वे अलग होकर गुम नहीं होते।

शाम के समय कमरे की चाबी दो स्वयंसेवकों के पास रहेगी। बंद करने से पहले वे लैंप, खिड़की और बरामदे की जाँच करेंगे। बाहर लगी तख्ती पर यह भी लिखा है कि यदि कमरा किसी दिन नहीं खुल पाए, तो सूचना दोपहर तक लगा दी जाएगी। पाठकों ने कहा कि रोज़ खुलने के वादे से अधिक ज़रूरी है कि बताए गए समय पर भरोसा किया जा सके।

अभी सबसे बड़ी माँग अधिक किताबों की नहीं, बैठने की एक और जगह की है। खिड़की के नीचे लंबी बेंच बनाने का सुझाव आया है, पर निर्णय अगली बैठक तक टाल दिया गया। कुछ पाठक वहाँ खाली जगह चाहते हैं। नई शामों ने पुस्तकालय को एक तैयार उत्तर नहीं दिया है। उन्होंने लोगों को साथ बैठकर अगला प्रश्न पूछने का समय दिया है।`)
  },
  {
    id:'german-canal',title:'Am stillen Kanal bekommt die Pause einen Platz',
    section:'World',dek:'In der erfundenen Stadt Faltenau verändern drei Bänke einen Weg, der bisher nur zum Durchgehen gedacht war.',
    byline:'Lena Vorst',lang:'de',kind:'article',at:'2026-12-29T07:45:00+05:30',future:false,
    cover:'images/german-canal.svg',
    paragraphs:paras(`Am Nordkanal von Faltenau steht die erste neue Bank nicht an der schönsten Aussicht. Von dort sieht man eine niedrige Mauer, den Rücken eines Bootsschuppens und zwei Weiden. Gerade deshalb hatte sich die Nachbarschaft für diesen Platz entschieden. Wer hier sitzt, muss weder den Weg beobachten noch sich wie ein Teil der Aussicht fühlen. Die Bank bietet eine Pause, ohne aus ihr ein Ereignis zu machen.

Die drei Bänke gehören zu einem kleinen Versuch der erfundenen Stadt. Bis zum nächsten Treffen bleiben ihre Standorte veränderbar. Unter den Füßen liegen breite Holzplatten, damit keine neuen Löcher in den alten Pflasterstreifen gebohrt werden mussten. Auf einem Schild steht eine einfache Bitte: Hinweise sollen den Ort und die Uhrzeit beschreiben, nicht die vermuteten Absichten anderer Menschen.

Schon am ersten Nachmittag zeigte sich, weshalb diese Bitte sinnvoll ist. Eine Bewohnerin meldete, dass die mittlere Bank den Weg zu verengen schien. Ein anderer schrieb, sie stehe zu weit vom Wasser entfernt. Bei einer gemeinsamen Begehung fanden beide eine dritte Möglichkeit. Die Bank wurde ein Stück gedreht. Nun bleibt die gerade Linie des Weges frei, während Sitzende weiterhin den Kanal sehen können.

Der Bootsbauer Jaro Wendt nutzt die südliche Bank meist nur wenige Minuten. Er stellt seine Tasche ab, bindet einen lockeren Schuh und geht weiter. Für ihn liegt der Gewinn darin, nichts rechtfertigen zu müssen. Man muss hier kein Getränk bestellen und nicht warten, bis eine bestimmte Veranstaltung beginnt. Die Bank steht auch dann zur Verfügung, wenn jemand keinen besonderen Grund für eine Pause hat.

Die Pflege ist noch nicht endgültig geregelt. Zwei Hausgemeinschaften haben angeboten, Blätter und Papier einzusammeln. Die Werkstatt übernimmt zunächst die Prüfung der Schrauben. Niemand möchte daraus eine unsichtbare Verpflichtung machen, die später immer bei denselben Personen landet. Deshalb hängt neben dem Lageplan eine Liste der tatsächlich erledigten Arbeiten. Sie zeigt auch die Tage, an denen nichts gemacht werden musste.

Ein Vorschlag für Blumenkästen wurde vorläufig zurückgestellt. Mehrere Anwohner möchten zuerst sehen, wie der Weg bei Regen genutzt wird. Außerdem könnte ein Kasten genau den Platz beanspruchen, den jemand für einen Rollwagen benötigt. Die Gruppe hat sich darauf verständigt, freie Fläche nicht automatisch als unfertige Gestaltung zu behandeln. Manchmal ist der nicht belegte Raum der nützlichste Teil eines Entwurfs.

Bei unserem Besuch am frühen Abend saßen zwei Menschen auf der mittleren Bank und sprachen leise. Auf der nördlichen lag nur ein gefalteter Schal, dessen Besitzer wenige Schritte entfernt am Geländer stand. Die dritte blieb leer. Der Versuch hatte damit weder versagt noch bereits alles bewiesen. Er hatte dem Kanalweg eine Möglichkeit hinzugefügt. Ob sie an den richtigen Stellen liegt, wird die Nachbarschaft weiter im Alltag herausfinden.`)
  },
  {
    id:'night-tram',title:'The last tram makes room for a slower goodbye',
    section:'Town',dek:'At Gannet Terminus, an extra pause is changing the final journey of the evening.',
    byline:'Olin Rusk',lang:'en',kind:'article',at:'2026-12-29T07:30:00+05:30',future:false,
    cover:'images/night-tram.svg',
    paragraphs:paras(`The last tram reaches Gannet Terminus with its interior lights brighter than the street outside. Usually there are only a few passengers left: a kitchen worker carrying a folded apron, someone with a shopping bag, a reader who closes a book when the wheels begin to slow. For the next fortnight, the driver will wait an extra two minutes before beginning the empty return to the depot.

The pause is part of a small timetable experiment proposed by the terminus attendants. They noticed that the final passengers often needed more time to collect their belongings than people arriving earlier in the evening. This was not always a question of mobility. A long shift could leave someone distracted. A large parcel could take a moment to lift. A visitor could simply be unsure which side of the platform led to the square.

Driver Enna Sol describes the change as making the end of the service visible. She opens the doors, announces the terminus, and waits before walking through the carriage. The empty return still leaves within its existing depot window. The added pause comes from time that drivers previously spent waiting at a signal farther down the track, so it has not created a later departure for the next morning's service.

On the first trial evening, nobody needed the full two minutes. A passenger asked where to find the footbridge. Another checked under a seat for a glove that was already in his coat pocket. The attendant used the remaining time to gather a paper cup and straighten the route map. Sol said an uneventful pause was an acceptable result; the point was to make room for need, not to produce it on schedule.

The experiment also includes a brighter sign at the platform exit. It lists the square, the footbridge, and the sheltered waiting area in the order a departing passenger will encounter them. The sign was tested with neighbours who rarely use the tram. Their questions exposed an old problem: the previous arrow pointed to the depot gate, a route familiar to staff but closed to the public.

Attendants will record whether the pause helps and whether it causes problems elsewhere. They are not collecting passenger names. The review sheet asks for practical observations, such as a blocked door, a difficult parcel, or uncertainty about the exit. At the end of the fortnight, the timetable group will decide whether the last tram should keep its slower goodbye.`)
  },
  {
    id:'roof-garden',title:'A garden above the laundry, built at the speed of trust',
    section:'Ideas',dek:'The residents of Thread House wanted a roof garden. First they had to decide who would carry the water, hold the keys, and make room for a different idea.',
    byline:'Sela Marr',lang:'en',kind:'long',at:'2026-12-29T07:00:00+05:30',future:false,
    cover:'images/roof-garden.svg',
    paragraphs:paras(`On the morning the first planter reached the roof of Thread House, nobody put a plant in it. The wooden box sat beside a stack of folded laundry racks while six residents looked at the space around it. One thought it should move towards the wall. Another wanted to know how a sheet would hang above it. A third had brought a watering can and discovered that the nearest tap was two floors below. The garden began with an empty container and three practical disagreements. In retrospect, the residents say, that was a useful beginning.

Thread House is an invented building in the equally invented town of Bellmere. It has eighteen flats, a shared laundry room, and a roof that had long served several purposes without being formally assigned to any of them. People dried bedding there, watched distant weather, stored broken chairs for a few days that sometimes became months, and stood beside the parapet to make private telephone calls. When a resident proposed a garden, the roof was described as unused. The first walk around it revealed how inaccurate that description was. Almost every apparently empty corner already had a place in someone's routine.

The proposal came from Aven Pell, who had grown herbs in a deep kitchen window until a neighbouring wall blocked much of the light. Aven imagined four boxes, a bench, and enough greenery to make the roof feel less like the back of the building. At the first residents' meeting, she brought a drawing with neat rows of plants. The drawing did not include laundry. It also left out the folding chair used by a neighbour who came upstairs when his flat became crowded. Those omissions were not deliberate, but they shaped the conversation more than the plants did.

Instead of voting on the finished drawing, the residents agreed to mark out its footprint. They carried chalk and a measuring tape upstairs, then drew rectangles where the planters might stand. Over the following week, people used the roof as usual and noted when they stepped across a line. A rectangle near the doorway was crossed repeatedly. Another interfered with the widest laundry rack only when large sheets were hanging. The exercise did not decide what mattered most. It made existing uses visible enough for people to discuss them without relying entirely on memory or confidence.

Building caretaker Ressa Noll asked for a separate review before anything heavy was brought up. The residents arranged for the building's fictional maintenance team to assess the proposed locations and containers. Their approved plan limited the boxes to marked areas and kept access to the roof drain open. This article does not offer a construction method or a general assurance about roofs. Thread House's arrangement belongs to its own invented circumstances. What interested the residents was the sequence: they checked the building's requirements before treating an attractive drawing as a promise that could safely be fulfilled.

The next dispute concerned water. Aven volunteered to carry it at first, but another resident, Oda Vell, objected to a plan that worked only because its proposer was unusually determined. Oda had seen shared projects become a single person's second job. She asked everyone to write down the time they could reliably offer in an ordinary week, including weeks when the project no longer felt new. The answers were modest. Some people could help on one evening. Others could carry a small can but not a heavy bucket. Two offered to keep records rather than lift anything.

Those answers changed the planting list. The group reduced the number of containers and postponed a proposed row of thirsty decorative plants. They also placed the watering cans beside the laundry-room tap, with a clear note showing which belonged to the garden. The rota described tasks rather than assigning a whole day to one person: check the containers, carry the agreed amount, record what happened. A blank space meant the job had not been done. It was not to be filled later from assumption, even when everyone felt certain that somebody must have taken care of it.

The record book soon became more interesting than the rota. One entry said the soil still felt damp after a cool morning. Another noted a cracked handle on the smaller can. Someone drew a leaf because they did not know the plant's name. Ressa added a pocket at the back for receipts and the approved layout. The book was kept inside the laundry room, where residents could read it without climbing to the roof. It became a shared memory of the garden, including the parts that did not look particularly successful in photographs.

Keys raised a different question. The roof door had previously been opened by whoever happened to know where the spare was kept. A garden would bring more visits, some by children and some by guests. Residents agreed on stated opening hours and named key holders, while keeping the existing arrangements for laundry access. The distinction required several revisions to the notice. A rule intended to protect a new shared project could not quietly remove an older shared use. Oda rewrote the first sentence so that drying clothes appeared before visiting the garden, a small editorial choice that mattered to several neighbours.

The spending list was displayed beside the rota rather than kept in a separate committee folder. It included containers, labels, spare handles, and the cost of replacing a tool borrowed from the caretaker. Residents could contribute without announcing an amount at a meeting. Nobody's name appeared beside the money received. Aven wanted people to understand what the garden cost without turning the list into a ranking of generosity. The group also kept a small reserve instead of spending every contribution on the most visible parts of the project.

A request for more flowers was left on the same board. Rather than dismissing it because the first planting was already complete, the residents set aside one future discussion for changes. Suggestions stayed separate from immediate care tasks, so an attractive new idea could not quietly replace an obligation somebody had already accepted. The distinction helped a neighbour who disliked meetings participate through a short written note. Her proposed colour never reached the planters, but her request for a larger-print watering sheet was adopted the following week.

The bench took longest to agree. Aven wanted a seat facing the plants. Neri Kall, whose flat overlooked the opposite wall, wanted the view across the roofs. Someone suggested two benches, which would have used most of the remaining clear area. The eventual solution was an ordinary movable chair and a note asking people to return it to a marked place. This was less impressive than the bench in the original drawing. It was also easier to test. Residents could discover where they actually wanted to sit before fixing that preference into a heavier object.

By the time the first herbs arrived, the project had acquired a reputation for slowness. A neighbour who had missed the meetings asked why four boxes needed so much discussion. Aven admits that she sometimes wondered the same thing. Yet several decisions made during those weeks prevented immediate problems. The clear path was wide enough for a laundry basket. The drain was easy to inspect. The cans had a place to dry. Nobody needed to invent a new rule while standing in the doorway with wet sheets or a container that was heavier than expected.

The planting afternoon was deliberately small. Residents worked in short turns, leaving enough room for the roof's ordinary traffic. A child named Lio made labels from offcuts, giving one plant a name that belonged to a different herb. The label was corrected, but the mistaken name was copied into the record book because it made several neighbours laugh. Ressa brought a brush and swept soil from the path before it could be carried down the stairs. The most repeated instruction was not about plants. It was a request to keep tools out of the route to the laundry lines.

During the first week, visitors treated the containers with an almost ceremonial care. They touched leaves lightly, spoke about future harvests, and photographed the roof from angles that hid the water cans. By the third week, the garden had entered a more ordinary phase. One plant leaned towards the wall. A label faded. A promised evening check was missed. These were the moments Oda had wanted the plan to survive. The response was not to search for a guilty person, but to look at whether the task was clear and whether the rota matched what people could actually do.

The missed check revealed a simple ambiguity. The sheet listed a flat number, but two people in that flat each believed the other had agreed to help. The rota was changed to record a name and a short confirmation. Another resident asked for a way to swap a task without sending a message to everyone. A small box was added to the noticeboard for proposed exchanges. None of these changes made the garden more beautiful in the usual sense. They made its care less dependent on a chain of private guesses.

Harvesting brought the first argument that could not be solved by moving furniture or clarifying a sentence. Some residents thought whoever tended the herbs should take more. Others felt that a shared roof should produce a shared harvest, including for neighbours unable to do physical work. The group settled on a modest arrangement: small amounts for household use, recorded in the book, with larger cutting sessions agreed in advance. The record was not meant to turn leaves into a precise account of effort. It was meant to make taking visible, so generosity did not have to operate entirely in silence.

Neri, who seldom watered the boxes, became the person most likely to notice a problem. He visited the roof briefly after breakfast and remembered how each container had looked the day before. When a fastening on a label frame loosened, he mentioned it before the frame fell. When a visitor left the door resting on a bag, he moved the bag and found the key holder. His contribution did not fit neatly into the original list of jobs. It reminded the group that useful attention can be small, irregular, and difficult to measure without becoming less real.

Not everyone uses the garden. One resident prefers the roof exactly as it was and visits only to collect washing. Another likes the plants but avoids group events. Aven says the project became easier when she stopped treating their distance as a problem to solve. The roof did not need unanimous affection to function. It needed an arrangement that left room for people to pass through, decline an invitation, or care about something else. The garden's claim on the shared space remained limited, even after the first successful cuttings made its supporters feel more confident.

On a windy afternoon, the residents cancelled an informal tea gathering and used the time to review the loose objects kept upstairs. The chair came inside. Labels were checked. The event notice stayed on the board with a line through its time and a plain explanation. Aven resisted the temptation to describe the cancellation as a setback. The group had agreed that the roof's conditions would determine whether a gathering went ahead. Following that agreement was part of keeping the project, not evidence that the project had failed to happen as imagined.

The garden now occupies less space than the original drawing proposed. There are fewer containers, no permanent bench, and a wider route beside the laundry lines. Aven keeps the drawing in the back of the record book. She likes looking at the confident, empty margins and comparing them with the notes that followed. The first plan was useful because it gave people something to discuss. Its value did not depend on being built exactly. The finished arrangement is less tidy on paper and more accommodating in the small, repeated negotiations of a real-looking fictional building.

When we leave Thread House, a sheet is moving above the herbs and a resident is waiting for it to settle before carrying a basket past. There is no crowd on the roof. The garden is not transforming every life beneath it. It has become one more shared thing that requires attention, alongside the door, the drain, the laundry racks, and the relationships among eighteen households. Its achievement is modest and unfinished. People who once argued about an unused roof now know more clearly how it is used, and have made enough room to try something together.`)
  },
  {
    id:'repair-room',title:'At the repair room, the first tool is a question',
    section:'Ideas',dek:'A volunteer workshop is changing the way broken objects arrive at its door.',
    byline:'Dara Quill',lang:'en',kind:'article',at:'2026-12-29T06:45:00+05:30',future:false,
    cover:'images/repair-room.svg',
    paragraphs:paras(`A blue card now accompanies every object left at the Alder Repair Room. It asks the owner what happened, what they have already tried, and what they hope the workshop can do. There is no box labelled simply broken. Volunteer organiser Fenn Alor says that word tends to end a story at exactly the point where the repairers need it to begin.

The room opens twice a week in a former stationery shop. Its shelves hold lamps, clocks, small household objects, and a carefully labelled collection of parts. Volunteers decide which jobs fit their skills and equipment. They decline work they cannot safely assess, and they make no promise that every object will return in working order. The new card gives them a clearer way to explain those limits before anyone leaves an item behind.

The change followed a misunderstanding about a wooden music box. Its owner wanted the damaged lid repaired but did not want the mechanism altered. A volunteer had assumed the opposite. No work had begun when they discovered the difference, but the conversation showed how easily a useful intention could miss its target. The card now includes a space for features the owner wishes to keep, even when those features look imperfect.

On our visit, one customer describes a lamp that works only after its shade has been moved. Another brings a box with a loose hinge and a painted name inside. The volunteers listen before deciding whether to accept either job. They also ask how the objects are used. A box carried every day needs a different conversation from one that stays on a shelf and is opened twice a year.

The blue cards remain with the objects while they are in the room. Completed work receives a short account of what was done and what remains uncertain. If the workshop cannot help, the note says so plainly. Alor believes that an honest return can still be useful: the owner learns something about the object instead of receiving it with a vague assurance and the same unanswered question.

The room's most crowded shelf is not the one holding repaired items. It contains objects awaiting a conversation with their owners. A volunteer has pinned a sentence above it: ask before improving. The phrase is becoming an informal rule for the whole workshop, including the noticeboard, the booking system, and the kettle that several people would like to replace.`)
  },
  {
    id:'paper-museum',title:'The museum of things that were meant to be thrown away',
    section:'Culture',dek:'Tickets, wrappers, and folded notices fill a new cabinet at the Purl Street archive.',
    byline:'Eren Silt',lang:'en',kind:'article',at:'2026-12-29T06:30:00+05:30',future:false,
    cover:'images/paper-museum.svg',
    paragraphs:paras(`The smallest object in the new cabinet at the Purl Street archive is a numbered ticket from a cloakroom that no longer exists. Its paper has softened at the fold, and a purple stamp has spread into the fibres. Archivist Luma Vey cannot say who held it or what coat it once matched. The uncertainty is printed on the label, beside the few details the archive can support within its fictional collection.

The cabinet is devoted to paper made for short use: wrappers, queue slips, delivery notes, and notices that were supposed to come down when an event ended. Most arrived tucked inside books or packed with more obviously valuable records. Vey began setting them aside after noticing that they often explained ordinary routines more clearly than the formal documents surrounding them.

One bakery wrapper gives directions to a temporary entrance during building work. A laundry ticket lists an extra charge for an unusually large tablecloth. A folded notice asks residents to leave a clear route for a piano being carried upstairs. These pieces do not describe major events. They show people coordinating deliveries, solving small problems, and expecting that their neighbours would understand a particular set of local references.

The exhibition avoids arranging the paper as a smooth story of progress. Dates are missing from several items. Two tickets may belong to the same year or may be decades apart. Rather than filling the gaps with a confident narrative, the cabinet groups objects by the jobs they once performed: admitting, directing, counting, reminding. The labels distinguish a visible detail from an archivist's tentative interpretation.

A low drawer holds copies that visitors can handle. The originals stay behind glass, but the copies reveal folds that flatten into abstraction when viewed from above. Children have been particularly interested in a notice designed to stand on a shop counter. Its message becomes upright only when the paper is bent along two old creases. Form, in this case, is part of the instruction.

The archive is inviting residents to describe similar objects they have kept, without asking them to donate anything immediately. Vey wants the first conversation to be about the item's history and the owner's wishes. A scrap of paper may be replaceable to an institution and irreplaceable to the person who saved it. The cabinet's quiet argument is that temporary objects can carry lasting meaning without ceasing to be small, fragile, and incomplete.`)
  },
  {
    id:'lantern-walk',title:'A lantern walk that leaves the loudest corner quiet',
    section:'Town',dek:'The organisers of a winter evening route are planning where the procession should pause—and where it should pass without stopping.',
    byline:'Mira Venn',lang:'en',kind:'article',at:'2026-12-30T07:30:00+05:30',future:true,
    cover:'images/lantern-walk.svg',
    paragraphs:paras(`The route for Bellmere's lantern walk begins at a workshop door and ends at a broad set of steps beside the square. Between them lies a short street that organisers have decided to cross without music, announcements, or a planned stop. The street is home to people who asked for a quieter evening. Their request is now part of the route, rather than a footnote to it.

Organiser Sora Bell says the walk took shape through conversations about limits. Some residents wanted to make lanterns but did not want to join a crowd. Others hoped to watch from home. A few wanted no involvement at all. The event team has made room for each response: a workshop table, a short walking route, a map of viewing points, and a clear statement that private doorways are not gathering places.

All lanterns in this fictional event use small battery lights. The craft table concentrates on paper shapes, handles, and making the lights easy to remove afterwards. Participants are being asked to bring their lanterns home rather than leave them along the route. A returning table at the square will collect borrowed lights and reusable clips, with a separate box for damaged paper that cannot be used again.

The walk will move in small groups rather than one continuous line. Each group has a named steward and an agreed stopping point if the path becomes crowded. The organisers tested the route with an empty handcart to check how the corners felt when something wider than a person passed through. That exercise led them to move one planned pause away from a narrow shop entrance.

The most elaborate lantern so far belongs to a resident who does not intend to walk. It is shaped like the local clock tower, complete with a crooked paper roof, and will sit in a window above the repair room. Bell says this contribution helped the group loosen its idea of participation. An event can include a person without requiring that person to follow the whole route.

The final map includes the quiet street in the same line weight as every other part of the journey. Nothing marks it as an inconvenience. For the organisers, it is one of the decisions that makes the walk belong to its neighbourhood: the procession can be visible and welcoming while still recognising that an evening at home is also a use of the town.`)
  },
  {
    id:'quiet-post',title:'A post office finds a second life between the deliveries',
    section:'Culture',dek:'An empty sorting counter becomes a place to write, sit, and send one deliberate message.',
    byline:'Dara Quill',lang:'en',kind:'article',at:'2027-01-02T07:45:00+05:30',future:true,
    cover:'images/quiet-post.svg',
    paragraphs:paras(`The old sorting counter at Fern Post is too long for the handful of parcels now handled there each morning. Its unused end had become a place for spare cardboard, lost pens, and a calendar nobody turned. This week, the clutter was moved into labelled drawers and three chairs were placed along the counter. A sign invites visitors to sit and write before deciding whether to send anything.

Postkeeper Evi Norn calls the experiment a writing hour, although the chairs remain available whenever the counter is quiet. Paper and envelopes sit in shallow trays. Borrowed pens are tied with long pieces of cord, an arrangement chosen after a visitor pointed out that short cords made it difficult to turn a page. There is no requirement to buy postage or show anyone what has been written.

The idea emerged from conversations with customers who arrived carrying an unfinished address or a message written on the wrong side of an envelope. Norn often lent them a corner of the counter, then noticed how hurried that temporary space could feel. A parcel queue behind a writer is an effective way to make every sentence seem too long. The new seats face the window, away from the service line.

During the first morning, one person wrote a note to a neighbour who lived across the courtyard. Another drafted a letter and took it home to revise. A visitor used the paper to copy an address from a faded card. Norn says all three uses fit the invitation. The counter is meant to support the act of writing, not to judge whether the finished message travels far enough to count as post.

Privacy has shaped the routine. The trays are checked at closing, and abandoned drafts are placed unread in a covered collection box. Visitors can tear up their own pages before leaving. The staff are asking people to take personal notes with them and to avoid leaving addresses visible on the shared surface. These are ordinary courtesies, written down so that newcomers need not guess the expectations.

The writing hour will be reviewed after a month. If the chairs obstruct deliveries, they may move; if the pens prove awkward, their cords may be replaced. For now, the quiet end of the counter has become useful without a major renovation. It offers a small interval between thinking of someone and sending them a message, with enough space to decide what that message ought to say.`)
  }
];
