// Calorie calculations and the built-in lists. No page code here, so it can be tested on its own.

// Calories per one serving. Approximate values.
const FOODS = [
  { name: "Apple (1 medium)", kcal: 95 },
  { name: "Banana (1 medium)", kcal: 105 },
  { name: "Orange (1 medium)", kcal: 62 },
  { name: "White rice, cooked (1 cup)", kcal: 205 },
  { name: "Brown rice, cooked (1 cup)", kcal: 216 },
  { name: "Pasta, cooked (1 cup)", kcal: 220 },
  { name: "Bread (1 slice)", kcal: 80 },
  { name: "Oatmeal, cooked (1 cup)", kcal: 158 },
  { name: "Egg (1 large)", kcal: 72 },
  { name: "Chicken breast, cooked (100 g)", kcal: 165 },
  { name: "Beef, lean, cooked (100 g)", kcal: 250 },
  { name: "Salmon, cooked (100 g)", kcal: 206 },
  { name: "Tofu (100 g)", kcal: 76 },
  { name: "Milk, 2% (1 cup)", kcal: 122 },
  { name: "Yogurt, plain (1 cup)", kcal: 149 },
  { name: "Cheddar cheese (30 g)", kcal: 120 },
  { name: "Peanut butter (1 tbsp)", kcal: 95 },
  { name: "Almonds (30 g)", kcal: 175 },
  { name: "Mixed salad, no dressing (1 bowl)", kcal: 35 },
  { name: "Broccoli, cooked (1 cup)", kcal: 55 },
  { name: "Potato, baked (1 medium)", kcal: 160 },
  { name: "French fries (medium)", kcal: 365 },
  { name: "Cheese pizza (1 slice)", kcal: 285 },
  { name: "Hamburger (1)", kcal: 354 },
  { name: "Soda (355 ml can)", kcal: 150 },
  { name: "Coffee, black (1 cup)", kcal: 2 },
  { name: "Orange juice (1 cup)", kcal: 112 },
  { name: "Chocolate bar (45 g)", kcal: 235 },
];

// MET = how hard an activity is compared with sitting still.
const ACTIVITIES = [
  { name: "Walking, easy", met: 3.0 },
  { name: "Walking, brisk", met: 4.3 },
  { name: "Jogging", met: 7.0 },
  { name: "Running", met: 9.8 },
  { name: "Cycling, moderate", met: 6.8 },
  { name: "Swimming", met: 5.8 },
  { name: "Dancing", met: 5.0 },
  { name: "Strength training", met: 3.5 },
  { name: "Yoga", met: 2.5 },
  { name: "Basketball", met: 6.5 },
];

const GOAL_ADJUSTMENT = { lose: -500, maintain: 0, gain: 300 };
const MINIMUM_TARGET = { female: 1200, male: 1500 };
const MAX_MINUTES = 90;

// Mifflin-St Jeor resting energy, in kcal per day.
function restingBurn({ age, sex, height, weight }) {
  return 10 * weight + 6.25 * height - 5 * age + (sex === "male" ? 5 : -161);
}

// Daily target before exercise. 1.2 covers ordinary daily movement.
function baseTarget(profile) {
  const maintenance = restingBurn(profile) * 1.2;
  const wanted = maintenance + GOAL_ADJUSTMENT[profile.goal];
  const minimum = MINIMUM_TARGET[profile.sex];
  return {
    maintenance: Math.round(maintenance),
    target: Math.round(Math.max(wanted, minimum)),
    raisedToMinimum: wanted < minimum,
  };
}

function exerciseBurn(met, weight, minutes) {
  return Math.round((met * weight * minutes) / 60);
}

// Minutes of one activity needed to burn `over` kcal, capped at MAX_MINUTES.
function suggestion(activity, weight, over) {
  const needed = Math.ceil((over * 60) / (activity.met * weight));
  const minutes = Math.min(needed, MAX_MINUTES);
  return {
    name: activity.name,
    minutes,
    burns: exerciseBurn(activity.met, weight, minutes),
    capped: needed > MAX_MINUTES,
  };
}
