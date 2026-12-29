// The dish library. A "canon" is one dish whatever a shop calls it. Prices are rupees before a kitchen's own level.
// provides = how much of a canon one unit is: servings for gravies and rice, pieces for breads.

var CANON = {};
function canon(key, names, price, art, color, extra) {
  var c = { key: key, names: names, price: price, art: art, color: color, veg: true, spicy: false, unit: 'servings', desc: '' };
  for (var k in extra) c[k] = extra[k];
  CANON[key] = c;
}
canon('pbm', ['Paneer Butter Masala', 'Paneer Makhani', 'PBM', 'Butter Paneer', 'Paneer Makhanwala'], 219, 'curry', '#d9622b', { desc: 'Soft paneer in a tomato, butter and cashew gravy.', sized: true });
canon('kadai', ['Kadai Paneer', 'Paneer Karahi', 'Kadhai Paneer'], 225, 'curry', '#b8431f', { desc: 'Paneer tossed with peppers and crushed coriander.', spicy: true, sized: true });
canon('palak', ['Palak Paneer', 'Saag Paneer'], 209, 'curry', '#4f7a2a', { desc: 'Paneer in a smooth spinach gravy.', sized: true });
canon('dal', ['Dal Makhani', 'Maa ki Dal', 'Black Dal'], 179, 'curry', '#6b3218', { desc: 'Black lentils cooked overnight.', sized: true });
canon('daltadka', ['Dal Tadka', 'Yellow Dal Fry'], 149, 'curry', '#d9a521', { desc: 'Yellow lentils with a cumin and garlic temper.' });
canon('chole', ['Chole Masala', 'Pindi Chana'], 159, 'curry', '#7a3b1c', { desc: 'Chickpeas, dark and tangy.', spicy: true });
canon('chicken', ['Butter Chicken', 'Murgh Makhani'], 279, 'curry', '#c94f22', { desc: 'Tandoor chicken in butter gravy.', veg: false, sized: true });
canon('naan', ['Butter Naan', 'Makhan Naan', 'Naan (Butter)'], 55, 'bread', '#e7b95e', { desc: 'Leavened bread from the tandoor, brushed with butter.', unit: 'pieces', bogo: true });
canon('garlicnaan', ['Garlic Naan', 'Lehsuni Naan'], 69, 'bread', '#dcae55', { desc: 'Naan with garlic and coriander.', unit: 'pieces' });
canon('roti', ['Tandoori Roti', 'Whole Wheat Roti'], 25, 'bread', '#b98743', { desc: 'Plain whole wheat bread.', unit: 'pieces' });
canon('paratha', ['Lachha Paratha', 'Layered Paratha'], 59, 'bread', '#c98f3e', { desc: 'Flaky, layered, a little crisp.', unit: 'pieces' });
canon('jeera', ['Jeera Rice', 'Cumin Rice'], 129, 'rice', '#f1e3bd', { desc: 'Basmati with cumin.' });
canon('plain', ['Steamed Rice', 'Plain Rice'], 99, 'rice', '#f6f1e0', { desc: 'Plain basmati.' });
canon('vegbir', ['Veg Dum Biryani', 'Subz Biryani'], 189, 'rice', '#e3a02f', { desc: 'Vegetables and rice sealed and slow cooked. Comes with raita.', sized: true, spicy: true });
canon('chkbir', ['Chicken Dum Biryani', 'Murgh Biryani'], 249, 'rice', '#d98a22', { desc: 'Long grain rice layered with chicken.', veg: false, sized: true, spicy: true });
canon('raita', ['Boondi Raita', 'Mix Raita'], 59, 'curry', '#eee9d5', { desc: 'Cool curd with a pinch of spice.' });
canon('tikka', ['Paneer Tikka', 'Tandoori Paneer'], 229, 'skewer', '#e0742a', { desc: 'Char-grilled paneer and peppers.', spicy: true });
canon('gulab', ['Gulab Jamun (2 pcs)', 'Kala Jamun (2 pcs)'], 79, 'sweet', '#7c3416', { desc: 'Two warm dumplings in syrup.' });
canon('jalebi', ['Jalebi (150 g)', 'Desi Ghee Jalebi'], 89, 'sweet', '#e8891c', { desc: 'Crisp spirals in saffron syrup.' });
canon('kheer', ['Rice Kheer', 'Phirni'], 89, 'curry', '#f3e6c4', { desc: 'Milk pudding with nuts.' });
canon('lassi', ['Sweet Lassi', 'Punjabi Lassi'], 79, 'drink', '#f4ead0', { desc: 'Thick churned curd drink.' });
canon('chaas', ['Masala Chaas', 'Spiced Buttermilk'], 45, 'drink', '#e4ecd4', { desc: 'Thin, salty, with roasted cumin.' });
canon('lime', ['Fresh Lime Soda', 'Nimbu Soda'], 59, 'drink', '#d6e65a', { desc: 'Sweet, salted or both.' });
canon('papad', ['Masala Papad', 'Roasted Papad'], 29, 'bread', '#e6c98a', { desc: 'Crisp, with onion and chilli.', unit: 'pieces' });
canon('dosa', ['Masala Dosa', 'Potato Masala Dosa'], 119, 'dosa', '#d69a3a', { desc: 'Crisp rice crepe with potato filling.' });
canon('idli', ['Idli (3 pcs)', 'Steamed Idli Plate'], 69, 'dumpling', '#f5f2e8', { desc: 'With sambar and two chutneys.' });
canon('vada', ['Medu Vada (2 pcs)', 'Urad Vada'], 75, 'sweet', '#b9772c', { desc: 'Crisp lentil rings.', bogo: true });
canon('filter', ['Filter Coffee', 'Kaapi'], 49, 'drink', '#8a5a33', { desc: 'Strong, milky, in a steel tumbler style.' });
canon('noodles', ['Veg Hakka Noodles', 'Street Noodles'], 149, 'noodles', '#e2b04a', { desc: 'Wok-tossed with vegetables.', sized: true });
canon('manchurian', ['Veg Manchurian', 'Manchurian Gravy'], 159, 'curry', '#6e2f17', { desc: 'Vegetable balls in a soy and garlic sauce.', spicy: true });
canon('momo', ['Veg Momos (6 pcs)', 'Steamed Momos'], 99, 'dumpling', '#efe7d6', { desc: 'With a red chilli dip.', bogo: true });
canon('chilli', ['Chilli Paneer', 'Paneer Chilli Dry'], 199, 'skewer', '#c2371d', { desc: 'Crisp paneer, onion, green chilli.', spicy: true });
canon('pizza', ['Paneer Tikka Pizza', 'Tandoori Flatbread Pizza'], 249, 'pizza', '#e6a43c', { desc: 'Thin base, tikka, onion.', sized: true });
canon('sandwich', ['Grilled Veg Sandwich', 'Bombay Grill Toast'], 129, 'sandwich', '#d9a94f', { desc: 'Three layers, pressed and toasted.', bogo: true });
canon('fries', ['Peri Peri Fries', 'Masala Fries'], 109, 'noodles', '#efc33c', { desc: 'Hot and dusted.', spicy: true });
canon('coldcoffee', ['Cold Coffee', 'Iced Coffee Shake'], 119, 'drink', '#b98a63', { desc: 'Blended with ice.' });
canon('thali', ['Homestyle Thali', 'Full Meal Thali'], 199, 'thali', '#c99532', { desc: 'Two vegetables, dal, rice, three rotis, sweet.' });

var SECTION_OF = {
  pbm: 'Gravies', kadai: 'Gravies', palak: 'Gravies', dal: 'Gravies', daltadka: 'Gravies', chole: 'Gravies', chicken: 'Gravies',
  naan: 'Breads', garlicnaan: 'Breads', roti: 'Breads', paratha: 'Breads', jeera: 'Rice and biryani', plain: 'Rice and biryani',
  vegbir: 'Rice and biryani', chkbir: 'Rice and biryani', raita: 'Sides', papad: 'Sides', tikka: 'Starters', chilli: 'Starters',
  momo: 'Starters', fries: 'Starters', gulab: 'Sweets', jalebi: 'Sweets', kheer: 'Sweets', lassi: 'Drinks', chaas: 'Drinks',
  lime: 'Drinks', filter: 'Drinks', coldcoffee: 'Drinks', dosa: 'Tiffin', idli: 'Tiffin', vada: 'Tiffin', noodles: 'Wok',
  manchurian: 'Wok', pizza: 'From the oven', sandwich: 'Toasts', thali: 'Meals'
};
var SECTION_ORDER = ['Combos', 'Meals', 'Starters', 'Tiffin', 'Gravies', 'Breads', 'Rice and biryani', 'Wok', 'From the oven', 'Toasts', 'Sides', 'Sweets', 'Drinks'];

// What a kitchen of each style cooks: the first list always, the second by chance.
var STYLE_MENU = {
  north: [['pbm', 'naan', 'dal', 'roti', 'jeera'], ['kadai', 'palak', 'daltadka', 'chole', 'chicken', 'garlicnaan', 'paratha', 'plain', 'vegbir', 'raita', 'papad', 'tikka', 'gulab', 'kheer', 'lassi', 'chaas', 'lime', 'thali']],
  biryani: [['vegbir', 'chkbir', 'raita', 'gulab'], ['tikka', 'chilli', 'kheer', 'lime', 'chaas', 'jeera', 'pbm', 'naan']],
  south: [['dosa', 'idli', 'vada', 'filter'], ['jeera', 'plain', 'papad', 'lime', 'chaas', 'kheer', 'thali']],
  chinese: [['noodles', 'manchurian', 'momo', 'chilli'], ['fries', 'lime', 'coldcoffee', 'plain']],
  thali: [['thali', 'roti', 'dal', 'gulab'], ['pbm', 'naan', 'chole', 'jeera', 'papad', 'chaas', 'lassi', 'kheer']],
  cafe: [['sandwich', 'fries', 'coldcoffee', 'pizza'], ['lime', 'momo', 'noodles', 'filter', 'lassi']],
  sweets: [['gulab', 'jalebi', 'kheer', 'lassi'], ['sandwich', 'filter', 'chaas', 'papad', 'vada']]
};
var COMBOS = [
  { needs: ['pbm', 'naan'], names: ['Paneer Naan Combo', 'PBM Meal Box', 'Makhani Duo'], provides: { pbm: 1, naan: 2 } },
  { needs: ['dal', 'jeera'], names: ['Dal Chawal Bowl', 'Dal Rice Combo'], provides: { dal: 1, jeera: 1 } },
  { needs: ['pbm', 'naan', 'gulab'], names: ['Feast for Two', 'Paneer Party Pack'], provides: { pbm: 2, naan: 4, gulab: 1 } },
  { needs: ['noodles', 'manchurian'], names: ['Wok Combo', 'Noodle Manchurian Box'], provides: { noodles: 1, manchurian: 1 } },
  { needs: ['sandwich', 'coldcoffee'], names: ['Toast and Sip', 'Cafe Pair'], provides: { sandwich: 1, coldcoffee: 1 } },
  { needs: ['dosa', 'filter'], names: ['Tiffin Set', 'Dosa Coffee Combo'], provides: { dosa: 1, filter: 1 } }
];
