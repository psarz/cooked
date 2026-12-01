import { memes, categories, filterMemes, shuffled, parseFavorites, collageItems, memeImage } from "./memes.mjs";

const $ = selector => document.querySelector(selector);
const storageKey = "cooked-stash-v1";
let favorites = new Set();
let category = "all";
let order = [...memes];
let currentMeme = null;
let exportItems = [];
let toastTimer;
let storageNotice = "";
let lastDialogTrigger = null;
const images = new Map(memes.map(meme => [meme.id, memeImage(meme)]));

function notify(message) {
  const toast = $("#toast");
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 4500);
}

try {
  favorites = parseFavorites(localStorage.getItem(storageKey));
} catch (error) {
  console.error("Could not read the saved stash.", error);
  storageNotice = "Couldn't load your stash. You can still save memes for this visit.";
}

function visibleMemes() {
  return filterMemes(order, category, $("#search").value, favorites);
}

function heartIcon() {
  return '<svg class="icon" aria-hidden="true"><use href="#i-heart"/></svg>';
}

function render() {
  const visible = visibleMemes();
  const wall = $("#meme-wall");
  wall.replaceChildren(...visible.map((meme, index) => {
    const card = document.createElement("article");
    card.className = "meme-card";
    card.style.setProperty("--tilt", `${index % 2 ? -1 : 1}deg`);
    const open = document.createElement("button");
    open.className = "meme-open";
    open.dataset.open = meme.id;
    open.setAttribute("aria-label", `Open meme: ${meme.title}`);
    const image = new Image(400, meme.height);
    image.src = images.get(meme.id);
    image.alt = `${meme.top} — ${meme.bottom}`;
    image.loading = index < 8 ? "eager" : "lazy";
    image.decoding = "async";
    open.append(image);
    open.addEventListener("click", () => openMeme(meme));
    const caption = document.createElement("div");
    caption.className = "card-caption";
    const tag = document.createElement("span");
    tag.textContent = `#${categories[meme.category].replaceAll(" ", "")}`;
    const save = document.createElement("button");
    save.className = "card-save";
    save.dataset.save = meme.id;
    save.setAttribute("aria-label", `${favorites.has(meme.id) ? "Unstash" : "Stash"}: ${meme.title}`);
    save.setAttribute("aria-pressed", String(favorites.has(meme.id)));
    save.innerHTML = heartIcon();
    save.addEventListener("click", () => toggleFavorite(meme));
    caption.append(tag, save);
    card.append(open, caption);
    return card;
  }));
  $("#stash-count").textContent = favorites.size;
  $("#total-count").textContent = memes.length;
  $("#results-count").textContent = `${String(visible.length).padStart(2, "0")} ${visible.length === 1 ? "piece" : "pieces"} of internet culture`;
  $("#empty-state").hidden = visible.length > 0;
  $(".wall-bottom").hidden = visible.length === 0;
  $("#empty-title").textContent = category === "saved" && !favorites.size ? "Your stash is a little too peaceful." : "No memes, just silence.";
  $("#empty-description").textContent = category === "saved" && !favorites.size
    ? "Tap the heart on a meme to keep it here. Your future self will understand."
    : "That mood hasn't made it to the wall. Try another search or category.";
  $("#collage-button").disabled = !favorites.size && !visible.length;
  document.querySelectorAll(".filter").forEach(button => {
    const active = button.dataset.category === category;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function toggleFavorite(meme) {
  const wasSaved = favorites.has(meme.id);
  if (wasSaved) favorites.delete(meme.id);
  else favorites.add(meme.id);
  let persisted = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch (error) {
    persisted = false;
    console.error("Could not persist the stash.", error);
  }
  const focusedId = document.activeElement?.dataset.save;
  render();
  if (focusedId) {
    const nextFocus = document.querySelector(`[data-save="${focusedId}"]`) ?? $(".filter.active");
    nextFocus?.focus({ preventScroll: true });
  }
  updatePreviewSave();
  notify(!persisted ? "Browser storage is unavailable. Stash changes last only for this visit." : wasSaved ? "Removed from your stash. No hard feelings." : "Stashed. Your taste is concerning. We love it.");
}

function updatePreviewSave() {
  if (!currentMeme) return;
  const saved = favorites.has(currentMeme.id);
  $("#preview-save").setAttribute("aria-pressed", String(saved));
  $("#preview-save span").textContent = saved ? "Stashed!" : "Stash this";
}

function selectCategory(next) {
  category = next;
  render();
}

function showDialog(dialog) {
  if (dialog.open) return;
  lastDialogTrigger = document.activeElement;
  dialog.showModal();
  document.body.style.overflow = "hidden";
}

function openMeme(meme, updateHash = true) {
  currentMeme = meme;
  const image = $("#preview-image");
  image.src = images.get(meme.id);
  image.alt = `${meme.top} — ${meme.bottom}`;
  image.width = 400;
  image.height = meme.height;
  $("#preview-title").textContent = meme.title;
  $("#preview-category").textContent = `THE COLLECTION / ${categories[meme.category].toUpperCase()}`;
  const url = new URL(location.href);
  url.hash = `meme=${meme.id}`;
  $("#share-url").value = url.href;
  updatePreviewSave();
  if (updateHash) history.replaceState(null, "", url);
  showDialog($("#meme-dialog"));
}

function closeDialog(dialog) {
  dialog.close();
}

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeDialog(dialog)));
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(dialog);
  });
  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
    if (dialog.id === "meme-dialog" && location.hash.startsWith("#meme=")) {
      history.replaceState(null, "", `${location.pathname}${location.search}#wall`);
    }
    const trigger = lastDialogTrigger?.isConnected
      ? lastDialogTrigger
      : document.querySelector(`[data-open="${currentMeme?.id}"]`) ?? $(".filter.active");
    trigger?.focus({ preventScroll: true });
  });
});

function shuffleWall() {
  order = shuffled(order);
  render();
  $("#wall").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  notify("Same internet. Fresh chaos.");
}

document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => selectCategory(button.dataset.category)));
$("#search").addEventListener("input", render);
["hero-shuffle", "bottom-shuffle"].forEach(id => $(`#${id}`).addEventListener("click", shuffleWall));
$("#saved-shortcut").addEventListener("click", () => {
  $("#search").value = "";
  selectCategory("saved");
  $("#wall").scrollIntoView();
});
$("#reset-button").addEventListener("click", () => {
  $("#search").value = "";
  selectCategory("all");
  $(".filter.active").focus({ preventScroll: true });
});
$("#about-button").addEventListener("click", () => showDialog($("#about-dialog")));
$("#preview-save").addEventListener("click", () => {
  if (currentMeme) toggleFavorite(currentMeme);
});
$("#share-url").addEventListener("click", event => event.target.select());
$("#share-button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("#share-url").value);
    notify("Link copied. Make it the group chat's problem.");
  } catch (error) {
    console.error("Could not copy the meme link.", error);
    $("#share-url").focus();
    $("#share-url").select();
    notify("Couldn't copy automatically. Copy the selected link below the buttons.");
  }
});

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The meme image could not be loaded for export."));
    image.src = src;
  });
}

function canvasBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Your browser could not create the PNG.")), "image/png");
  });
}

async function downloadCanvas(canvas, name) {
  const blob = await canvasBlob(canvas);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function exportWithFeedback(button, action) {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    await action();
    notify("PNG ready. Freshly cooked, just for you.");
  } catch (error) {
    console.error("Could not export the meme image.", error);
    notify("Couldn't create the image. Please try again or use a different browser.");
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
  }
}

$("#download-button").addEventListener("click", event => {
  const meme = currentMeme;
  if (!meme) return;
  exportWithFeedback(event.currentTarget, async () => {
    const image = await loadImage(images.get(meme.id));
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = meme.height * 3;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    await downloadCanvas(canvas, `cooked-${meme.id}.png`);
  });
});

$("#collage-button").addEventListener("click", () => {
  exportItems = collageItems(memes, favorites, visibleMemes());
  if (!exportItems.length) {
    notify("Find a few memes first. Even chaos needs ingredients.");
    return;
  }
  $("#collage-description").textContent = favorites.size
    ? `${exportItems.length} stashed meme${exportItems.length === 1 ? "" : "s"}, one beautifully questionable collage. Change your stash to change the selection.`
    : `The first ${exportItems.length} memes from this view. Want your own mix? Heart your favorites first.`;
  $("#collage-preview").replaceChildren(...exportItems.map(meme => {
    const image = new Image();
    image.src = images.get(meme.id);
    image.alt = meme.title;
    return image;
  }));
  showDialog($("#collage-dialog"));
});

$("#export-button").addEventListener("click", event => {
  const selection = [...exportItems];
  exportWithFeedback(event.currentTarget, async () => {
    const loaded = await Promise.all(selection.map(meme => loadImage(images.get(meme.id))));
    const columns = Math.min(selection.length, 3);
    const cellWidth = 400;
    const gap = 20;
    const padding = 35;
    const rowHeights = [];
    selection.forEach((meme, i) => {
      const row = Math.floor(i / columns);
      rowHeights[row] = Math.max(rowHeights[row] ?? 0, meme.height);
    });
    const canvas = document.createElement("canvas");
    canvas.width = columns * cellWidth + (columns - 1) * gap + padding * 2;
    canvas.height = 140 + rowHeights.reduce((sum, height) => sum + height + gap, 0) + padding;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable.");
    context.fillStyle = "#f6f3eb";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#24241f";
    context.font = "bold 46px Arial";
    context.fillText("cooked.", padding, 68);
    context.font = "16px monospace";
    context.fillText("a little too online. / my personal chaos", padding, 105);
    let y = 140;
    loaded.forEach((image, i) => {
      if (i > 0 && i % columns === 0) y += rowHeights[Math.floor(i / columns) - 1] + gap;
      const x = padding + (i % columns) * (cellWidth + gap);
      context.drawImage(image, x, y, cellWidth, selection[i].height);
      context.strokeStyle = "#24241f";
      context.lineWidth = 2;
      context.strokeRect(x, y, cellWidth, selection[i].height);
    });
    await downloadCanvas(canvas, "my-cooked-collage.png");
  });
});

function handleDeepLink() {
  if (!location.hash.startsWith("#meme=")) return;
  const id = location.hash.slice(6);
  const meme = memes.find(item => item.id === id);
  if (meme) openMeme(meme, false);
  else notify("That meme isn't on this wall. Explore the collection instead.");
}

window.addEventListener("hashchange", handleDeepLink);
render();
handleDeepLink();
if (storageNotice) notify(storageNotice);
