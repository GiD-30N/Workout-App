// Approximate values per typical portion. Good enough for tracking trends —
// not lab-accurate. Add your own in Food → Custom food.
export const FOOD_GROUPS = ['Protein', 'Carbs', 'Soups & stews', 'Snacks & drinks']

export const FOODS = [
  // Protein
  { id: 'egg', g: 'Protein', name: 'Egg', portion: '1 large', kcal: 75, protein: 6 },
  { id: 'beans', g: 'Protein', name: 'Beans (ewa)', portion: '1 cup cooked', kcal: 230, protein: 15 },
  { id: 'moimoi', g: 'Protein', name: 'Moi moi', portion: '1 wrap', kcal: 200, protein: 10 },
  { id: 'akara', g: 'Protein', name: 'Akara', portion: '5 balls', kcal: 250, protein: 8 },
  { id: 'sardine', g: 'Protein', name: 'Sardines', portion: '1 tin', kcal: 220, protein: 20 },
  { id: 'titus', g: 'Protein', name: 'Titus / mackerel', portion: '1 piece (100 g)', kcal: 230, protein: 20 },
  { id: 'chicken', g: 'Protein', name: 'Chicken', portion: '100 g cooked', kcal: 190, protein: 27 },
  { id: 'beef', g: 'Protein', name: 'Beef / goat meat', portion: '100 g cooked', kcal: 250, protein: 26 },
  { id: 'fish', g: 'Protein', name: 'Fish (in soup)', portion: '1 piece', kcal: 150, protein: 18 },
  { id: 'soya', g: 'Protein', name: 'Soya chunks', portion: '50 g dry', kcal: 170, protein: 25 },
  { id: 'awara', g: 'Protein', name: 'Awara (tofu)', portion: '100 g', kcal: 120, protein: 10 },
  { id: 'wara', g: 'Protein', name: 'Wara (cheese)', portion: '100 g', kcal: 150, protein: 12 },
  { id: 'milk', g: 'Protein', name: 'Powdered milk', portion: '3 tbsp', kcal: 125, protein: 7 },
  { id: 'gnut', g: 'Protein', name: 'Groundnuts', portion: 'Handful (30 g)', kcal: 170, protein: 7 },
  { id: 'kuli', g: 'Protein', name: 'Kuli-kuli', portion: '30 g', kcal: 160, protein: 8 },
  { id: 'pbutter', g: 'Protein', name: 'Groundnut butter', portion: '1 tbsp', kcal: 95, protein: 4 },
  // Carbs
  { id: 'rice', g: 'Carbs', name: 'White rice', portion: '1 cup cooked', kcal: 205, protein: 4 },
  { id: 'jollof', g: 'Carbs', name: 'Jollof rice', portion: '1 cup', kcal: 280, protein: 5 },
  { id: 'eba', g: 'Carbs', name: 'Eba (garri)', portion: '1 medium wrap', kcal: 360, protein: 1 },
  { id: 'soakings', g: 'Carbs', name: 'Garri soakings + milk + groundnuts', portion: '1 bowl', kcal: 500, protein: 15 },
  { id: 'yam', g: 'Carbs', name: 'Boiled yam', portion: '2 slices', kcal: 230, protein: 3 },
  { id: 'dodo', g: 'Carbs', name: 'Fried plantain (dodo)', portion: '1 medium', kcal: 300, protein: 2 },
  { id: 'plantain', g: 'Carbs', name: 'Boiled plantain', portion: '1 medium', kcal: 220, protein: 2 },
  { id: 'bread', g: 'Carbs', name: 'Bread', portion: '2 slices', kcal: 160, protein: 5 },
  { id: 'pap', g: 'Carbs', name: 'Pap (ogi / akamu)', portion: '1 bowl', kcal: 150, protein: 2 },
  { id: 'oats', g: 'Carbs', name: 'Oats', portion: '50 g dry', kcal: 190, protein: 6 },
  { id: 'spag', g: 'Carbs', name: 'Spaghetti', portion: '1 cup cooked', kcal: 220, protein: 8 },
  { id: 'indomie', g: 'Carbs', name: 'Indomie', portion: '1 pack', kcal: 380, protein: 8 },
  { id: 'swpot', g: 'Carbs', name: 'Sweet potato', portion: '1 medium', kcal: 110, protein: 2 },
  { id: 'banana', g: 'Carbs', name: 'Banana', portion: '1 medium', kcal: 105, protein: 1 },
  { id: 'corn', g: 'Carbs', name: 'Corn', portion: '1 cob', kcal: 125, protein: 4 },
  // Soups & stews
  { id: 'egusi', g: 'Soups & stews', name: 'Egusi soup (no meat)', portion: '1 serving', kcal: 300, protein: 10 },
  { id: 'efo', g: 'Soups & stews', name: 'Efo riro (no meat)', portion: '1 serving', kcal: 180, protein: 6 },
  { id: 'okra', g: 'Soups & stews', name: 'Okra / ogbono soup', portion: '1 serving', kcal: 200, protein: 6 },
  { id: 'stew', g: 'Soups & stews', name: 'Tomato stew', portion: '2 spoons', kcal: 120, protein: 2 },
  // Snacks & drinks
  { id: 'milkdrink', g: 'Snacks & drinks', name: 'Milk (glass)', portion: '250 ml', kcal: 150, protein: 8 },
  { id: 'avocado', g: 'Snacks & drinks', name: 'Avocado (pear)', portion: '½ fruit', kcal: 160, protein: 2 },
  { id: 'chinchin', g: 'Snacks & drinks', name: 'Chin chin', portion: 'Handful', kcal: 200, protein: 3 },
  { id: 'malt', g: 'Snacks & drinks', name: 'Malt drink', portion: '33 cl', kcal: 240, protein: 2 },
  { id: 'soda', g: 'Snacks & drinks', name: 'Soft drink', portion: '50 cl', kcal: 210, protein: 0 },
]
