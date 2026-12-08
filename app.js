"use strict";

const { supabaseUrl, supabaseKey } = window.ARBOL_CONFIG;
const preview = !supabaseUrl && !supabaseKey;
const publicKey = supabaseKey.startsWith("sb_publishable_");
const demoStorageKey = "arbol-de-cartas:v1";
const legacyColors = new Map([
  ["rojo", "#ad3e47"],
  ["dorado", "#c79243"],
  ["verde", "#437a63"],
]);
const hexColor = /^#[0-9a-f]{6}$/i;
const positions = [[50, 28], [59, 43], [41, 48], [64, 62], [33, 70], [51, 77],
  [45, 37], [51, 56], [36, 59], [43, 67], [59, 70], [68, 77]];
const pageSize = positions.length;
const lightRows = [
  [22, 47, 53, 3], [31, 45, 55, 5], [40, 40, 60, 7], [49, 36, 64, 8],
  [58, 32, 68, 9], [66, 28, 72, 10], [74, 25, 75, 10], [81, 30, 70, 9],
];
const lightColors = ["#f5b45e", "#ffe39c", "#ffc879", "#ffeec2", "#df7361"];
const examples = [
  { alias: "Lucía", color: "rojo", mensaje: "Deseo que este año volvamos a sentarnos todos a la misma mesa. ¡Guarden un puesto para mí!" },
  { alias: "Nico", color: "dorado", mensaje: "Gracias a quienes se quedaron un rato más cuando más lo necesitaba. Ojalá esta Navidad les devuelva un poco de esa alegría." },
  { alias: "Anónimo", color: "verde", mensaje: "Este diciembre quiero aprender a hacer buñuelos con mi abuela y apuntar la receta antes de que vuelva a decir «eso es al ojo»." },
  { alias: "Vale", color: "rojo", mensaje: "Si estás leyendo esto, te deseo una noche tranquila y un desayuno de sobras deliciosas mañana." },
  { alias: "Sol", color: "dorado", mensaje: "Mi deseo es volver a mirar el cielo desde el patio, como cuando era pequeña y creía que todas las estrellas se podían contar." },
  { alias: "Dani", color: "verde", mensaje: "Por las amistades que empezaron este año, y por esos planes que todavía tenemos pendientes. ¡Feliz Navidad!" },
];

const composeDialog = document.querySelector("#compose-dialog");
const readDialog = document.querySelector("#read-dialog");
const form = document.querySelector("#letter-form");
const messageInput = document.querySelector("#message");
const colorInput = document.querySelector("#letter-color");
const colorPreview = document.querySelector("#color-preview");
const swatches = document.querySelectorAll(".color-swatch");
const formStatus = document.querySelector("#form-status");
const archiveStatus = document.querySelector("#archive-status");
const loadButton = document.querySelector("#load-letters");
const submitButton = document.querySelector("#submit-letter");
const ornaments = document.querySelector("#ornaments");
const letterList = document.querySelector("#letter-list");
const count = document.querySelector("#visible-count");
const note = document.querySelector("#notification");
const motionToggle = document.querySelector("#motion-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const treePages = document.querySelector("#tree-pages");
const treePrevious = document.querySelector("#tree-previous");
const treeNext = document.querySelector("#tree-next");
const loadedLetters = [];
let cursor = null;
let treePage = 0;
let hasMoreLetters = false;
let loading = false;
let sending = false;
let notificationTimer;

function buildWinterScene() {
  const lights = document.createDocumentFragment();
  for (const [y, left, right, total] of lightRows) {
    for (let index = 0; index < total; index++) {
      const light = document.createElement("span");
      light.className = "tree-light";
      light.style.setProperty("--x", left + (right - left) * index / (total - 1) + "%");
      light.style.setProperty("--y", y + Math.sin(index * 1.75 + y) * 1.8 + "%");
      light.style.setProperty("--size", 2 + (index % 4) * .55 + "px");
      light.style.setProperty("--light", lightColors[(index + y) % lightColors.length]);
      light.style.setProperty("--time", 2.3 + (index % 6) * .51 + "s");
      light.style.setProperty("--delay", -(y * .29 + index * .68) + "s");
      lights.append(light);
    }
  }
  document.querySelector("#tree-lights").append(lights);

  const snow = document.createDocumentFragment();
  for (let index = 0; index < 72; index++) {
    const flake = document.createElement("span");
    const near = index % 7 === 0;
    const duration = near ? 9 + Math.random() * 9 : 15 + Math.random() * 13;
    const drift = (Math.random() - .5) * 60;
    flake.className = near ? "snowflake near" : "snowflake";
    flake.style.setProperty("--x", Math.random() * 100 + "%");
    flake.style.setProperty("--size", (near ? 3.5 : 1) + Math.random() * 2.3 + "px");
    flake.style.setProperty("--opacity", .24 + Math.random() * (near ? .47 : .56));
    flake.style.setProperty("--time", duration + "s");
    flake.style.setProperty("--delay", -Math.random() * duration + "s");
    flake.style.setProperty("--rest", Math.random() * 100 + "cqh");
    flake.style.setProperty("--drift", drift + "px");
    flake.style.setProperty("--end", drift * 1.7 + "px");
    snow.append(flake);
  }
  document.querySelector("#snow").append(snow);
}

function setMotion(mode) {
  document.documentElement.dataset.motion = mode;
  document.querySelector("#motion-label").textContent =
    mode === "on" ? "Pausar animaciones" : "Activar animaciones";
}

function demoLetters() {
  const stored = localStorage.getItem(demoStorageKey);
  return stored ? JSON.parse(stored) : [];
}

function endpoint() {
  const url = new URL(supabaseUrl);
  if (!publicKey || url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co") ||
      url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Configuración pública de Supabase inválida.");
  }
  return new URL("/rest/v1/cartas", url);
}

async function request(url, options = {}) {
  const result = await fetch(url, {
    ...options,
    headers: { apikey: supabaseKey, ...options.headers },
    signal: AbortSignal.timeout(12000),
  });
  if (!result.ok) throw new Error("Respuesta de Supabase: " + result.status);
  return result;
}

async function letterPage() {
  if (preview) {
    return [...demoLetters().reverse(), ...examples]
      .slice(loadedLetters.length, loadedLetters.length + pageSize + 1);
  }
  const url = endpoint();
  url.search = new URLSearchParams({
    select: "id,alias,mensaje,color,creada_en",
    order: "creada_en.desc,id.desc",
    limit: String(pageSize + 1),
  });
  if (cursor) {
    url.searchParams.set("or", "(creada_en.lt." + cursor.creada_en +
      ",and(creada_en.eq." + cursor.creada_en + ",id.lt." + cursor.id + "))");
  }
  const result = await request(url);
  return result.json();
}

function applyEnvelopeColor(element, color) {
  const hex = hexColor.test(color) ? color : legacyColors.get(color) ?? legacyColors.get("rojo");
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  const brightness = (red * 299 + green * 587 + blue * 114) / 1000;
  element.style.setProperty("--mail", hex);
  element.style.setProperty("--seal", brightness >= 155 ? "#3d2b2a" : "#fff1d0");
}

function updateColorSelection() {
  applyEnvelopeColor(colorPreview, colorInput.value);
  swatches.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.color === colorInput.value));
  });
}

function readLetter(letter) {
  applyEnvelopeColor(readDialog, letter.color);
  document.querySelector("#read-message").textContent = letter.mensaje;
  document.querySelector("#read-alias").textContent = "— " + (letter.alias || "Anónimo");
  readDialog.showModal();
}

function newOrnament(letter, index) {
  const [x, y] = positions[index];
  const ornament = document.createElement("button");
  ornament.type = "button";
  ornament.className = "ornament mail-colors";
  applyEnvelopeColor(ornament, letter.color);
  ornament.setAttribute("aria-label", "Abrir carta de " + (letter.alias || "Anónimo"));
  ornament.style.setProperty("--x", x + "%");
  ornament.style.setProperty("--y", y + "%");
  ornament.style.setProperty("--tilt", (index % 2 ? 1 : -1) * (3 + index % 4) + "deg");
  ornament.style.setProperty("--time", 2.7 + (index % 5) * .37 + "s");
  ornament.style.setProperty("--delay", -index * .42 + "s");
  ornament.style.setProperty("--entry", index * .045 + "s");
  ornament.innerHTML = '<span class="mail-hanger" aria-hidden="true"><span class="mail-face"><span class="mail-seal">✦</span></span></span>';
  ornament.addEventListener("click", () => readLetter(letter));
  return ornament;
}

function newCard(letter) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "letter-card";
  const color = document.createElement("span");
  color.className = "color-dot";
  applyEnvelopeColor(color, letter.color);
  color.setAttribute("aria-hidden", "true");
  const alias = document.createElement("span");
  alias.className = "card-name";
  alias.textContent = letter.alias || "Anónimo";
  const excerpt = document.createElement("span");
  excerpt.className = "excerpt";
  excerpt.textContent = letter.mensaje;
  button.append(color, alias, excerpt);
  button.addEventListener("click", () => readLetter(letter));
  item.append(button);
  return item;
}

function updateTreeControls() {
  const end = (treePage + 1) * pageSize;
  treePages.hidden = !hasMoreLetters && loadedLetters.length <= pageSize;
  treePrevious.disabled = treePage === 0;
  treeNext.disabled = end >= loadedLetters.length && (loading || !hasMoreLetters);
}

function renderTree() {
  const start = treePage * pageSize;
  const letters = loadedLetters.slice(start, start + pageSize);
  ornaments.replaceChildren(...letters.map(newOrnament));
  document.querySelector("#tree-range").textContent =
    letters.length === 1 ? "Sobre " + (start + 1) : "Sobres " + (start + 1) + "–" + (start + letters.length);
  updateTreeControls();
}

async function changeTreePage(direction) {
  const target = treePage + direction;
  const first = target * pageSize;
  if (target < 0) return;
  if (first >= loadedLetters.length && hasMoreLetters && !loading) {
    await loadMore();
    if (first >= loadedLetters.length && hasMoreLetters) {
      notify("No pudimos cargar más sobres. Inténtalo de nuevo.");
    }
  }
  if (first >= loadedLetters.length) return;
  treePage = target;
  renderTree();
  const button = direction < 0 ? treePrevious : treeNext;
  const otherButton = direction < 0 ? treeNext : treePrevious;
  (button.disabled ? otherButton : button).focus();
}

async function loadMore() {
  if (loading) return;
  loading = true;
  const requestedFromButton = document.activeElement === loadButton;
  loadButton.disabled = true;
  updateTreeControls();
  archiveStatus.textContent = "Buscando cartas…";
  try {
    const page = await letterPage();
    const letters = page.slice(0, pageSize);
    const firstLoad = loadedLetters.length === 0;
    loadedLetters.push(...letters);
    letterList.append(...letters.map(newCard));
    const shown = loadedLetters.length;
    hasMoreLetters = page.length > pageSize;
    if (letters.length) cursor = letters.at(-1);
    if (firstLoad) renderTree();
    count.hidden = shown === 0;
    count.textContent = shown === 1 ? "1 carta visible" : shown + " cartas visibles";
    archiveStatus.textContent = shown ? "" : "El árbol está esperando su primera carta.";
    loadButton.hidden = !hasMoreLetters;
    loadButton.textContent = "Ver más cartas";
    if (requestedFromButton && letters.length) {
      letterList.children[shown - letters.length].firstElementChild.focus();
    }
  } catch {
    archiveStatus.textContent = "No pudimos cargar las cartas. Inténtalo de nuevo.";
    loadButton.textContent = "Reintentar";
    loadButton.hidden = false;
  } finally {
    loading = false;
    loadButton.disabled = false;
    updateTreeControls();
  }
}

function updateCharacterCount() {
  document.querySelector("#character-count").textContent = messageInput.value.length + " / 600";
}

function notify(message) {
  clearTimeout(notificationTimer);
  note.textContent = message;
  notificationTimer = setTimeout(() => { note.textContent = ""; }, 7000);
}

async function sendLetter(event) {
  event.preventDefault();
  if (sending) return;
  const data = new FormData(form);
  const letter = {
    alias: data.get("alias").trim(),
    mensaje: data.get("message").trim(),
    color: data.get("color"),
  };
  if (letter.mensaje.length < 5 || letter.mensaje.length > 600 ||
      letter.alias.length > 30 || !hexColor.test(letter.color)) {
    formStatus.textContent = "Escribe un mensaje de 5 a 600 caracteres y elige un color.";
    return;
  }
  sending = true;
  submitButton.disabled = true;
  formStatus.textContent = "";
  try {
    if (preview) {
      localStorage.setItem(demoStorageKey, JSON.stringify([...demoLetters(), letter]));
      loadedLetters.length = 0;
      cursor = null;
      treePage = 0;
      hasMoreLetters = false;
      letterList.replaceChildren();
      await loadMore();
    } else {
      await request(endpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(letter),
      });
    }
    form.reset();
    updateCharacterCount();
    updateColorSelection();
    composeDialog.close();
    notify(preview
      ? "Tu carta de prueba ya está en el árbol."
      : "Recibimos tu carta. Aparecerá en el árbol cuando se apruebe.");
  } catch {
    formStatus.textContent = preview
      ? "El navegador no pudo guardar tu carta de prueba."
      : "No pudimos confirmar el envío. Tu texto sigue aquí.";
  } finally {
    sending = false;
    submitButton.disabled = false;
  }
}

if (preview) {
  document.querySelector("#preview-note").hidden = false;
  document.querySelector("#public-note").textContent =
    "Estás en modo prueba. Tu carta será visible solo en este navegador.";
}

document.querySelector("#write-letter").addEventListener("click", () => {
  formStatus.textContent = "";
  composeDialog.showModal();
});
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    if (!sending) button.closest("dialog").close();
  });
});
composeDialog.addEventListener("cancel", event => {
  if (sending) event.preventDefault();
});
messageInput.addEventListener("input", updateCharacterCount);
colorInput.addEventListener("input", updateColorSelection);
colorInput.addEventListener("change", updateColorSelection);
swatches.forEach(button => {
  button.style.setProperty("--swatch", button.dataset.color);
  button.addEventListener("click", () => {
    colorInput.value = button.dataset.color;
    updateColorSelection();
  });
});
updateColorSelection();
form.addEventListener("submit", sendLetter);
loadButton.addEventListener("click", loadMore);
treePrevious.addEventListener("click", () => changeTreePage(-1));
treeNext.addEventListener("click", () => changeTreePage(1));
motionToggle.addEventListener("click", () => {
  setMotion(document.documentElement.dataset.motion === "on" ? "paused" : "on");
});
reducedMotion.addEventListener("change", event => setMotion(event.matches ? "off" : "on"));
buildWinterScene();
setMotion(reducedMotion.matches ? "off" : "on");
motionToggle.hidden = false;
loadMore();
