"use strict";

// Used only if your model returns numbers (0, 1, 2) instead of names.
// This assumes alphabetical label encoding. Change it if you encoded differently.
const CLASS_NAMES = ["Entire home/apt", "Private room", "Shared room"];
const ICONS = { "Entire home/apt": "🏠", "Private room": "🛏️", "Shared room": "👥" };

// [neighbourhood, borough, latitude, longitude] (approximate centres)
const PLACES = [
  ["Harlem", "Manhattan", 40.8116, -73.9465],
  ["Upper West Side", "Manhattan", 40.7870, -73.9754],
  ["Midtown", "Manhattan", 40.7549, -73.9840],
  ["East Village", "Manhattan", 40.7265, -73.9815],
  ["Financial District", "Manhattan", 40.7075, -74.0113],
  ["Williamsburg", "Brooklyn", 40.7081, -73.9571],
  ["Bedford-Stuyvesant", "Brooklyn", 40.6872, -73.9418],
  ["Bushwick", "Brooklyn", 40.6944, -73.9213],
  ["Park Slope", "Brooklyn", 40.6710, -73.9814],
  ["Flatbush", "Brooklyn", 40.6410, -73.9590],
  ["Astoria", "Queens", 40.7644, -73.9235],
  ["Flushing", "Queens", 40.7675, -73.8331],
  ["Jamaica", "Queens", 40.7027, -73.7890],
  ["Fordham", "Bronx", 40.8615, -73.8904],
  ["Mott Haven", "Bronx", 40.8091, -73.9229],
  ["St. George", "Staten Island", 40.6437, -74.0736],
  ["Tottenville", "Staten Island", 40.5128, -74.2515]
];

const $ = (id) => document.getElementById(id);
const form = $("form");
const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

/* ---------- Map ---------- */
const project = (lat, lon) => ({
  x: 20 + ((lon + 74.27) / 0.55) * 360,
  y: 20 + ((40.90 - lat) / 0.41) * 260
});

function buildMap() {
  const map = $("map");
  [["MANHATTAN", 40.80, -74.09], ["BRONX", 40.885, -73.86], ["QUEENS", 40.735, -73.82],
   ["BROOKLYN", 40.615, -73.93], ["STATEN ISLAND", 40.575, -74.20]].forEach(([name, lat, lon]) => {
    const p = project(lat, lon);
    const t = svgEl("text", { x: p.x, y: p.y, class: "borough", "text-anchor": "middle" });
    t.textContent = name;
    map.appendChild(t);
  });

  PLACES.forEach((place) => {
    const [name, borough, lat, lon] = place;
    const p = project(lat, lon);
    const g = svgEl("g", { class: "pin", tabindex: "0", role: "button", "aria-label": `${name}, ${borough}` });
    g.dataset.name = name;
    const title = svgEl("title", {});
    title.textContent = `${name}, ${borough}`;
    g.append(title, svgEl("circle", { cx: p.x, cy: p.y, r: 5 }));
    g.addEventListener("click", () => selectPlace(place));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPlace(place); }
    });
    map.appendChild(g);

    const option = document.createElement("option");
    option.value = name;
    $("places").appendChild(option);
  });
}

function highlight(name) {
  document.querySelector(".pulse-ring")?.remove();
  document.querySelectorAll(".pin").forEach((pin) => {
    const active = pin.dataset.name === name;
    pin.classList.toggle("active", active);
    if (active) {
      const c = pin.querySelector("circle");
      pin.appendChild(svgEl("circle", { class: "pulse-ring", cx: c.getAttribute("cx"), cy: c.getAttribute("cy"), r: 7 }));
    }
  });
  $("mapLabel").textContent = `${name || "Custom place"}, ${$("neighbourhood_group").value}`;
}

function selectPlace([name, borough, lat, lon]) {
  $("neighbourhood").value = name;
  $("neighbourhood_group").value = borough;
  $("latitude").value = lat;
  $("longitude").value = lon;
  ["neighbourhood", "latitude", "longitude"].forEach((id) => clearError($(id)));
  highlight(name);
}

$("neighbourhood").addEventListener("input", (e) => {
  const match = PLACES.find((p) => p[0].toLowerCase() === e.target.value.trim().toLowerCase());
  if (match) selectPlace(match);
  else highlight(e.target.value.trim());
});
$("neighbourhood_group").addEventListener("change", () => highlight($("neighbourhood").value.trim()));

/* ---------- Sliders ---------- */
function buildSliders() {
  document.querySelectorAll(".field").forEach((field) => {
    const [min, max, step] = field.dataset.range.split(",");
    const input = field.querySelector("input");
    const range = document.createElement("input");
    range.type = "range";
    Object.assign(range, { min, max, step });
    range.value = input.value;
    range.setAttribute("aria-label", field.querySelector("label").textContent + " slider");
    range.addEventListener("input", () => { input.value = range.value; clearError(input); });
    input.addEventListener("input", () => { if (input.value !== "") range.value = input.value; });
    field.appendChild(range);
  });
}

/* ---------- Validation (mirrors your Pydantic model) ---------- */
const RULES = {
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
  price: { above: 0 },
  minimum_nights: { min: 1, max: 365, int: true },
  number_of_reviews: { min: 0, int: true },
  reviews_per_month: { min: 0 },
  calculated_host_listings_count: { min: 0, int: true },
  availability_365: { min: 0, max: 365, int: true }
};

function clearError(input) {
  input.classList.remove("invalid");
  input.parentElement.querySelector(".error-msg")?.remove();
}

function showFieldError(input, message) {
  clearError(input);
  void input.offsetWidth; // restart the shake animation
  input.classList.add("invalid");
  const span = document.createElement("span");
  span.className = "error-msg";
  span.textContent = message;
  input.after(span);
}

function readForm() {
  const data = {};
  let firstBad = null;
  const fail = (input, msg) => { showFieldError(input, msg); firstBad = firstBad || input; };

  Object.entries(RULES).forEach(([name, r]) => {
    const input = $(name);
    clearError(input);
    const value = Number(input.value);
    if (input.value.trim() === "" || !Number.isFinite(value)) return fail(input, "Enter a number");
    if (r.int && !Number.isInteger(value)) return fail(input, "Whole numbers only");
    if (r.above !== undefined && value <= r.above) return fail(input, `Must be more than ${r.above}`);
    if (r.min !== undefined && value < r.min) return fail(input, `Minimum is ${r.min}`);
    if (r.max !== undefined && value > r.max) return fail(input, `Maximum is ${r.max}`);
    data[name] = value;
  });

  ["neighbourhood_group", "neighbourhood"].forEach((name) => {
    const input = $(name);
    clearError(input);
    data[name] = input.value.trim();
    if (!data[name]) fail(input, "Required");
  });

  if (firstBad) { firstBad.focus(); return null; }
  return data;
}

/* ---------- API ---------- */
const apiBase = () => $("apiUrl").value.trim().replace(/\/+$/, "");

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(apiBase() + path, { ...options, signal: controller.signal });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = Array.isArray(body?.detail)
        ? body.detail.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join("; ")
        : body?.detail;
      throw new Error(detail || `Server error ${res.status}. Check the uvicorn terminal.`);
    }
    if (!body) throw new Error("The server did not return JSON. Check the API address.");
    return body;
  } catch (err) {
    console.error("API REQUEST ERROR:", err);

    if (err.name === "AbortError") {
        throw new Error("Request timed out. Render may be sleeping or overloaded.");
    }

    if (err instanceof TypeError) {
        throw new Error(
            "Network/CORS error. Check API URL, Render status and browser console."
        );
    }

    throw err;
  } finally {
      clearTimeout(timer);
  }
}

async function checkStatus() {
  const box = $("status");
  try {
    await request("/");
    box.className = "status online";
    $("statusText").textContent = "API online";
  } catch {
    box.className = "status offline";
    $("statusText").textContent = "API offline";
  }
}

/* ---------- Results ---------- */
function show(id) {
  ["empty", "output", "error"].forEach((s) => { $(s).hidden = s !== id; });
}

const className = (label) => (typeof label === "number" ? CLASS_NAMES[label] || `Class ${label}` : String(label));

function countUp(el, target) {
  const start = performance.now();
  const id = (countUp.id = (countUp.id || 0) + 1);
  function tick(now) {
    if (id !== countUp.id) return;
    const t = Math.max(0, Math.min((now - start) / 1100, 1));
    el.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(1) + "%";
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function render(result, input) {
  const probs = result.Probability;
  if (!Array.isArray(probs) || result.Predicted_room_type === undefined) {
    throw new Error("Unexpected response from the API.");
  }
  const classes = Array.isArray(result.Classes) ? result.Classes : probs.map((_, i) => i);
  const predicted = result.Predicted_room_type;
  let index = classes.indexOf(predicted);
  if (index < 0) index = probs.indexOf(Math.max(...probs));

  const name = className(predicted);
  const percent = probs[index] * 100;

  show("output");
  $("roomType").textContent = name;
  $("roomIcon").textContent = ICONS[name] || "🏠";
  countUp($("percent"), percent);

  const bars = $("bars");
  bars.replaceChildren();
  const fills = probs.map((p, i) => {
    const bar = document.createElement("div");
    bar.className = "bar";
    const head = document.createElement("div");
    head.className = "bar-head";
    const label = document.createElement("span");
    label.textContent = className(classes[i]);
    const value = document.createElement("span");
    value.textContent = (p * 100).toFixed(1) + "%";
    head.append(label, value);
    const track = document.createElement("div");
    track.className = "track";
    const fill = document.createElement("div");
    fill.className = "fill";
    track.appendChild(fill);
    bar.append(head, track);
    bars.appendChild(bar);
    return [fill, p];
  });

  const ring = $("ring");
  ring.style.strokeDashoffset = 326.73;
  void ring.getBoundingClientRect(); // apply the start state before animating
  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = 326.73 * (1 - probs[index]);
    fills.forEach(([fill, p]) => { fill.style.width = p * 100 + "%"; });
  });

  const li = document.createElement("li");
  const again = document.createElement("button");
  again.type = "button";
  again.textContent = `${input.neighbourhood} · $${input.price} → ${name} (${percent.toFixed(1)}%)`;
  again.addEventListener("click", () => { fillForm(input); form.requestSubmit(); });
  li.appendChild(again);
  $("historyList").prepend(li);
  while ($("historyList").children.length > 5) $("historyList").lastChild.remove();
  $("history").hidden = false;

  clearChart();
  $("whatif").hidden = false;
  celebrate();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = readForm();
  if (!data) return;

  const button = $("submitBtn");
  button.disabled = true;
  button.classList.add("loading");
  try {
    const result = await request("/Predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    render(result, data);
  } catch (err) {
    $("errorText").textContent = err.message;
    $("whatif").hidden = true;
    show("error");
  } finally {
    button.disabled = false;
    button.classList.remove("loading");
    checkStatus();
    if (window.innerWidth <= 820) $("result").scrollIntoView({ behavior: "smooth" });
  }
});

$("resetBtn").addEventListener("click", () => {
  const api = $("apiUrl").value;
  form.reset();
  $("apiUrl").value = api;
  document.querySelectorAll("#form input").forEach((i) => { if (i.type !== "range") clearError(i); });
  document.querySelectorAll(".field").forEach((f) => {
    const [input, range] = f.querySelectorAll("input");
    range.value = input.value;
  });
  highlight($("neighbourhood").value);
  clearChart();
  $("whatif").hidden = true;
  show("empty");
});

$("apiUrl").addEventListener("change", checkStatus);

buildMap();
buildSliders();
highlight("Williamsburg");
checkStatus();

/* ---------- Fill the form ---------- */
function fillForm(data) {
  Object.entries(data).forEach(([key, value]) => {
    const input = $(key);
    input.value = value;
    clearError(input);
    const range = input.parentElement.querySelector('input[type="range"]');
    if (range) range.value = value;
  });
  highlight(data.neighbourhood);
  clearChart();
}

/* ---------- Example listings ---------- */
const PRESETS = {
  budget: ["Bushwick", 45, 2, 40, 1.8, 1, 120],
  family: ["Park Slope", 220, 4, 18, 0.7, 1, 90],
  luxury: ["Midtown", 650, 3, 8, 0.4, 12, 300]
};
const KEYS = ["price", "minimum_nights", "number_of_reviews", "reviews_per_month",
  "calculated_host_listings_count", "availability_365"];
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const [name, ...values] = PRESETS[chip.dataset.preset] ||
      [PLACES[random(0, PLACES.length - 1)][0], random(30, 500), random(1, 14),
       random(0, 200), random(0, 60) / 10, random(1, 10), random(0, 365)];
    selectPlace(PLACES.find((p) => p[0] === name));
    fillForm({ neighbourhood: name, ...Object.fromEntries(KEYS.map((k, i) => [k, values[i]])) });
  });
});

/* ---------- Click anywhere on the map ---------- */
$("map").addEventListener("click", (e) => {
  if (e.target.closest(".pin")) return;
  const point = new DOMPoint(e.clientX, e.clientY).matrixTransform($("map").getScreenCTM().inverse());
  const lon = Math.max(-74.26, Math.min(-73.70, ((point.x - 20) / 360) * 0.55 - 74.27));
  const lat = Math.max(40.49, Math.min(40.91, 40.90 - ((point.y - 20) / 260) * 0.41));
  const distance = (p) => Math.hypot(p[2] - lat, (p[3] - lon) * 0.76);
  const nearest = PLACES.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  selectPlace(nearest);
  $("latitude").value = lat.toFixed(4);
  $("longitude").value = lon.toFixed(4);
  $("mapLabel").textContent = `Custom point, nearest: ${nearest[0]}`;
  clearChart();
});

/* ---------- What-if price chart (real calls to your model) ---------- */
const PRICES = [40, 75, 100, 150, 200, 300, 500, 800];
const COLORS = ["#ff5c8a", "#7c6cff", "#14b89c", "#f5b942"];
let chartRun = 0;

function clearChart() {
  chartRun++; // ignore any reply that is still on its way
  $("chart").replaceChildren();
  $("chartInfo").textContent = "";
  $("whatifBtn").disabled = false;
}


$("whatifBtn").addEventListener("click", async () => {
  const data = readForm();
  if (!data) return;

  clearChart();

  const run = chartRun;
  $("whatifBtn").disabled = true;
  $("chartInfo").textContent = "Asking your model about 8 prices...";

  try {
    const results = [];

    // Sequential requests: one API call at a time.
    for (const price of PRICES) {
      if (run !== chartRun) return;

      const result = await request("/Predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...data,
          price: price
        })
      });

      results.push(result);

      $("chartInfo").textContent =
        `Analysing price ${results.length}/8...`;
    }

    if (run === chartRun) {
      drawChart(results);
    }

  } catch (err) {
    if (run === chartRun) {
      $("chartInfo").textContent = err.message;
    }

  } finally {
    if (run === chartRun) {
      $("whatifBtn").disabled = false;
    }
  }
});


function drawChart(results) {
  const classes = results[0].Classes || results[0].Probability.map((_, i) => i);
  const svg = svgEl("svg", { viewBox: "0 0 330 170", role: "img", "aria-label": "Probability by price" });
  const x = (i) => 34 + i * (276 / (PRICES.length - 1));
  const y = (p) => 140 - p * 125;

  [0, 0.5, 1].forEach((p) => {
    svg.appendChild(svgEl("line", { x1: 34, x2: 310, y1: y(p), y2: y(p), class: "gridline" }));
    const t = svgEl("text", { x: 28, y: y(p) + 3, "text-anchor": "end" });
    t.textContent = p * 100 + "%";
    svg.appendChild(t);
  });

  classes.forEach((_, c) => {
    const points = results.map((r, i) => `${x(i)},${y(r.Probability[c])}`).join(" ");
    svg.appendChild(svgEl("polyline", { points, class: "series", stroke: COLORS[c % 4], pathLength: 1 }));
  });

  const legend = document.createElement("div");
  legend.className = "legend";
  classes.forEach((label, c) => {
    const item = document.createElement("span");
    item.textContent = "● " + className(label);
    item.style.color = COLORS[c % 4];
    legend.appendChild(item);
  });

  const describe = (i) => {
    $("chartInfo").textContent = `At $${PRICES[i]}: ` +
      classes.map((label, c) => `${className(label)} ${(results[i].Probability[c] * 100).toFixed(0)}%`).join(", ");
  };

  PRICES.forEach((price, i) => {
    const t = svgEl("text", { x: x(i), y: 158, "text-anchor": "middle" });
    t.textContent = "$" + price;
    const hit = svgEl("rect", { x: x(i) - 19, y: 10, width: 38, height: 135, class: "hit", tabindex: 0 });
    ["pointerenter", "click", "focus"].forEach((type) => hit.addEventListener(type, () => describe(i)));
    svg.append(t, hit);
  });

  $("chart").replaceChildren(svg, legend);
  $("chartInfo").textContent = "Hover or tap a price to see the numbers.";
}

form.addEventListener("input", clearChart);

/* ---------- Theme ---------- */
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch { /* storage blocked */ }
}
try { setTheme(localStorage.getItem("theme") || "dark"); } catch { /* keep dark */ }
$("themeBtn").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
});

/* ---------- Mouse effects ---------- */
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - box.left}px`);
    card.style.setProperty("--my", `${e.clientY - box.top}px`);
  });
});

document.addEventListener("pointerdown", (e) => {
  const button = e.target.closest(".btn, .chip");
  if (!button || calm) return;
  const box = button.getBoundingClientRect();
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.left = `${e.clientX - box.left}px`;
  ripple.style.top = `${e.clientY - box.top}px`;
  button.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
});

/* ---------- Confetti ---------- */
let confettiFrame = 0;
function celebrate() {
  if (calm) return;
  cancelAnimationFrame(confettiFrame);
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const box = $("result").getBoundingClientRect();
  const bits = Array.from({ length: 90 }, () => ({
    x: box.left + box.width / 2, y: Math.max(box.top + 90, 90),
    vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 9 - 2,
    color: COLORS[random(0, 3)]
  }));
  let frames = 0;
  (function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (++frames > 90) return;
    bits.forEach((b) => {
      b.vy += 0.28;
      b.x += b.vx;
      b.y += b.vy;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, 7, 5);
    });
    confettiFrame = requestAnimationFrame(tick);
  })();
}
