// Page behaviour: saving data and drawing the screen. Calculations are in calc.js.

const STORAGE_KEY = "healthapp";
const $ = (id) => document.getElementById(id);

function load() {
  const empty = { profile: null, customFoods: [], disliked: [], days: {} };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return empty;
  }
}

const state = load();

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Local calendar date, so a new day starts at your midnight.
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function today() {
  return (state.days[todayKey()] ??= { food: [], exercise: [] });
}

// textContent keeps typed names from being read as HTML.
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function allFoods() {
  return [...state.customFoods, ...FOODS];
}

function findFood(name) {
  const wanted = name.trim().toLowerCase();
  return allFoods().find((f) => f.name.toLowerCase() === wanted);
}

const sum = (entries) => entries.reduce((total, e) => total + e.kcal, 0);

function drawLog(list, entries, describe) {
  list.replaceChildren(
    ...entries.map((entry, index) => {
      const item = element("li", "");
      const remove = element("button", "Remove");
      remove.type = "button";
      remove.className = "remove";
      remove.setAttribute("aria-label", `Remove ${entry.name}`);
      remove.addEventListener("click", () => {
        entries.splice(index, 1);
        save();
        draw();
      });
      item.append(element("span", describe(entry)), remove);
      return item;
    })
  );
}

function drawSummary() {
  const { profile } = state;
  $("need-profile").hidden = !!profile;
  $("summary").hidden = !profile;
  $("suggestions-section").hidden = true;
  if (!profile) return;

  const base = baseTarget(profile);
  const eaten = sum(today().food);
  const burned = sum(today().exercise);
  const target = base.target + burned;
  const remaining = target - eaten;

  $("eaten").textContent = eaten;
  $("burned").textContent = burned;
  $("target").textContent = target;
  $("remaining").textContent = Math.abs(remaining);
  $("remaining").classList.toggle("over", remaining < 0);
  $("remaining-label").textContent = remaining < 0 ? "kcal over" : "kcal left";
  $("target-note").textContent =
    `Target = ${base.target} base + ${burned} exercise. ` +
    `Estimated maintenance without exercise: ${base.maintenance} kcal.` +
    (base.raisedToMinimum ? ` The base was raised to the ${base.target} kcal safety minimum.` : "");

  if (remaining < 0) drawSuggestions(-remaining, profile.weight);
}

function drawSuggestions(over, weight) {
  $("suggestions-section").hidden = false;
  const liked = ACTIVITIES.filter((a) => !state.disliked.includes(a.name));
  const options = liked.map((a) => suggestion(a, weight, over)).sort((a, b) => a.minutes - b.minutes || b.burns - a.burns);

  $("suggestion-intro").textContent = !liked.length
    ? "Tick at least one activity below to get suggestions."
    : options.every((o) => o.capped)
      ? `You are ${over} kcal over. That is too much to burn off in one session, so don't try. A shorter activity still helps, and tomorrow is a new day.`
      : `You are ${over} kcal over. Pick any one of these:`;

  $("suggestions").replaceChildren(
    ...options.map((o) =>
      element(
        "li",
        o.capped
          ? `${o.name}: ${o.minutes} min covers ${o.burns} of ${over} kcal`
          : `${o.name}: ${o.minutes} min (about ${o.burns} kcal)`
      )
    )
  );
}

function drawExerciseHint() {
  const minutes = Number($("exercise-minutes").value);
  const activity = ACTIVITIES.find((a) => a.name === $("exercise-name").value);
  $("exercise-hint").textContent = !state.profile
    ? "Save your profile first. Calories burned depend on your weight."
    : minutes > 0
      ? `About ${exerciseBurn(activity.met, state.profile.weight, minutes)} kcal`
      : "";
}

function drawFoodList() {
  $("food-list").replaceChildren(
    ...allFoods().map((f) => {
      const option = element("option", "");
      option.value = f.name;
      option.label = `${f.kcal} kcal`;
      return option;
    })
  );
}

function draw() {
  $("date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  drawSummary();
  drawLog($("food-log"), today().food, (e) => `${e.name} × ${e.servings}: ${e.kcal} kcal`);
  drawLog($("exercise-log"), today().exercise, (e) => `${e.name}, ${e.minutes} min: ${e.kcal} kcal`);
  drawExerciseHint();
}

$("food-name").addEventListener("input", () => {
  const food = findFood($("food-name").value);
  if (food) $("food-kcal").value = food.kcal;
  else if ($("food-kcal").dataset.filled) $("food-kcal").value = "";
  $("food-kcal").dataset.filled = food ? "yes" : "";
});

$("food-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("food-name").value.trim();
  const servings = Number($("food-servings").value);
  const perServing = Number($("food-kcal").value);
  if (!name) return;

  // Remember new foods and changed calorie values for next time.
  const known = findFood(name);
  if (!known || known.kcal !== perServing) {
    state.customFoods = state.customFoods.filter((f) => f.name.toLowerCase() !== name.toLowerCase());
    state.customFoods.unshift({ name, kcal: perServing });
    drawFoodList();
  }

  today().food.push({ name, servings, kcal: Math.round(perServing * servings) });
  save();
  event.target.reset();
  draw();
});

$("exercise-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.profile) return drawExerciseHint();
  const activity = ACTIVITIES.find((a) => a.name === $("exercise-name").value);
  const minutes = Number($("exercise-minutes").value);
  today().exercise.push({ name: activity.name, minutes, kcal: exerciseBurn(activity.met, state.profile.weight, minutes) });
  save();
  $("exercise-minutes").value = "";
  draw();
});

$("exercise-minutes").addEventListener("input", drawExerciseHint);
$("exercise-name").addEventListener("change", drawExerciseHint);

$("profile-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  state.profile = {
    age: Number(data.get("age")),
    sex: data.get("sex"),
    height: Number(data.get("height")),
    weight: Number(data.get("weight")),
    goal: data.get("goal"),
  };
  save();
  $("profile-status").textContent = "Profile saved.";
  draw();
});

// One-time setup of the lists and the saved profile.
$("exercise-name").replaceChildren(...ACTIVITIES.map((a) => element("option", a.name)));

$("likes").replaceChildren(
  ...ACTIVITIES.map((a) => {
    const label = element("label", "");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !state.disliked.includes(a.name);
    box.addEventListener("change", () => {
      state.disliked = state.disliked.filter((n) => n !== a.name);
      if (!box.checked) state.disliked.push(a.name);
      save();
      draw();
    });
    label.append(box, ` ${a.name}`);
    return label;
  })
);

if (state.profile) {
  for (const [key, value] of Object.entries(state.profile)) {
    $("profile-form").elements[key].value = value;
  }
}

// Refresh when you return to the tab, in case the date has changed.
document.addEventListener("visibilitychange", () => !document.hidden && draw());

drawFoodList();
draw();
