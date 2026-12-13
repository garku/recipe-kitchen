export type RegionName =
  | 'East Asia'
  | 'Southeast Asia'
  | 'South Asia'
  | 'Middle East & Central Asia'
  | 'Africa'
  | 'Europe'
  | 'North America'
  | 'Latin America & Caribbean'
  | 'Oceania';

export type DishArchetype =
  | 'pasta'
  | 'soup'
  | 'curry'
  | 'rice'
  | 'pizza'
  | 'taco'
  | 'grill'
  | 'salad'
  | 'dumpling'
  | 'dip'
  | 'dessert'
  | 'skillet'
  | 'baked'
  | 'sandwich';

export type DietaryTag =
  | 'Keto'
  | 'High-Protein'
  | 'Vegan'
  | 'Vegetarian'
  | 'Quick'
  | 'One-Pot'
  | 'Seafood'
  | 'Spicy';

export type AisleCategory =
  | 'Produce'
  | 'Meat & Seafood'
  | 'Dairy & Eggs'
  | 'Pantry & Grains'
  | 'Spices, Oils & Sauces'
  | 'Bakery & Breads';

export type UnitSystem = 'metric' | 'imperial';

export interface RawIngredient {
  q: string;
  item: string;
}

export interface RawRecipe {
  i: number;
  title: string;
  country: string;
  timeMin: number;
  servings: number;
  summary: string;
  color: string;
  ingredients: RawIngredient[];
  steps: string[];
}

export interface Recipe extends RawRecipe {
  id: string;
  region: RegionName;
  flag: string;
  archetype: DishArchetype;
  dietary: DietaryTag[];
  difficulty: 'Easy' | 'Medium' | 'Weekend';
  photo?: string;
  isCustom?: boolean;
}

export interface CartEntry {
  recipeId: string;
  servings: number;
}

export interface ShoppingCart {
  id: string;
  name: string;
  items: CartEntry[];
  checked: Record<string, boolean>;
  customItems?: string[];
}

export interface MealPlanSlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  meal: 'Lunch' | 'Dinner';
  recipeId: string;
  servings: number;
}

export interface ActiveTimer {
  id: string;
  label: string;
  recipeTitle: string;
  totalSec: number;
  remainingSec: number;
  running: boolean;
  done: boolean;
}
