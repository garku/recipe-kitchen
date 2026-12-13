import type { Recipe } from '../types';
import { parseQuantity } from './culinary';

export interface IngredientSubstitution {
  match: string;
  swap: string;
  tip: string;
}

const SUBSTITUTIONS: { re: RegExp; swap: string; tip: string }[] = [
  { re: /guanciale|pancetta/i, swap: 'Thick-cut unsmoked bacon or smoked streaky bacon', tip: 'Render slowly on low heat so the fat stays clear and savory.' },
  { re: /pecorino/i, swap: 'Aged Parmigiano-Reggiano or Grana Padano', tip: 'Add a tiny pinch of extra black pepper and salt to match Pecorino’s sharp bite.' },
  { re: /mirin/i, swap: 'Dry sherry or rice vinegar + ½ tsp sugar per tbsp', tip: 'Balances subtle sweetness and umami glaze in Japanese sauces.' },
  { re: /dashi/i, swap: 'Light chicken stock or vegetable broth + ½ tsp soy sauce', tip: 'Steep a strip of dried kelp (kombu) for 10 min if you have it.' },
  { re: /tamarind paste/i, swap: 'Equal parts lime juice + brown sugar (plus a splash of Worcestershire)', tip: 'Captures tamarind’s signature tangy-sweet fruitiness.' },
  { re: /fish sauce/i, swap: 'Soy sauce + a squeeze of lime (or vegan mushroom soy sauce)', tip: 'Use slightly less if substituting dark soy to keep color bright.' },
  { re: /galangal/i, swap: 'Fresh ginger + a pinch of citrus zest', tip: 'Ginger is spicier and less piney, so use ¾ the amount.' },
  { re: /lemongrass/i, swap: '1 tsp grated lemon zest + a pinch of ginger per stalk', tip: 'Add zest toward the end of simmering to keep aroma bright.' },
  { re: /kaffir lime leaves/i, swap: '½ tsp lime zest + 1 bay leaf per 2 leaves', tip: 'Remove bay leaf before serving.' },
  { re: /thai basil/i, swap: 'Sweet Italian basil + a few fresh mint leaves', tip: 'Gives a fresh herbal lift with a hint of anise-like brightness.' },
  { re: /kecap manis/i, swap: 'Equal parts soy sauce + dark brown sugar or molasses, simmered 1 min', tip: 'Thickens into a glossy sweet soy glaze.' },
  { re: /shrimp paste/i, swap: '1 tsp fish sauce + ½ tsp miso paste (or minced anchovy)', tip: 'Provides deep fermented savoriness without overpowering.' },
  { re: /pandan/i, swap: '¼ tsp vanilla extract (or omit cleanly)', tip: 'Adds gentle floral warmth to coconut rice.' },
  { re: /gochujang/i, swap: '1 tbsp miso paste + 1 tsp chili flakes + ½ tsp honey + splash of vinegar', tip: 'Matches the fermented sweet-heat depth of Korean chili paste.' },
  { re: /gochugaru/i, swap: 'Sweet paprika + crushed red pepper flakes (2:1)', tip: 'Gives vibrant crimson color with moderate smoky warmth.' },
  { re: /doubanjiang/i, swap: 'Red miso paste + chili garlic sauce (or sriracha)', tip: 'Fry briefly in oil to bloom the savory bean aroma.' },
  { re: /sichuan peppercorns/i, swap: 'Coarsely cracked black pepper + a pinch of coriander seed', tip: 'Won’t have the citrusy tingle, but keeps aromatic peppery heat.' },
  { re: /shaoxing wine/i, swap: 'Dry sherry, mirin, or dry white wine', tip: 'Dry sherry is the closest flavor match for Chinese cooking wine.' },
  { re: /ghee/i, swap: 'Unsalted butter + a drop of neutral oil (to raise smoke point)', tip: 'Or simmer butter gently and skim milk solids for quick clarified butter.' },
  { re: /fenugreek|kasuri methi/i, swap: 'A pinch of celery leaves + tiny drop of maple syrup', tip: 'Use sparingly—fenugreek adds a signature bittersweet aroma.' },
  { re: /asafoetida|hing/i, swap: '¼ tsp garlic powder + ¼ tsp onion powder', tip: 'Bloom briefly in hot oil or ghee.' },
  { re: /paneer/i, swap: 'Extra-firm pressed tofu or halloumi cheese', tip: 'Soak halloumi in warm water 10 min first to reduce saltiness.' },
  { re: /saffron/i, swap: '¼ tsp turmeric (for color) + a pinch of sweet paprika', tip: 'Turmeric replicates saffron’s golden hue without the floral price tag.' },
  { re: /pomegranate molasses/i, swap: 'Balsamic glaze + squeeze of lemon juice (or reduced cranberry juice)', tip: 'Simmer 1 cup pomegranate juice with 2 tbsp sugar until syrupy if you have time.' },
  { re: /dried lime|limoo|loomi/i, swap: '2 tbsp fresh lime juice + 1 tsp lime zest per dried lime', tip: 'Add near the end of simmering for bright citrus tang.' },
  { re: /tahini/i, swap: 'Smooth unsweetened sunflower seed butter or cashew butter + drop of sesame oil', tip: 'Keeps the velvety creamy texture in dips and sauces.' },
  { re: /sumac/i, swap: 'Fresh lemon zest + a pinch of salt', tip: 'Delivers the bright ruby-citrus tang sumac brings to roasted chicken and onions.' },
  { re: /baharat|kabsa spice|bzaar/i, swap: 'Equal parts cumin, coriander, paprika, black pepper + pinch of cinnamon & cloves', tip: 'Toast the spice blend 30 seconds in oil before adding meat.' },
  { re: /ras el hanout/i, swap: '1 tsp cumin + ½ tsp ginger + ½ tsp cinnamon + ½ tsp coriander + pinch of nutmeg', tip: 'Warm Moroccan spice harmony from pantry staples.' },
  { re: /preserved lemon/i, swap: 'Fresh lemon zest + 1 tbsp lemon juice + ¼ tsp salt', tip: 'Simmer lemon peel strips 5 min in salted water to soften bitterness.' },
  { re: /berbere/i, swap: '2 tbsp paprika + 1 tsp cayenne + ½ tsp cumin + ½ tsp coriander + ¼ tsp ginger & cinnamon', tip: 'Deeply aromatic Ethiopian chili spice blend.' },
  { re: /niter kibbeh/i, swap: 'Unsalted butter melted with a pinch of ginger, garlic, and cardamom', tip: 'Infuses the dish with warm Ethiopian spiced-butter richness.' },
  { re: /egusi/i, swap: 'Finely ground raw pumpkin seeds (pepitas) or sunflower seeds', tip: 'Toast lightly and blend dry—thickens stews just like melon seeds.' },
  { re: /palm oil/i, swap: 'Neutral vegetable oil + 1 tsp sweet paprika or annatto oil', tip: 'Replicates the rich reddish-orange glow.' },
  { re: /scotch bonnet/i, swap: 'Habanero pepper (same heat) or jalapeño (milder)', tip: 'Leave whole while simmering to perfume the pot without extreme fire.' },
  { re: /jameed/i, swap: 'Thick full-fat Greek yogurt whisked with 1 tbsp lemon juice & ½ tsp salt', tip: 'Whisk in cornstarch before heating so the yogurt never splits.' },
  { re: /hawaij/i, swap: '1 tsp cumin + ½ tsp black pepper + ½ tsp turmeric + ¼ tsp cardamom', tip: 'Classic Yemeni golden broth spice mix.' },
  { re: /zhug/i, swap: 'Blended cilantro, green chili, garlic, cumin, and olive oil', tip: 'Bright, spicy green herb relish.' },
  { re: /ajvar/i, swap: 'Roasted red pepper spread or romesco sauce', tip: 'Adds sweet smoky pepper richness to grilled meats.' },
  { re: /sirene/i, swap: 'Brined sheep’s-milk feta cheese', tip: 'Crumbles and grates over fresh Balkan salads identically.' },
  { re: /gruyère|emmental/i, swap: 'Comté, Jarlsberg, or sharp aged white cheddar', tip: 'Choose a good melting Alpine or aged cow’s-milk cheese.' },
  { re: /kirsch/i, swap: '1 tbsp dry white wine or apple cider + squeeze of lemon', tip: 'Keeps cheese fondue silky and alcohol-optional.' },
  { re: /twaróg|farmer's cheese/i, swap: 'Well-drained whole-milk ricotta or dry cottage cheese', tip: 'Press ricotta in a clean towel for 10 min to remove excess moisture.' },
  { re: /lingonberry/i, swap: 'Whole-berry cranberry sauce or red currant jelly', tip: 'Provides the exact tart-sweet counterpoint to creamy meatballs.' },
  { re: /buttermilk/i, swap: '1 cup milk + 1 tbsp lemon juice or vinegar (rest 5 min)', tip: 'Tenderizes fried chicken and makes fluffy pancakes.' },
  { re: /cheese curds/i, swap: 'Torn fresh low-moisture mozzarella cubes', tip: 'Let come to room temperature so they melt slightly under hot gravy.' },
  { re: /oaxaca|quesillo/i, swap: 'Low-moisture shredded mozzarella or Monterey Jack', tip: 'Gives the same stretchy melt in enchiladas and pupusas.' },
  { re: /queso fresco/i, swap: 'Mild crumbled feta or pressed cotija cheese', tip: 'Sprinkle on warm soups and cornbread right before serving.' },
  { re: /poblano/i, swap: 'Anaheim peppers or green bell peppers', tip: 'Roast until blistered to build smoky depth.' },
  { re: /guajillo|ancho/i, swap: '2 tbsp mild chili powder + 1 tsp smoked paprika per 3 dried chilies', tip: 'Simmer in broth 5 min to rehydrate flavor.' },
  { re: /ají amarillo|ají panca/i, swap: 'Yellow habanero (seeded) + orange bell pepper, or mild chili paste', tip: 'Captures bright fruity Peruvian heat.' },
  { re: /masarepa/i, swap: 'Precooked yellow or white cornmeal (P.A.N. brand) — note: regular cornmeal won’t bind', tip: 'Must be pre-cooked corn flour for arepas.' },
  { re: /masa harina/i, swap: 'Fine nixtamalized corn tortilla flour', tip: 'Essential for pupusas and authentic corn tortillas.' },
  { re: /tapioca flour/i, swap: 'Arrowroot starch or potato starch', tip: 'Tapioca gives Pão de Queijo its signature chewy stretch.' },
  { re: /salsa lizano/i, swap: 'Worcestershire sauce + ½ tsp cumin + squeeze of lime', tip: 'Adds Costa Rican tangy-savory warmth to Gallo Pinto.' },
  { re: /chicharrón/i, swap: 'Crisp thick-cut fried bacon or crushed pork rinds', tip: 'Brings smoky crunch to Mofongo.' },
  { re: /kumara/i, swap: 'Orange or white sweet potatoes', tip: 'Roast with olive oil and rosemary until caramelized.' },
  { re: /arborio rice/i, swap: 'Carnaroli, Vialone Nano, or sushi short-grain rice', tip: 'Do not rinse before cooking—the surface starch creates creamy risotto.' },
  { re: /paella rice|bomba/i, swap: 'Calasparra or Arborio short-grain rice', tip: 'Never stir once stock is added so the crispy socarrat forms.' },
  { re: /heavy cream/i, swap: 'Full-fat coconut cream or ¾ cup milk + ¼ cup melted butter', tip: 'Coconut cream also makes curries & soups dairy-free.' },
  { re: /plain yogurt|greek yogurt/i, swap: 'Sour cream, crème fraîche, or unsweetened plant yogurt', tip: 'Works 1:1 in marinades and sauces.' },
  { re: /sour cream/i, swap: 'Full-fat Greek yogurt + a squeeze of lemon', tip: 'Adds extra protein with the same creamy tang.' },
  { re: /dry white wine/i, swap: 'Chicken/vegetable stock + 1 tsp white wine vinegar or lemon juice', tip: 'Acidity lifts rich sauces just like wine.' },
  { re: /red wine/i, swap: 'Beef broth + 1 tbsp red wine vinegar or pomegranate juice', tip: 'Gives deep savory complexity in braises like Coq au Vin.' },
  { re: /fresh cilantro/i, swap: 'Fresh flat-leaf parsley + a squeeze of lime', tip: 'Great swap for cilantro-averse diners.' },
  { re: /shallots/i, swap: 'Red onion or sweet yellow onion + a tiny pinch of garlic', tip: 'Slice very thinly so they caramelize quickly.' },
  { re: /hominy/i, swap: 'Canned chickpeas or large white butter beans', tip: 'Gives hearty chew in Pozole Rojo if hominy is unavailable.' },
  { re: /caster sugar/i, swap: 'Regular granulated white sugar pulsed 10 seconds in a blender', tip: 'Dissolves cleanly into glossy meringue for Pavlova.' },
];

export function getIngredientSubstitution(itemText: string): IngredientSubstitution | null {
  for (const s of SUBSTITUTIONS) {
    if (s.re.test(itemText)) {
      return { match: itemText, swap: s.swap, tip: s.tip };
    }
  }
  return null;
}

export interface NutritionEstimate {
  calories: number;
  proteinG: number;
  carbsG: number;
  fiberG: number;
  netCarbsG: number;
  fatG: number;
}

// Per 100g baseline profiles: [kcal, protein, carbs, fat]
// Order matters: broths, sauces, and compound names MUST come before base meats/fats/eggs.
const MACRO_PROFILES: [RegExp, [number, number, number, number], number][] = [
  // [regex, [kcal, P, C, F per 100g], defaultUnitGrams if counted without unit]
  [/\b(stock|broth|bouillon|dashi)\b/i, [15, 1.5, 1, 0.5], 240],
  [/\b(protein powder|whey)\b/i, [380, 80, 6, 3], 30],
  [/\b(almond flour)\b/i, [575, 21, 20, 50], 30],
  [/\b(soy sauce|fish sauce|oyster sauce|worcestershire|hoisin|ketchup|barbecue sauce|tamarind|pomegranate molasses|gochujang|passata|tomato paste|tomato sauce|hot sauce|chili sauce|salsa|enchilada sauce|vinegar|mirin|kecap|salsa lizano)\b/i, [85, 2.5, 16, 0.5], 15],
  [/\b(eggplant|aubergine|zucchini|cauliflower)\b/i, [25, 1.5, 4.5, 0.2], 220],
  [/\b(cottage cheese)\b/i, [98, 11.5, 3.4, 4.3], 220],
  [/\b(edamame)\b/i, [122, 11.5, 9, 5], 150],
  [/\b(almond milk|oat milk|soy milk)\b/i, [32, 1.5, 3, 1.5], 240],
  [/\b(peanut butter|tahini|walnut|walnuts|almond|almonds|peanut|peanuts|pine nut|pine nuts|pistachio|egusi|pumpkin seed|sesame seed|chestnut|macadamia|pecan|pecans|cashew|cashews)\b/i, [580, 21, 18, 50], 20],
  [/\b(olive oil|vegetable oil|palm oil|sunflower oil|sesame oil|coconut oil|avocado oil|oil)\b/i, [884, 0, 0, 100], 14],
  [/\b(butter|ghee|lard|niter kibbeh)\b/i, [717, 0.8, 0, 81], 14],
  [/\b(heavy cream|coconut cream|double cream|whipping cream|sour cream|crème fraîche)\b/i, [310, 2.5, 3.5, 32], 15],
  [/\b(coconut milk)\b/i, [195, 2, 3, 20], 240],
  [/\b(bacon|pancetta|guanciale|pork belly|chorizo|sausage|bratwurst|chicharrón|linguiça|rookworst)\b/i, [360, 18, 1, 32], 60],
  [/\b(beef|lamb|pork|veal|mutton|goat|steak|mince|shank|shoulder|brisket|ribeye|sirloin|tenderloin)\b/i, [215, 24, 0, 13], 150],
  [/\b(chicken|turkey|duck)\b/i, [175, 25, 0, 8], 160],
  [/\b(salmon|tuna|cod|haddock|fish|shrimp|prawns|carp|sea bass|catfish|tilapia|anchov|mackerel|sardines)\b/i, [145, 22, 0, 6], 140],
  [/\b(cream cheese|mascarpone)\b/i, [350, 6, 4, 35], 30],
  [/\b(cheese|parmesan|pecorino|cheddar|mozzarella|gruyère|emmental|feta|paneer|sirene|ricotta|queso|curds|halloumi|jameed)\b/i, [320, 22, 2, 25], 30],
  [/\b(egg yolk|egg yolks)\b/i, [322, 16, 4, 27], 17],
  [/\b(egg white|egg whites)\b/i, [52, 11, 1, 0.2], 33],
  [/\b(egg|eggs)\b/i, [143, 13, 1, 10], 50],
  [/\b(garlic cloves?|cloves? garlic)\b/i, [149, 6.4, 33, 0.5], 4],
  [/\b(greek yogurt)\b/i, [73, 10, 3.6, 2], 170],
  [/\b(nutritional yeast)\b/i, [325, 50, 35, 5], 10],
  [/\b(extra-firm tofu|firm tofu|pressed tofu|tofu)\b/i, [144, 15.5, 3, 8], 150],
  [/\b(chickpea.*pasta|lentil.*pasta)\b/i, [340, 23, 56, 5], 100],
  [/\b(chia seeds?|hemp seeds?|flax)\b/i, [486, 17, 42, 31], 14],
  [/\b(red lentils?|brown lentils?|green lentils?|dried lentils?|split peas?)\b/i, [352, 24.5, 60, 1.1], 100],
  [/\b(quinoa)\b/i, [120, 4.4, 21, 1.9], 185],
  [/\b(yogurt|buttermilk|milk)\b/i, [68, 4.5, 5, 3.5], 240],
  [/\b(mayonnaise)\b/i, [680, 1, 1, 75], 15],
  [/\b(sugar|honey|maple|syrup|chocolate chip|chocolate chips)\b/i, [390, 0.5, 96, 2], 12],
  [/\b(flour|bread|baguette|pita|tortilla|tortillas|bun|buns|flatbread|pastry|tart shell|wrapper|wrappers|chapati|lavash|pide|somun|breadcrumbs|panko|cornmeal|masa|tapioca|cornstarch)\b/i, [310, 9, 64, 2.5], 55],
  [/\b(rice|spaghetti|pasta|noodle|noodles|macaroni|lasagna|vermicelli|couscous|bulgur|rice cake|rice cakes)\b/i, [345, 9, 74, 1.5], 120],
  [/\b(chickpea|chickpeas|lentil|lentils|dal|black bean|black beans|kidney bean|red bean|black-eyed pea|hominy|beans)\b/i, [135, 8.5, 20, 2], 150],
  [/\b(potato|potatoes|kumara|plantain|plantains|sweet potato|sweet potatoes)\b/i, [95, 2, 22, 0.2], 150],
  [/\b(avocado|avocados)\b/i, [160, 2, 9, 15], 150],
  [/\b(olive|olives)\b/i, [115, 0.8, 6, 11], 30],
  [/\b(raisin|raisins|apricot|prune|barberr)\b/i, [295, 3, 76, 0.5], 30],
  [/\b(wine|beer|kirsch)\b/i, [82, 0, 3, 0], 150],
  [/\b(spinach|kale|broccoli|cabbage|zucchini|eggplant|aubergine|cauliflower|cucumber|celery|lettuce|mushroom|mushrooms|tomato|tomatoes|bell pepper|bell peppers|pepper|peppers|asparagus|basil|parsley|cilantro|mint|dill|chives|thyme|rosemary|oregano|sage)\b/i, [28, 1.5, 4.8, 0.2], 95],
  [/\b(onion|onions|carrot|carrots|pea|peas|leek|beet|radish|daikon|garlic|ginger|lemon|lime|apple|berry|berries|kiwi|pineapple|corn|scallion|shallot)\b/i, [48, 1.4, 10.5, 0.3], 95],
];

function estimateIngredientGrams(q: string, item: string, defaultCountGrams: number): number {
  const { amount, unit } = parseQuantity(q);
  if (amount === null) return 0;
  const u = unit.toLowerCase();
  const isFryingOil = /for frying/i.test(item);
  // Only ~12% of deep-frying oil is absorbed by the food!
  const oilFactor = isFryingOil ? 0.12 : 1;

  if (u === 'g') return amount * oilFactor;
  if (u === 'kg') return amount * 1000 * oilFactor;
  if (u === 'ml') return amount * oilFactor;
  if (u === 'l') return amount * 1000 * oilFactor;
  if (u === 'cup' || u === 'cups') {
    if (/cooked rice|rice/i.test(item)) return amount * 165;
    if (/parsley|cilantro|basil|mint|lettuce|spinach|sprout|cabbage/i.test(item)) return amount * 35;
    return amount * 210 * oilFactor;
  }
  if (u === 'tbsp') return amount * 14 * oilFactor;
  if (u === 'tsp') return amount * 4.5 * oilFactor;
  if (u === 'pinch' || u === 'pinches') return amount * 0.5;
  if (/\b(leaves|leaf|sprig|sprigs|clove|cloves)\b/i.test(item) && !u) return amount * 2;
  // Counted items (e.g. "4 eggs", "2 potatoes", "1 onion")
  return amount * defaultCountGrams;
}

export function estimateRecipeNutrition(recipe: Pick<Recipe, 'ingredients' | 'servings'>): NutritionEstimate {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fiber = 0;
  let fat = 0;

  for (const ing of recipe.ingredients) {
    const low = ing.item
      .toLowerCase()
      .replace(/\b(no (added )?sugar( added)?|sugar[\s-]*free|unsweetened)\b/gi, '');
    if (/^water|ice water|warm water|salt/i.test(low)) continue;

    let matched = MACRO_PROFILES[MACRO_PROFILES.length - 1];
    for (const prof of MACRO_PROFILES) {
      if (prof[0].test(low)) {
        matched = prof;
        break;
      }
    }

    const grams = estimateIngredientGrams(ing.q, ing.item, matched[2]);
    // Adjust if rice/beans are listed as already cooked
    const cookedDiv = /cooked/i.test(low) && /(rice|noodle|pasta|vermicelli)/i.test(low) ? 2.6 : 1;
    const factor = grams / (100 * cookedDiv);
    kcal += matched[1][0] * factor;
    protein += matched[1][1] * factor;
    carbs += matched[1][2] * factor;
    fat += matched[1][3] * factor;

    // Estimate dietary fiber for accurate Net Carbs (avocado, nuts/seeds, legumes, non-starchy veg)
    if (/\b(avocado|avocados|chia|flax)\b/i.test(low)) fiber += 7 * factor;
    else if (/\b(almond|walnut|pecan|pistachio|egusi|pumpkin seed|sesame seed|tahini|peanut)\b/i.test(low)) fiber += 8 * factor;
    else if (/\b(chickpea|lentil|dal|black bean|kidney bean|red bean|beans)\b/i.test(low)) fiber += 6.5 * factor;
    else if (/\b(spinach|kale|broccoli|cabbage|zucchini|eggplant|aubergine|tomato|onion|pepper|carrot|celery|cucumber|lettuce|mushroom|pea|cauliflower|asparagus|green bean|herb|parsley|cilantro|basil|mint|dill|garlic|ginger|lemon|lime|berries|berry)\b/i.test(low)) {
      fiber += 2.6 * factor;
    }
  }

  const srv = Math.max(1, recipe.servings);
  const carbsG = Math.max(0, Math.round(carbs / srv));
  const fiberG = Math.min(carbsG, Math.max(0, Math.round(fiber / srv)));
  return {
    calories: Math.max(45, Math.round((kcal / srv) / 5) * 5),
    proteinG: Math.max(1, Math.round(protein / srv)),
    carbsG,
    fiberG,
    netCarbsG: Math.max(0, carbsG - fiberG),
    fatG: Math.max(0, Math.round(fat / srv)),
  };
}
