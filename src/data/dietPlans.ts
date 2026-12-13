export type DietPlanId = 'keto' | 'protein';

export interface DietMacroSplit {
  fatPct: number;
  proteinPct: number;
  carbsPct: number;
  fatLabel: string;
  proteinLabel: string;
  carbsLabel: string;
}

export interface DietProtocolRule {
  title: string;
  target: string;
  detail: string;
}

export interface DietFoodGroup {
  category: string;
  items: string[];
}

export interface DietDayMeal {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  dayLabel: string;
  breakfast: string;
  lunch: string;
  lunchRecipeId?: string;
  dinner: string;
  dinnerRecipeId?: string;
  snack: string;
  dailySummary: string;
}

export interface DietPlanDefinition {
  id: DietPlanId;
  name: string;
  badge: string;
  icon: string;
  tagline: string;
  summary: string;
  accentBg: string;
  accentText: string;
  macroSplit: DietMacroSplit;
  keyTargets: { label: string; value: string; note: string }[];
  protocolHeading: string;
  protocolSubtitle: string;
  protocolRules: DietProtocolRule[];
  eatFoods: DietFoodGroup[];
  avoidFoods: DietFoodGroup[];
  sevenDayPlan: DietDayMeal[];
  clinicalNote: string;
}

export const KETO_PLAN: DietPlanDefinition = {
  id: 'keto',
  name: 'Ketogenic (Keto) Diet Plan',
  badge: 'High-Fat · Moderate-Protein · ≤20–30g Net Carbs',
  icon: '🥑',
  tagline: 'Shift your metabolism from glucose to fat & ketones with whole-food global dishes.',
  summary:
    'A Well-Formulated Ketogenic Diet (WFKD) restricts net carbohydrates to 20–30g/day (max 50g), keeps protein moderate (1.2–1.7 g/kg) to preserve lean muscle without disrupting ketosis, and fuels 70–75% of daily calories from nutrient-dense healthy fats.',
  accentBg: 'bg-emerald-700',
  accentText: 'text-emerald-700 dark:text-emerald-400',
  macroSplit: {
    fatPct: 73,
    proteinPct: 22,
    carbsPct: 5,
    fatLabel: '70–75% Fat',
    proteinLabel: '20–25% Protein',
    carbsLabel: '5% Net Carbs',
  },
  keyTargets: [
    { label: 'Net Carbs / Day', value: '≤ 20–30 g', note: 'Total Carbs − Fiber (<50g max)' },
    { label: 'Healthy Fats', value: '70–75%', note: 'Primary fuel for ketone production' },
    { label: 'Moderate Protein', value: '1.2–1.7 g/kg', note: 'Protects muscle without spiking glucose' },
    { label: 'Ketosis Induction', value: '2–4 Days', note: 'Full fat-adaptation takes 2–4 weeks' },
  ],
  protocolHeading: 'Electrolyte Protocol (Prevent "Keto Flu")',
  protocolSubtitle:
    'Lower insulin makes kidneys excrete water and sodium rapidly during week 1. Hitting daily electrolytes prevents headaches, fatigue, and cramps:',
  protocolRules: [
    {
      title: 'Sodium',
      target: '3,000 – 5,000 mg / day',
      detail: 'Season meals generously with sea salt or sip salted bone broth during transition.',
    },
    {
      title: 'Potassium',
      target: '3,500 – 4,700 mg / day',
      detail: 'Prioritize avocados, spinach, leafy greens, mushrooms, and wild-caught salmon.',
    },
    {
      title: 'Magnesium',
      target: '300 – 500 mg / day',
      detail: 'Pumpkin seeds, almonds, leafy greens, or magnesium glycinate before sleep.',
    },
  ],
  eatFoods: [
    {
      category: 'Healthy Fats & Oils',
      items: ['Extra virgin olive oil', 'Avocado oil & avocados', 'Grass-fed butter & ghee', 'Coconut oil & full-fat coconut milk'],
    },
    {
      category: 'Quality Proteins',
      items: ['Grass-fed beef & lamb', 'Skin-on chicken thighs', 'Pastured eggs', 'Wild salmon, sardines & white fish'],
    },
    {
      category: 'Above-Ground Low-Carb Veg',
      items: ['Spinach, kale & arugula', 'Broccoli & cauliflower', 'Zucchini, cabbage & Brussels sprouts', 'Asparagus, cucumbers & herbs'],
    },
    {
      category: 'Full-Fat Dairy, Nuts & Seeds',
      items: ['Feta, cheddar, parmesan & halloumi', 'Heavy cream & plain Greek yogurt', 'Macadamia nuts & pecans', 'Chia, flax & pumpkin seeds'],
    },
  ],
  avoidFoods: [
    {
      category: 'Grains & Starches',
      items: ['White & brown rice', 'Pasta, noodles & couscous', 'Bread, pita, tortillas & pastries', 'Oats, cornmeal & flour'],
    },
    {
      category: 'Sugars & High-Carb Fruit',
      items: ['Sugar, honey, maple & agave syrup', 'Bananas, apples, oranges & mangoes', 'Fruit juices & sweetened sodas', 'Sweetened glazes & sauces'],
    },
    {
      category: 'Starchy Veg & Legumes',
      items: ['Potatoes & sweet potatoes', 'Plantains, corn & parsnips', 'Chickpeas, lentils & beans', 'Deep-fried breaded coatings'],
    },
    {
      category: 'Refined Seed Oils',
      items: ['Soybean & corn oil', 'Margarine & trans fats', 'Ultra-processed "keto" snacks', 'Hidden maltodextrin fillers'],
    },
  ],
  sevenDayPlan: [
    {
      day: 'Mon',
      dayLabel: 'Day 1 · Ketosis Kickoff',
      breakfast: '3 eggs scrambled in butter with baby spinach & ½ sliced avocado',
      lunch: 'Greek Salad with feta, Kalamata olives & extra-virgin olive oil',
      lunchRecipeId: 'greek-salad',
      dinner: 'Argentine Chimichurri Steak with garlic-roasted broccoli',
      dinnerRecipeId: 'argentine-chimichurri-steak',
      snack: 'Handful of roasted macadamia nuts + salted water',
      dailySummary: '~1,820 kcal · 16g net carbs · 92g protein · 148g fat',
    },
    {
      day: 'Tue',
      dayLabel: 'Day 2 · Omega-3 Focus',
      breakfast: 'Full-fat plain Greek yogurt with chia seeds & 6–8 raspberries',
      lunch: 'Fijian Kokoda — lime-cured fish in rich coconut cream',
      lunchRecipeId: 'kokoda',
      dinner: 'Masgouf-Style Grilled Fish with sautéed asparagus in ghee',
      dinnerRecipeId: 'masgouf-style-grilled-fish',
      snack: 'Celery sticks with full-fat cream cheese',
      dailySummary: '~1,760 kcal · 18g net carbs · 128g protein · 122g fat',
    },
    {
      day: 'Wed',
      dayLabel: 'Day 3 · Herbal & Savory',
      breakfast: 'Persian Kuku Sabzi — crisp fresh-herb & walnut frittata',
      lunch: 'Kuku Sabzi with sliced cucumber, olives & olive oil',
      lunchRecipeId: 'kuku-sabzi',
      dinner: 'Iranian Joojeh Kabab (saffron chicken) over buttered zucchini',
      dinnerRecipeId: 'joojeh-kabab',
      snack: '2 hard-boiled eggs with flaky sea salt',
      dailySummary: '~1,790 kcal · 15g net carbs · 98g protein · 140g fat',
    },
    {
      day: 'Thu',
      dayLabel: 'Day 4 · Slow-Simmered',
      breakfast: '2-egg cheddar, mushroom & crispy bacon omelet',
      lunch: 'Halved avocado stuffed with olive-oil tuna salad',
      lunchRecipeId: 'classic-guacamole',
      dinner: 'Moroccan Chicken Tagine with Preserved Lemon & olives (no couscous)',
      dinnerRecipeId: 'chicken-tagine-with-preserved-lemon',
      snack: 'Pecans & 1 square of 90% dark chocolate',
      dailySummary: '~1,880 kcal · 17g net carbs · 115g protein · 146g fat',
    },
    {
      day: 'Fri',
      dayLabel: 'Day 5 · Spice & Seed Rich',
      breakfast: 'Fried eggs with pan-seared halloumi & baby arugula',
      lunch: 'Nigerian Egusi Soup (ground melon/pumpkin seed leafy stew)',
      lunchRecipeId: 'egusi-soup',
      dinner: 'Ethiopian Doro Wat (spiced chicken & egg stew, served over cauliflower)',
      dinnerRecipeId: 'doro-wat',
      snack: 'Feta-stuffed green olives',
      dailySummary: '~1,840 kcal · 19g net carbs · 108g protein · 142g fat',
    },
    {
      day: 'Sat',
      dayLabel: 'Day 6 · Comfort Classics',
      breakfast: 'Baked keto egg cups with diced bacon, spinach & parmesan',
      lunch: 'Greek Salad topped with leftover spiced chicken',
      lunchRecipeId: 'greek-salad',
      dinner: 'German Bratwurst with fermented Sauerkraut & mustard',
      dinnerRecipeId: 'bratwurst-with-sauerkraut',
      snack: 'Warm salted bone broth + handful of pumpkin seeds',
      dailySummary: '~1,860 kcal · 18g net carbs · 94g protein · 151g fat',
    },
    {
      day: 'Sun',
      dayLabel: 'Day 7 · Sunday Feast',
      breakfast: 'Unsweetened coconut-chia pudding with vanilla & toasted coconut',
      lunch: 'Cuban Ropa Vieja shredded beef in lettuce cups',
      lunchRecipeId: 'ropa-vieja',
      dinner: 'Senegalese Chicken Yassa with tangy caramelized onion-lemon sauce',
      dinnerRecipeId: 'chicken-yassa',
      snack: 'Cucumber rounds with Classic Guacamole',
      dailySummary: '~1,850 kcal · 19g net carbs · 118g protein · 138g fat',
    },
  ],
  clinicalNote:
    'Educational nutrition guide based on clinical ketogenic frameworks. Consult a doctor or registered dietitian before starting keto if you are pregnant, have Type 1 diabetes, kidney/pancreatic disease, or take blood-sugar or blood-pressure medications.',
};

export const HIGH_PROTEIN_PLAN: DietPlanDefinition = {
  id: 'protein',
  name: 'High-Protein Diet Plan',
  badge: '30–40% Protein · 1.6–2.2 g/kg · Lean Muscle & Fat Loss',
  icon: '💪',
  tagline: 'Build lean muscle, stay full longer, and accelerate fat loss with balanced global meals.',
  summary:
    'Sports nutrition consensus recommends 1.6–2.2 g of protein per kg of body weight daily (30–40% of calories), distributed across 4 meals of 30–45 g each to clear the leucine threshold for Muscle Protein Synthesis while maximizing satiety and thermic calorie burn.',
  accentBg: 'bg-[var(--accent)]',
  accentText: 'text-[var(--accent)]',
  macroSplit: {
    fatPct: 27,
    proteinPct: 36,
    carbsPct: 37,
    fatLabel: '25–30% Fat',
    proteinLabel: '30–40% Protein',
    carbsLabel: '30–40% Smart Carbs',
  },
  keyTargets: [
    { label: 'Daily Protein', value: '1.6–2.2 g/kg', note: '~0.75–1.0 g per lb body weight' },
    { label: 'Per-Meal Target', value: '30–45 g', note: '4 meals/day clears leucine threshold' },
    { label: 'Thermic Burn (TEF)', value: '20–30%', note: 'Body burns more kcal digesting protein' },
    { label: 'Fat-Loss Deficit', value: '−300–500 kcal', note: 'Pair with 3–5×/wk strength training' },
  ],
  protocolHeading: 'Evidence-Based Muscle & Satiety Blueprint',
  protocolSubtitle:
    'Protein alone preserves lean mass, while smart timing, hydration, and resistance training maximize body recomposition:',
  protocolRules: [
    {
      title: '4-Meal Leucine Distribution',
      target: '0.40 – 0.55 g/kg per meal',
      detail: 'Space 30–45 g protein evenly across breakfast, lunch, snack & dinner instead of loading it all at night.',
    },
    {
      title: 'Resistance Training Anchor',
      target: '3 – 5 sessions / week',
      detail: 'Progressive lifting signals your body to retain or build muscle tissue even in a calorie deficit.',
    },
    {
      title: 'Hydration & Fiber Balance',
      target: '2.5–3.5 L water · 25–35 g fiber',
      detail: 'Adequate water supports nitrogen metabolism; pairing lean meat with veggies/legumes keeps digestion optimal.',
    },
  ],
  eatFoods: [
    {
      category: 'Lean Animal Proteins',
      items: ['Chicken & turkey breast/thighs', 'Sirloin, flank & lean ground beef', 'White fish (cod, tilapia, halibut) & shrimp', 'Wild salmon, tuna & eggs/egg whites'],
    },
    {
      category: 'Dairy & Quick Boosters',
      items: ['Plain 0–2% Greek yogurt', 'Low-fat cottage cheese & skyr', 'Paneer, ricotta & part-skim mozzarella', 'Whey or pea/soy protein isolate'],
    },
    {
      category: 'Plant Protein Powerhouses',
      items: ['Extra-firm tofu, tempeh & edamame', 'Red & green lentils (dal)', 'Chickpeas, black beans & kidney beans', 'Quinoa, hemp hearts & pumpkin seeds'],
    },
    {
      category: 'Smart Energy Carbs & Veg',
      items: ['Oats, brown/basmati rice & sweet potatoes', 'Broccoli, spinach & mixed greens', 'Berries, apples & citrus', 'Olive oil & avocado in measured portions'],
    },
  ],
  avoidFoods: [
    {
      category: 'Low-Protein Calorie Traps',
      items: ['Sugary pastries, donuts & white-flour snacks', 'Liquid sugar (sodas, sweet lattes, juices)', 'Deep-fried battered fast food', 'Heavy cream/butter sauces without protein'],
    },
    {
      category: 'Common Pitfalls',
      items: ['Skipping breakfast protein (<15 g)', 'Eating 80% of daily protein only at dinner', 'Forgetting vegetables & dietary fiber', 'Under-hydrating on high-protein days'],
    },
  ],
  sevenDayPlan: [
    {
      day: 'Mon',
      dayLabel: 'Day 1 · 155g Protein',
      breakfast: '350g Greek yogurt bowl + 1 scoop whey, berries & 1 tbsp chia (~45g P)',
      lunch: 'Iranian Joojeh Kabab grilled saffron chicken over crisp greens (~52g P)',
      lunchRecipeId: 'joojeh-kabab',
      dinner: 'Argentine Chimichurri Steak with roasted broccoli & sweet potato (~38g P)',
      dinnerRecipeId: 'argentine-chimichurri-steak',
      snack: 'Tuna mixed with mustard & Greek yogurt + apple (~25g P)',
      dailySummary: '~1,920 kcal · ~160g protein · 135g carbs · 62g fat',
    },
    {
      day: 'Tue',
      dayLabel: 'Day 2 · 150g Protein',
      breakfast: '3 whole eggs + ½ cup egg white veggie scramble + sprouted toast (~34g P)',
      lunch: 'Peruvian Ceviche — citrus-cured fresh fish with corn & avocado (~38g P)',
      lunchRecipeId: 'ceviche',
      dinner: 'Mozambican Peri-Peri Chicken with garlic green beans (~55g P)',
      dinnerRecipeId: 'peri-peri-chicken',
      snack: '1 cup low-fat cottage cheese with cinnamon & pineapple (~28g P)',
      dailySummary: '~1,860 kcal · ~155g protein · 140g carbs · 56g fat',
    },
    {
      day: 'Wed',
      dayLabel: 'Day 3 · 148g Protein',
      breakfast: 'Protein oatmeal (½ cup oats + 1 scoop protein powder + almonds) (~35g P)',
      lunch: 'Thai Larb Gai (lean minced chicken herb salad) in lettuce cups (~36g P)',
      lunchRecipeId: 'larb-gai',
      dinner: 'Japanese Teriyaki Salmon with steamed rice & edamame (~48g P)',
      dinnerRecipeId: 'teriyaki-salmon',
      snack: '1 cup steamed shelled edamame + Greek yogurt (~29g P)',
      dailySummary: '~1,940 kcal · ~148g protein · 175g carbs · 58g fat',
    },
    {
      day: 'Thu',
      dayLabel: 'Day 4 · 158g Protein',
      breakfast: '3-egg mushroom, bell pepper & feta omelet + turkey bacon (~32g P)',
      lunch: 'Greek Souvlaki marinated skewers with tzatziki & cucumber (~44g P)',
      lunchRecipeId: 'souvlaki',
      dinner: 'Pakistani Chicken Karahi (ginger-tomato skillet chicken) (~54g P)',
      dinnerRecipeId: 'chicken-karahi',
      snack: 'Protein smoothie (whey/plant protein, almond milk, ½ banana) (~28g P)',
      dailySummary: '~1,890 kcal · ~158g protein · 130g carbs · 60g fat',
    },
    {
      day: 'Fri',
      dayLabel: 'Day 5 · 152g Protein',
      breakfast: 'High-protein banana pancakes + ½ cup cottage cheese (~35g P)',
      lunch: 'Hawaiian Poke Bowl with marinated fish, edamame & avocado (~42g P)',
      lunchRecipeId: 'poke-bowl',
      dinner: 'Korean Bulgogi seared lean beef with kimchi & steamed broccoli (~52g P)',
      dinnerRecipeId: 'bulgogi',
      snack: '2 hard-boiled eggs + pumpkin seeds (~23g P)',
      dailySummary: '~1,910 kcal · ~152g protein · 155g carbs · 58g fat',
    },
    {
      day: 'Sat',
      dayLabel: 'Day 6 · 156g Protein',
      breakfast: 'Greek yogurt parfait with high-protein granola & berries (~40g P)',
      lunch: 'Thai Tom Yum Goong hot-and-sour shrimp soup (~38g P)',
      lunchRecipeId: 'tom-yum-goong',
      dinner: 'Jamaican Jerk Chicken with roasted zucchini & black beans (~56g P)',
      dinnerRecipeId: 'jerk-chicken',
      snack: 'Sliced turkey breast roll-ups with string cheese (~22g P)',
      dailySummary: '~1,870 kcal · ~156g protein · 145g carbs · 54g fat',
    },
    {
      day: 'Sun',
      dayLabel: 'Day 7 · 154g Protein',
      breakfast: 'Savory egg & black bean breakfast bowl with salsa (~30g P)',
      lunch: 'Filipino Chicken Adobo braised in soy, garlic & vinegar (~52g P)',
      lunchRecipeId: 'chicken-adobo',
      dinner: 'Peruvian Lomo Saltado lean stir-fried sirloin with tomatoes & peppers (~44g P)',
      dinnerRecipeId: 'lomo-saltado',
      snack: '1 scoop whey/plant isolate shake + fresh orange (~28g P)',
      dailySummary: '~1,930 kcal · ~154g protein · 160g carbs · 55g fat',
    },
  ],
  clinicalNote:
    'Evidence-based sports nutrition guide for healthy adults. If you have pre-existing chronic kidney disease (CKD) or medical dietary restrictions, consult your physician or registered dietitian before increasing protein intake.',
};

export const DIET_COMPARISON = [
  { metric: 'Primary Fuel Source', keto: 'Fat & Ketone Bodies', protein: 'Balanced Carbs + Fat (Protein-First)' },
  { metric: 'Carbohydrates', keto: '5% (≤20–30g net carbs/day)', protein: '30–40% (Flexible whole carbs)' },
  { metric: 'Protein Target', keto: '20–25% (1.2–1.7 g/kg · moderate)', protein: '30–40% (1.6–2.2 g/kg · high)' },
  { metric: 'Fat Target', keto: '70–75% (Primary energy driver)', protein: '25–30% (Moderate healthy fats)' },
  { metric: 'Best Suited For', keto: 'Strict low-carb appetite control & metabolic reset', protein: 'Muscle building, athletic performance & sustainable fat loss' },
  { metric: 'Key Success Habit', keto: 'Track net carbs + daily sodium/potassium/magnesium', protein: 'Hit 30–45g protein across 4 meals + lift weights 3–5×/wk' },
];

export type FitnessGoal = 'cut' | 'maintain' | 'build';

export function calculatePersonalMacros(params: {
  weightKg: number;
  goal: FitnessGoal;
  activity: 'light' | 'moderate' | 'active';
}) {
  const safeKg = Math.max(40, Math.min(200, params.weightKg || 75));
  const activityMult = params.activity === 'light' ? 29 : params.activity === 'moderate' ? 32 : 36;
  const maintenance = Math.round((safeKg * activityMult) / 25) * 25;
  const targetKcal =
    params.goal === 'cut'
      ? Math.max(1350, maintenance - 400)
      : params.goal === 'build'
        ? maintenance + 250
        : maintenance;

  // Keto targets: ~25g net carbs, 1.5 g/kg moderate protein, remainder from healthy fat
  const ketoCarbsG = 25;
  const ketoProteinG = Math.round(safeKg * 1.5);
  const ketoFatG = Math.max(60, Math.round((targetKcal - ketoCarbsG * 4 - ketoProteinG * 4) / 9));

  // High-Protein targets: 1.9 g/kg (2.0 on cut to preserve muscle, 1.8 on maintain/build)
  const protPerKg = params.goal === 'cut' ? 2.0 : 1.85;
  const protProteinG = Math.round(safeKg * protPerKg);
  const protPerMealG = Math.round(protProteinG / 4);
  const protFatG = Math.round((targetKcal * 0.27) / 9);
  const protCarbsG = Math.max(60, Math.round((targetKcal - protProteinG * 4 - protFatG * 9) / 4));

  return {
    targetKcal,
    keto: {
      calories: targetKcal,
      netCarbsG: ketoCarbsG,
      proteinG: ketoProteinG,
      fatG: ketoFatG,
    },
    protein: {
      calories: targetKcal,
      proteinG: protProteinG,
      perMealG: protPerMealG,
      carbsG: protCarbsG,
      fatG: protFatG,
    },
  };
}
