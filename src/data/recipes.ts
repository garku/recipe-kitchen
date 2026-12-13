import type { DietaryTag, DishArchetype, RawRecipe, Recipe, RegionName } from '../types';
import { estimateRecipeNutrition } from '../utils/culinaryIntel';
import { RECIPES_PART_1 } from './recipesPart1';
import { RECIPES_PART_2 } from './recipesPart2';
import { RECIPES_PART_3 } from './recipesPart3';
import { RECIPES_PART_4 } from './recipesPart4';
import { RECIPES_PART_5 } from './recipesPart5';
import { RECIPES_PART_6 } from './recipesPart6';
import { RECIPES_PART_7 } from './recipesPart7';
import { RECIPES_PART_8 } from './recipesPart8';
import { RECIPES_PART_9 } from './recipesPart9';
import { RECIPES_PART_10 } from './recipesPart10';

export const REGIONS: RegionName[] = [
  'Europe',
  'Middle East & Central Asia',
  'Latin America & Caribbean',
  'Africa',
  'East Asia',
  'Southeast Asia',
  'South Asia',
  'North America',
  'Oceania',
];

const REGION_BY_TITLE: Record<string, RegionName> = {};
const REGION_MAP: Record<RegionName, string[]> = {
  Africa: [
    'Shakshuka','Falafel','Koshari','Chicken Tagine with Preserved Lemon',
    'Moroccan Couscous with Seven Vegetables','Doro Wat','Jollof Rice','Egusi Soup',
    'Groundnut Stew (Maafe)','Bobotie','Kenyan Pilau','Red Red','Kelewele',
    'Chicken Yassa','Rolex (Egg Chapati Roll)','Pilau and Kachumbari',
    'Peri-Peri Chicken','Chorba Frik','Libyan Lamb and Potato Stew',
    'Moroccan Lentil and Chicken Soup',
  ],
  'East Asia': [
    'Vegetable Stir-Fry','Teriyaki Salmon','Egg Fried Rice','Bibimbap','Kimchi Jjigae',
    'Bulgogi','Japchae','Ramen (Shoyu)','Chicken Katsu Curry','Sushi Rolls (Maki)',
    'Okonomiyaki','Kung Pao Chicken','Mapo Tofu','Pork Dumplings (Jiaozi)',
    'Sweet and Sour Pork','Buuz','Beef Noodle Soup','Tteokbokki',
    'Sichuan Garlic Shrimp','Korean Samgyeopsal','Miso Glazed Black Cod',
    'Korean Gochujang Tofu and Edamame Bowl','Japanese Yakitori',
    'Peppercorn Beef and Broccoli Stir-Fry','Japanese Soufflé Pancakes',
    'Matcha Basque Cheesecake',
  ],
  Europe: [
    'Spaghetti Carbonara','Spaghetti Bolognese','Margherita Pizza','Greek Salad',
    'Mushroom Risotto','Ratatouille','Spanish Tortilla','Moussaka','Souvlaki',
    'Lasagna','Quiche Lorraine','Coq au Vin','French Onion Soup','Paella Valenciana',
    'Gazpacho','Bacalhau à Brás','Pastéis de Nata','Wiener Schnitzel',
    'Bratwurst with Sauerkraut','Goulash','Pierogi','Borscht','Beef Stroganoff',
    'Swedish Meatballs','Fish and Chips',"Shepherd's Pie",'Irish Stew',
    'Cheese Fondue','Belgian Waffles','Stamppot','Smørrebrød',
    'Lohikeitto (Salmon Soup)','Fårikål','Svíčková','Sarmale','Ćevapi',
    'Shopska Salad','Pašticada',
    'Garlic Butter Salmon','Creamy Tuscan Chicken','Greek Lemon Garlic Chicken',
    'Keto Zucchini Lasagna','Caprese Stuffed Chicken','Steak Diane',
    'Spinach and Feta Frittata','Pesto Baked Cod','Lemon Herb Roast Chicken',
    'Mediterranean Baked Sea Bass','Creamy Mushroom Chicken','Keto Eggplant Parmigiana',
    'Grilled Chicken Souvlaki Bowl','Tuna Niçoise Salad','Shrimp Scampi with Zucchini Noodles',
    'Icelandic Plokkfiskur','Spanish Gambas al Ajillo','Tiramisu','Crème Brûlée',
    'Churros with Chocolate Sauce','Full English Breakfast','Brioche French Toast',
    'Panna Cotta with Berry Compote',
  ],
  'Latin America & Caribbean': [
    'Feijoada','Pão de Queijo','Argentine Chimichurri Steak','Beef Empanadas',
    'Ceviche','Lomo Saltado','Arepas','Bandeja Paisa','Ropa Vieja','Jerk Chicken',
    'Rice and Peas','Pastel de Choclo','Pupusas','Pepián','Gallo Pinto','Mofongo',
    'Doubles','Griot','Salteñas','Locro de Papa','Chivito','Sopa Paraguaya',
    'Brazilian Picanha','Jamaican Brown Stew Chicken',
  ],
  'Middle East & Central Asia': [
    'Ghormeh Sabzi','Fesenjan','Joojeh Kabab','Tahdig (Crispy Persian Rice)',
    'Hummus','Tabbouleh','Mansaf','Kabsa','Shawarma Chicken Wraps','Iskender Kebab',
    'Menemen','Masgouf-Style Grilled Fish','Khachapuri','Plov','Sabich','Musakhan',
    'Saltah','Machboos','Dolma (Stuffed Grape Leaves)','Beshbarmak','Shah Pilaf',
    'Zereshk Polo ba Morgh','Kuku Sabzi','Mujaddara',
    'Adana Kebab','Lebanese Shish Tawook',"Za'atar Chicken and Chickpea Bowl",'Baklava',
  ],
  'North America': [
    'Beef Tacos','Classic Guacamole','Chocolate Chip Cookies','Fluffy Pancakes',
    'Creamy Tomato Soup','Classic Cheeseburger','Mac and Cheese','BBQ Pulled Pork',
    'Southern Fried Chicken','Poutine','Butter Tarts','Chicken Enchiladas',
    'Chiles Rellenos','Poke Bowl','Pozole Rojo',
    'Avocado Baked Eggs','Cobb Salad','Keto Cauliflower Cheese Bake',
    'Garlic Butter Steak Bites','Mexican Carne Asada','Buffalo Chicken Lettuce Cups',
    'High-Protein Turkey Chili','High-Protein Cottage Cheese Pancakes','Chicken Fajita Skillet',
    'Herb-Crusted Pacific Salmon','High-Protein Egg White and Spinach Omelet',
    'Huevos Rancheros','Tres Leches Cake',
  ],
  Oceania: [
    'Meat Pie', 'Pavlova', 'Kokoda', 'Roast Lamb with Kumara',
    'Australian Lamingtons', 'Samoan Palusami', 'New Zealand Hokey Pokey Ice Cream',
  ],
  'South Asia': [
    'Chicken Tikka Masala','Chana Masala','Momos','Butter Chicken','Palak Paneer',
    'Chicken Biryani','Dal Tadka','Masala Dosa','Chicken Karahi','Nihari',
    'Sri Lankan Chicken Curry','Kabuli Pulao','Beef Bhuna Khichuri','Ema Datshi',
    'Mas Huni',
    'Tandoori Chicken','Indian Paneer Tikka','Indian Chicken Chettinad','Gulab Jamun',
  ],
  'Southeast Asia': [
    'Pad Thai','Green Curry','Tom Yum Goong','Massaman Curry','Pho Bo','Banh Mi',
    'Fresh Spring Rolls (Goi Cuon)','Nasi Goreng','Beef Rendang','Nasi Lemak',
    'Chicken Adobo','Pancit Canton','Hainanese Chicken Rice','Fish Amok',
    'Larb Gai','Mohinga',
    'Thai Grilled Beef Salad','Mango Sticky Rice',
  ],
};

for (const [region, titles] of Object.entries(REGION_MAP) as [RegionName, string[]][]) {
  for (const title of titles) {
    REGION_BY_TITLE[title] = region;
  }
}

const REGION_BY_COUNTRY: Record<string, RegionName> = {
  // Europe
  Albania: 'Europe', Andorra: 'Europe', Austria: 'Europe', Belarus: 'Europe', Belgium: 'Europe',
  'Bosnia and Herzegovina': 'Europe', Bulgaria: 'Europe', Croatia: 'Europe', Cyprus: 'Europe',
  'Czech Republic': 'Europe', Denmark: 'Europe', Estonia: 'Europe', Finland: 'Europe', France: 'Europe',
  Germany: 'Europe', Greece: 'Europe', Hungary: 'Europe', Iceland: 'Europe', Ireland: 'Europe',
  Italy: 'Europe', Kosovo: 'Europe', Latvia: 'Europe', Liechtenstein: 'Europe', Lithuania: 'Europe',
  Luxembourg: 'Europe', Malta: 'Europe', Moldova: 'Europe', Monaco: 'Europe', Montenegro: 'Europe',
  Netherlands: 'Europe', 'North Macedonia': 'Europe', Norway: 'Europe', Poland: 'Europe', Portugal: 'Europe',
  Romania: 'Europe', Russia: 'Europe', 'San Marino': 'Europe', Serbia: 'Europe', Slovakia: 'Europe',
  Slovenia: 'Europe', Spain: 'Europe', Sweden: 'Europe', Switzerland: 'Europe', Ukraine: 'Europe',
  'United Kingdom': 'Europe',
  // Middle East & Central Asia
  Armenia: 'Middle East & Central Asia', Azerbaijan: 'Middle East & Central Asia', Bahrain: 'Middle East & Central Asia',
  Georgia: 'Middle East & Central Asia', Iran: 'Middle East & Central Asia', Iraq: 'Middle East & Central Asia',
  Israel: 'Middle East & Central Asia', Jordan: 'Middle East & Central Asia', Kazakhstan: 'Middle East & Central Asia',
  Kuwait: 'Middle East & Central Asia', Kyrgyzstan: 'Middle East & Central Asia', Lebanon: 'Middle East & Central Asia',
  Oman: 'Middle East & Central Asia', Palestine: 'Middle East & Central Asia', Qatar: 'Middle East & Central Asia',
  'Saudi Arabia': 'Middle East & Central Asia', Syria: 'Middle East & Central Asia', Tajikistan: 'Middle East & Central Asia',
  Turkey: 'Middle East & Central Asia', Turkmenistan: 'Middle East & Central Asia',
  'United Arab Emirates': 'Middle East & Central Asia', Uzbekistan: 'Middle East & Central Asia', Yemen: 'Middle East & Central Asia',
  // East Asia
  China: 'East Asia', Japan: 'East Asia', Korea: 'East Asia', Mongolia: 'East Asia', 'North Korea': 'East Asia', Taiwan: 'East Asia',
  // Southeast Asia
  Brunei: 'Southeast Asia', Cambodia: 'Southeast Asia', Indonesia: 'Southeast Asia', Laos: 'Southeast Asia',
  Malaysia: 'Southeast Asia', Myanmar: 'Southeast Asia', Philippines: 'Southeast Asia', Singapore: 'Southeast Asia',
  Thailand: 'Southeast Asia', 'Timor-Leste': 'Southeast Asia', Vietnam: 'Southeast Asia',
  // South Asia
  Afghanistan: 'South Asia', Bangladesh: 'South Asia', Bhutan: 'South Asia', India: 'South Asia',
  Maldives: 'South Asia', Nepal: 'South Asia', Pakistan: 'South Asia', 'Sri Lanka': 'South Asia',
  // North America
  Canada: 'North America', Mexico: 'North America', USA: 'North America',
  // Latin America & Caribbean
  'Antigua and Barbuda': 'Latin America & Caribbean', Argentina: 'Latin America & Caribbean', Bahamas: 'Latin America & Caribbean',
  Barbados: 'Latin America & Caribbean', Belize: 'Latin America & Caribbean', Bolivia: 'Latin America & Caribbean',
  Brazil: 'Latin America & Caribbean', Chile: 'Latin America & Caribbean', Colombia: 'Latin America & Caribbean',
  'Costa Rica': 'Latin America & Caribbean', Cuba: 'Latin America & Caribbean', Dominica: 'Latin America & Caribbean',
  'Dominican Republic': 'Latin America & Caribbean', Ecuador: 'Latin America & Caribbean', 'El Salvador': 'Latin America & Caribbean',
  Grenada: 'Latin America & Caribbean', Guatemala: 'Latin America & Caribbean', Guyana: 'Latin America & Caribbean',
  Haiti: 'Latin America & Caribbean', Honduras: 'Latin America & Caribbean', Jamaica: 'Latin America & Caribbean',
  Nicaragua: 'Latin America & Caribbean', Panama: 'Latin America & Caribbean', Paraguay: 'Latin America & Caribbean',
  Peru: 'Latin America & Caribbean', 'Puerto Rico': 'Latin America & Caribbean',
  'Saint Kitts and Nevis': 'Latin America & Caribbean', 'Saint Lucia': 'Latin America & Caribbean',
  'Saint Vincent and the Grenadines': 'Latin America & Caribbean', Suriname: 'Latin America & Caribbean',
  'Trinidad and Tobago': 'Latin America & Caribbean', Uruguay: 'Latin America & Caribbean', Venezuela: 'Latin America & Caribbean',
  // Oceania
  Australia: 'Oceania', Fiji: 'Oceania', Kiribati: 'Oceania', 'Marshall Islands': 'Oceania', Micronesia: 'Oceania',
  Nauru: 'Oceania', 'New Zealand': 'Oceania', Palau: 'Oceania', 'Papua New Guinea': 'Oceania', Samoa: 'Oceania',
  'Solomon Islands': 'Oceania', Tonga: 'Oceania', Tuvalu: 'Oceania', Vanuatu: 'Oceania',
  // Africa
  Algeria: 'Africa', Angola: 'Africa', Benin: 'Africa', Botswana: 'Africa', 'Burkina Faso': 'Africa', Burundi: 'Africa',
  'Cabo Verde': 'Africa', Cameroon: 'Africa', 'Central African Republic': 'Africa', Chad: 'Africa', Comoros: 'Africa',
  Congo: 'Africa', "Côte d'Ivoire": 'Africa', 'Democratic Republic of the Congo': 'Africa', Djibouti: 'Africa',
  Egypt: 'Africa', 'Equatorial Guinea': 'Africa', Eritrea: 'Africa', Eswatini: 'Africa', Ethiopia: 'Africa',
  Gabon: 'Africa', Gambia: 'Africa', Ghana: 'Africa', Guinea: 'Africa', 'Guinea-Bissau': 'Africa', Kenya: 'Africa',
  Lesotho: 'Africa', Liberia: 'Africa', Libya: 'Africa', Madagascar: 'Africa', Malawi: 'Africa', Mali: 'Africa',
  Mauritania: 'Africa', Mauritius: 'Africa', Morocco: 'Africa', Mozambique: 'Africa', Namibia: 'Africa', Niger: 'Africa',
  Nigeria: 'Africa', Rwanda: 'Africa', 'São Tomé and Príncipe': 'Africa', Senegal: 'Africa', Seychelles: 'Africa',
  'Sierra Leone': 'Africa', Somalia: 'Africa', 'South Africa': 'Africa', 'South Sudan': 'Africa', Sudan: 'Africa',
  Tanzania: 'Africa', Togo: 'Africa', Tunisia: 'Africa', Uganda: 'Africa', Zambia: 'Africa', Zimbabwe: 'Africa',
};

export const COUNTRY_FLAGS: Record<string, string> = {
  Afghanistan: '🇦🇫', Albania: '🇦🇱', Algeria: '🇩🇿', Andorra: '🇦🇩', Angola: '🇦🇴',
  'Antigua and Barbuda': '🇦🇬', Argentina: '🇦🇷', Armenia: '🇦🇲', Australia: '🇦🇺', Austria: '🇦🇹',
  Azerbaijan: '🇦🇿', Bahamas: '🇧🇸', Bahrain: '🇧🇭', Bangladesh: '🇧🇩', Barbados: '🇧🇧',
  Belarus: '🇧🇾', Belgium: '🇧🇪', Belize: '🇧🇿', Benin: '🇧🇯', Bhutan: '🇧🇹',
  Bolivia: '🇧🇴', 'Bosnia and Herzegovina': '🇧🇦', Botswana: '🇧🇼', Brazil: '🇧🇷', Brunei: '🇧🇳',
  Bulgaria: '🇧🇬', 'Burkina Faso': '🇧🇫', Burundi: '🇧🇮', 'Cabo Verde': '🇨🇻', Cambodia: '🇰🇭',
  Cameroon: '🇨🇲', Canada: '🇨🇦', 'Central African Republic': '🇨🇫', Chad: '🇹🇩', Chile: '🇨🇱',
  China: '🇨🇳', Colombia: '🇨🇴', Comoros: '🇰🇲', Congo: '🇨🇬', 'Costa Rica': '🇨🇷',
  "Côte d'Ivoire": '🇨🇮', Croatia: '🇭🇷', Cuba: '🇨🇺', Cyprus: '🇨🇾', 'Czech Republic': '🇨🇿',
  'Democratic Republic of the Congo': '🇨🇩', Denmark: '🇩🇰', Djibouti: '🇩🇯', Dominica: '🇩🇲',
  'Dominican Republic': '🇩🇴', Ecuador: '🇪🇨', Egypt: '🇪🇬', 'El Salvador': '🇸🇻',
  'Equatorial Guinea': '🇬🇶', Eritrea: '🇪🇷', Estonia: '🇪🇪', Eswatini: '🇸🇿', Ethiopia: '🇪🇹',
  Fiji: '🇫🇯', Finland: '🇫🇮', France: '🇫🇷', Gabon: '🇬🇦', Gambia: '🇬🇲',
  Georgia: '🇬🇪', Germany: '🇩🇪', Ghana: '🇬🇭', Greece: '🇬🇷', Grenada: '🇬🇩',
  Guatemala: '🇬🇹', Guinea: '🇬🇳', 'Guinea-Bissau': '🇬🇼', Guyana: '🇬🇾', Haiti: '🇭🇹',
  Honduras: '🇭🇳', Hungary: '🇭🇺', Iceland: '🇮🇸', India: '🇮🇳', Indonesia: '🇮🇩',
  Iran: '🇮🇷', Iraq: '🇮🇶', Ireland: '🇮🇪', Israel: '🇮🇱', Italy: '🇮🇹',
  Jamaica: '🇯🇲', Japan: '🇯🇵', Jordan: '🇯🇴', Kazakhstan: '🇰🇿', Kenya: '🇰🇪',
  Kiribati: '🇰🇮', Korea: '🇰🇷', Kosovo: '🇽🇰', Kuwait: '🇰🇼', Kyrgyzstan: '🇰🇬',
  Laos: '🇱🇦', Latvia: '🇱🇻', Lebanon: '🇱🇧', Lesotho: '🇱🇸', Liberia: '🇱🇷',
  Libya: '🇱🇾', Liechtenstein: '🇱🇮', Lithuania: '🇱🇹', Luxembourg: '🇱🇺', Madagascar: '🇲🇬',
  Malawi: '🇲🇼', Malaysia: '🇲🇾', Maldives: '🇲🇻', Mali: '🇲🇱', Malta: '🇲🇹',
  'Marshall Islands': '🇲🇭', Mauritania: '🇲🇷', Mauritius: '🇲🇺', Mexico: '🇲🇽', Micronesia: '🇫🇲',
  Moldova: '🇲🇩', Monaco: '🇲🇨', Mongolia: '🇲🇳', Montenegro: '🇲🇪', Morocco: '🇲🇦',
  Mozambique: '🇲🇿', Myanmar: '🇲🇲', Namibia: '🇳🇦', Nauru: '🇳🇷', Nepal: '🇳🇵',
  Netherlands: '🇳🇱', 'New Zealand': '🇳🇿', Nicaragua: '🇳🇮', Niger: '🇳🇪', Nigeria: '🇳🇬',
  'North Korea': '🇰🇵', 'North Macedonia': '🇲🇰', Norway: '🇳🇴', Oman: '🇴🇲', Pakistan: '🇵🇰',
  Palau: '🇵🇼', Palestine: '🇵🇸', Panama: '🇵🇦', 'Papua New Guinea': '🇵🇬', Paraguay: '🇵🇾',
  Peru: '🇵🇪', Philippines: '🇵🇭', Poland: '🇵🇱', Portugal: '🇵🇹', 'Puerto Rico': '🇵🇷',
  Qatar: '🇶🇦', Romania: '🇷🇴', Russia: '🇷🇺', Rwanda: '🇷🇼', 'Saint Kitts and Nevis': '🇰🇳',
  'Saint Lucia': '🇱🇨', 'Saint Vincent and the Grenadines': '🇻🇨', Samoa: '🇼🇸', 'San Marino': '🇸🇲',
  'São Tomé and Príncipe': '🇸🇹', 'Saudi Arabia': '🇸🇦', Senegal: '🇸🇳', Serbia: '🇷🇸',
  Seychelles: '🇸🇨', 'Sierra Leone': '🇸🇱', Singapore: '🇸🇬', Slovakia: '🇸🇰', Slovenia: '🇸🇮',
  'Solomon Islands': '🇸🇧', Somalia: '🇸🇴', 'South Africa': '🇿🇦', 'South Sudan': '🇸🇸', Spain: '🇪🇸',
  'Sri Lanka': '🇱🇰', Sudan: '🇸🇩', Suriname: '🇸🇷', Sweden: '🇸🇪', Switzerland: '🇨🇭',
  Syria: '🇸🇾', Taiwan: '🇹🇼', Tajikistan: '🇹🇯', Tanzania: '🇹🇿', Thailand: '🇹🇭',
  'Timor-Leste': '🇹🇱', Togo: '🇹🇬', Tonga: '🇹🇴', 'Trinidad and Tobago': '🇹🇹', Tunisia: '🇹🇳',
  Turkey: '🇹🇷', Turkmenistan: '🇹🇲', Tuvalu: '🇹🇻', Uganda: '🇺🇬', Ukraine: '🇺🇦',
  'United Arab Emirates': '🇦🇪', 'United Kingdom': '🇬🇧', Uruguay: '🇺🇾', USA: '🇺🇸',
  Uzbekistan: '🇺🇿', Vanuatu: '🇻🇺', Venezuela: '🇻🇪', Vietnam: '🇻🇳', Yemen: '🇾🇪',
  Zambia: '🇿🇲', Zimbabwe: '🇿🇼',
};

export const FEATURED_PHOTOS: Record<string, string> = {
  'Spaghetti Carbonara': 'images/feat-carbonara.jpg',
  'Chicken Tikka Masala': 'images/feat-tikka-masala.jpg',
  'Ramen (Shoyu)': 'images/feat-ramen.jpg',
  'Beef Tacos': 'images/feat-tacos.jpg',
  'Pad Thai': 'images/feat-pad-thai.jpg',
  'Shakshuka': 'images/feat-shakshuka.jpg',
  'Jollof Rice': 'images/feat-jollof.jpg',
  'Pavlova': 'images/feat-pavlova.jpg',
  'Ceviche': 'images/feat-ceviche.jpg',
};

export function inferArchetype(raw: RawRecipe): DishArchetype {
  const t = `${raw.title} ${raw.summary}`.toLowerCase();
  if (/(pavlova|cookie|tart|pastéis|waffle|pancake|tiramisu|brûlée|baklava|gulab jamun|mango sticky|churro|lamington|ice cream|french toast|tres leches|cheesecake|panna cotta|brownie|cinnamon roll|apple pie|banana bread|carrot cake|drizzle cake|cupcake|lava cake|shortcake|key lime pie|pecan pie|mousse|rice pudding|cobbler|pumpkin pie|cannoli|macaron|almond croissant)/.test(t)) return 'dessert';
  if (/(guacamole|hummus|fondue|mas huni|artichoke dip|baked brie)/.test(t)) return 'dip';
  if (/(pizza|khachapuri|quiche|dosa|okonomiyaki|sopa paraguaya|focaccia|calzone|stromboli|sourdough|garlic parmesan knots|pretzel|cornbread|biscuits|bagel|soda bread|brioche buns|pita bread|sausage rolls)/.test(t)) return 'pizza';
  if (/(taco|enchilada|shawarma|rolex|sabich|doubles|pupusa|arepa|chiles rellenos|burrito|quesadilla|fajita)/.test(t)) return 'taco';
  if (/(burger|banh mi|chivito|smørrebrød|pulled pork|benedict|avocado toast|monte cristo|reuben|cuban sandwich|cheesesteak|grilled cheese|blt|french dip|croissant|sliders|fish sandwich|panini)/.test(t)) return 'sandwich';
  if (/(dumpling|jiaozi|momo|pierogi|buuz|sushi|spring roll|empanada|salteña|dolma|sarmale|pão de queijo|gyoza|bao|wonton)/.test(t)) return 'dumpling';
  if (/(salad|tabbouleh|ceviche|kokoda|larb|poke)/.test(t)) return 'salad';
  if (/(spaghetti|pad thai|japchae|pancit|mac and cheese|beshbarmak|tteokbokki|cacio e pepe|alfredo|penne|gnocchi|ravioli|fettuccine|pappardelle|lo mein|chow mein|dan dan|udon|pad see ew|carbonara|amatriciana|puttanesca)/.test(t)) return 'pasta';
  if (/(ramen|pho|soup|tom yum|borscht|gazpacho|mohinga|chorba|locro|pozole|lohikeitto|jjigae|chowder|bisque|minestrone|ribollita|chili)/.test(t)) return 'soup';
  if (/(shakshuka|tortilla|menemen|kuku sabzi|bacalhau|hash brown|skillet|frittata|omelet)/.test(t)) return 'skillet';
  if (/(lasagna|moussaka|bobotie|shepherd|pastel de choclo|meat pie|casserole|gratin|parmigiana)/.test(t)) return 'baked';
  if (/(rice|biryani|risotto|paella|jollof|pilau|plov|pulao|kabsa|machboos|tahdig|nasi|bibimbap|koshari|gallo pinto|khichuri|mujaddara|mansaf|zereshk|shah pilaf|couscous)/.test(t)) return 'rice';
  if (/(kebab|kabab|souvlaki|bulgogi|steak|jerk|peri-peri|grill|schnitzel|bratwurst|fish and chips|fried chicken|teriyaki|ćevapi|musakhan|roast lamb|griot|kelewele|mofongo|falafel|poutine|bandeja|katsu|tandoori|tikka|yakitori|satay)/.test(t)) return 'grill';
  return 'curry';
}

const MEAT_RE = /\b(beef|pork|chicken|lamb|veal|mutton|goat|bacon|pancetta|guanciale|ham|sausage|chorizo|bratwurst|lardons|steak|mince|shank|shoulder|breast|thigh|drumstick|ribeye|sirloin|tenderloin|chicharrón|linguiça|rookworst|meatball)\b/i;
const SEAFOOD_RE = /\b(fish|salmon|tuna|cod|haddock|shrimp|prawn|anchov|carp|sea bass|catfish|tilapia|crayfish|fish sauce|oyster sauce)\b/i;
const DAIRY_EGG_RE = /\b(egg|milk|cream|butter|cheese|yogurt|feta|paneer|mozzarella|parmesan|pecorino|cheddar|gruyère|emmental|ghee|buttermilk|sour cream|mayonnaise|honey|gelatin|sirene|ricotta|queso|jameed|curds)\b/i;
const SPICY_RE = /\b(chili|chiles|jalapeño|scotch bonnet|bird's-eye|cayenne|gochujang|gochugaru|berbere|sichuan|habanero|ají|zhug|fiery|spicy|hot and sour|sambal|peri-peri)\b/i;
const NON_KETO_ING_RE = /\b(rice|spaghetti|pasta|noodles?|macaroni|lasagna|vermicelli|couscous|bulgur|bread|baguette|pita|tortillas?|buns?|flatbread|pastry|tart shell|wrappers?|chapati|lavash|pide|somun|flour|cornmeal|masa|tapioca|cornstarch|breadcrumbs|panko|potato|potatoes|sweet potato|sweet potatoes|kumara|plantains?|sugar|honey|maple|syrup|chocolate chips?|chickpeas?|lentils?|dal|black beans?|kidney beans?|red beans?|hominy|beans|oats|rice cakes?|dumplings?)\b/i;
const NON_KETO_TITLE_RE = /\b(rice|pasta|spaghetti|noodles?|pizza|bread|cookies?|pancakes?|waffles?|tarts?|pavlova|poutine|empanadas?|pierogi|dumplings?|momos?|buuz|sushi|tacos?|arepas?|pupusas?|banh mi|burger|sandwich|lasagna|biryani|risotto|paella|jollof|plov|pulao|pilau|kabsa|koshari|tahdig|nasi|bibimbap|dosa|tortilla|stamppot|rolex|sabich|doubles|enchiladas?|pozole|locro|mofongo|fondue|wraps?|salteñas|pie|pastéis)\b/i;

export function inferDietary(raw: RawRecipe): DietaryTag[] {
  const ingText = raw.ingredients.map((x) => x.item).join(' ');
  const allText = `${raw.title} ${raw.summary} ${ingText}`;
  const tags: DietaryTag[] = [];

  const hasMeat = MEAT_RE.test(ingText);
  const hasSeafood = SEAFOOD_RE.test(ingText);
  const hasDairyOrEgg = DAIRY_EGG_RE.test(ingText);
  const nutrition = estimateRecipeNutrition(raw);

  // Evidence-based Keto: excludes grains/starches/sugars/legumes AND <= 15g net carbs per serving
  // Allow zucchini noodles / cauliflower rice / almond flour keto-swaps when ingredients themselves are strictly keto
  const cleanedIngText = ingText
    .replace(/zucchini[^,]*noodles?/gi, 'zucchini')
    .replace(/cauliflower[^,]*rice/gi, 'cauliflower')
    .replace(/almond\s+flour/gi, 'almonds')
    .replace(/coconut\s+flour/gi, 'coconut')
    .replace(/sugar[\s-]*free/gi, '')
    .replace(/no (added )?sugar( added)?/gi, '');
  const isExplicitKetoSwap = /\b(keto|zucchini noodles?|cauliflower)\b/i.test(raw.title);
  if (
    !NON_KETO_ING_RE.test(cleanedIngText) &&
    (isExplicitKetoSwap || !NON_KETO_TITLE_RE.test(raw.title)) &&
    nutrition.netCarbsG <= 15
  ) {
    tags.push('Keto');
  }

  // Evidence-based High-Protein: >= 28g protein/serving AND >= 22% of calories from protein
  const proteinCalShare = (nutrition.proteinG * 4) / Math.max(1, nutrition.calories);
  if (nutrition.proteinG >= 28 && proteinCalShare >= 0.22) {
    tags.push('High-Protein');
  }

  if (/\bvegan\b/i.test(raw.summary) || (!hasMeat && !hasSeafood && !hasDairyOrEgg)) {
    tags.push('Vegan', 'Vegetarian');
  } else if (/\bvegetarian\b/i.test(raw.summary) || (!hasMeat && !hasSeafood)) {
    tags.push('Vegetarian');
  }

  if (hasSeafood) tags.push('Seafood');
  if (raw.timeMin <= 25) tags.push('Quick');
  if (SPICY_RE.test(allText)) tags.push('Spicy');
  if (/(one-pot|stew|curry|soup|tagine|risotto|paella|jollof|plov|pilau|chili|dal|shakshuka)/i.test(`${raw.title} ${raw.summary}`)) {
    tags.push('One-Pot');
  }
  return tags;
}

export function inferDifficulty(raw: RawRecipe): 'Easy' | 'Medium' | 'Weekend' {
  if (raw.timeMin >= 110 || raw.ingredients.length >= 13) return 'Weekend';
  if (raw.timeMin <= 30 && raw.ingredients.length <= 10) return 'Easy';
  return 'Medium';
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const ALL_RAW: RawRecipe[] = [
  ...RECIPES_PART_1,
  ...RECIPES_PART_2,
  ...RECIPES_PART_3,
  ...RECIPES_PART_4,
  ...RECIPES_PART_5,
  ...RECIPES_PART_6,
  ...RECIPES_PART_7,
  ...RECIPES_PART_8,
  ...RECIPES_PART_9,
  ...RECIPES_PART_10,
];

export const RECIPES: Recipe[] = ALL_RAW.map((raw) => {
  const id = slugify(raw.title);
  return {
    ...raw,
    id,
    region: REGION_BY_TITLE[raw.title] || REGION_BY_COUNTRY[raw.country] || 'Europe',
    flag: COUNTRY_FLAGS[raw.country] || '🌍',
    archetype: inferArchetype(raw),
    dietary: inferDietary(raw),
    difficulty: inferDifficulty(raw),
    photo: FEATURED_PHOTOS[raw.title] || `images/dishes/${id}.jpg`,
  };
});

export const ALL_COUNTRIES: string[] = Array.from(
  new Set(RECIPES.map((r) => r.country))
).sort((a, b) => a.localeCompare(b));

export const PANTRY_STAPLES = [
  'chicken', 'beef', 'pork', 'lamb', 'shrimp', 'salmon', 'tofu', 'eggs',
  'rice', 'spaghetti', 'noodles', 'potatoes', 'chickpeas', 'lentils', 'black beans',
  'tomatoes', 'onion', 'garlic', 'ginger', 'carrot', 'spinach', 'bell pepper', 'avocado', 'mushrooms', 'cabbage', 'cucumber', 'eggplant',
  'coconut milk', 'yogurt', 'heavy cream', 'butter', 'cheese', 'feta', 'parmesan',
  'soy sauce', 'lemon', 'lime', 'cilantro', 'parsley', 'basil', 'cumin', 'paprika', 'garam masala', 'turmeric',
];
