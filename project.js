const clips = {
  genie: [
    ["bottle", "Holding a bottle", "Left wrist", 1,
      "Genie Envisioner loses the bottle as the arm pulls back. DreamTamer keeps it between the fingers."],
    ["static-input", "Holding still", "Head", 0,
      "Both arms barely move. The tabletop drifts out of view with Genie Envisioner while DreamTamer keeps it in place."],
    ["fold-shorts-290123862", "Folding shorts", "Head", 0,
      "DreamTamer follows the arm’s retraction more closely. Fine folds in the fabric remain hard to reproduce."]
  ],
  dreamdojo: [
    ["dreamdojo-three-cases", "Lowering a cup", "Task 410", 0,
      "DreamDojo raises the gripper early. DreamTamer tilts the cup toward the glass. The full video also shows tasks 372 and 367."],
    ["tea-bag", "Lifting a tea bag", "Task 375", null,
      "DreamDojo leaves the tea bag in the cup. DreamTamer lifts it with the left gripper. This paper example uses step 600."],
    ["shopping-cart", "Reaching into a cart", "Task 354", null,
      "DreamDojo shows the gripper lifting a large white package. The recording and DreamTamer show the gripper coming up without it. This clip uses step 800."]
  ],
  ctrlworld: [
    ["green-marker", "Placing a marker", "Wrist", 2,
      "The marker changes shape in the Ctrl-World rollout. DreamTamer keeps its outline visible as it falls into the bowl."],
    ["food-plate", "Serving food", "Wrist", 2,
      "With Ctrl-World the stripes fade and the plate nearly disappears. DreamTamer preserves both details."],
    ["droid-window", "Carrying a pale green cup", "Wrist", 2,
      "As the arm lifts the cup, its rim disappears in the Ctrl-World prediction. DreamTamer keeps the pale green cup and its open rim visible between the gripper fingers."]
  ]
};

const modal = document.querySelector("#detail");
const player = modal.querySelector("video");
const teaser = document.querySelector("#teaser video");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const play = video => video.play().catch(() => {});
const galleries = [];
const paused = new Set();
let activePreview;

const contents = document.querySelector("nav");
const menu = contents.querySelector(".contents-toggle");
const label = menu.querySelector("span");
const links = [...contents.querySelectorAll("a")];
const sections = links.map(link => document.querySelector(link.hash));
let activeLink;
function highlightSection() {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  // Near the footer, two anchors can land at the same scroll position.
  const index = atEnd
    ? sections.findIndex(section => section.matches(":target") && section.getBoundingClientRect().top >= 0)
    : sections.findLastIndex(section => section.getBoundingClientRect().top <= Math.min(128, innerHeight / 3));
  const current = links[index] ?? (atEnd ? links.at(-1) : links[0]);
  if (current === activeLink) return;
  activeLink?.removeAttribute("aria-current");
  current.setAttribute("aria-current", "location");
  activeLink = current;
  label.textContent = current.textContent;
}
menu.onclick = () => menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && menu.getAttribute("aria-expanded") === "true") {
    menu.setAttribute("aria-expanded", "false");
  }
});
contents.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
  }
});
window.addEventListener("scroll", highlightSection, { passive: true });
window.addEventListener("resize", highlightSection);
window.addEventListener("pageshow", highlightSection);
window.addEventListener("hashchange", highlightSection);

function updatePlayback() {
  for (const group of galleries) {
    const visible = group.visible && !modal.open && !document.hidden;
    group.toggle.textContent = group.videos.every(v => paused.has(v)) ? "Play all" : "Pause all";
    for (const video of group.videos) {
      const stopped = paused.has(video);
      video.closest("figure").querySelector(".toggle").textContent = stopped ? "Play" : "Pause";
      if (visible && !stopped) play(video);
      else video.pause();
    }
  }
}

function openClip(preview, title, caption) {
  activePreview = preview;
  teaser.pause();
  document.querySelector("#clip-title").textContent = title;
  document.querySelector("#clip-caption").textContent = caption;
  const wide = preview.dataset.wide === "true" && matchMedia("(min-aspect-ratio: 1/1)").matches;
  modal.classList.toggle("wide", wide);
  player.poster = wide ? "" : preview.poster;
  player.src = wide ? preview.src.replace(".mp4", "-wide.mp4") : preview.src;
  player.currentTime = preview.currentTime;
  modal.showModal();
  updatePlayback();
  if (!paused.has(preview)) play(player);
}
const playerToggle = modal.querySelector(".toggle");
player.onplay = player.onpause = () => {
  playerToggle.textContent = player.paused ? "Play" : "Pause";
};
playerToggle.onclick = () => player.paused ? play(player) : player.pause();
modal.querySelector(".reset").onclick = () => { player.currentTime = 0; };
modal.querySelector(".close").onclick = () => modal.close();
modal.onclick = event => { if (event.target === modal) modal.close(); };
modal.onclose = () => {
  activePreview.currentTime = player.currentTime;
  if (player.paused) paused.add(activePreview);
  else paused.delete(activePreview);
  player.pause();
  updatePlayback();
};
document.addEventListener("visibilitychange", updatePlayback);

for (const section of document.querySelectorAll(".collection")) {
  const model = section.querySelector("h3").textContent;
  const grid = document.createElement("div");
  grid.className = "grid";
  const controls = document.createElement("div");
  controls.className = "motion";
  controls.innerHTML = `<button class="toggle">Play all</button><button class="reset">Reset all</button>`;
  const toggle = controls.querySelector(".toggle");
  const group = { visible: false, toggle, videos: [] };
  galleries.push(group);
  toggle.onclick = () => {
    const resume = group.videos.every(video => paused.has(video));
    for (const video of group.videos) {
      if (resume) paused.delete(video);
      else paused.add(video);
    }
    updatePlayback();
  };
  controls.querySelector(".reset").onclick = () => {
    for (const video of group.videos) video.currentTime = 0;
  };
  section.append(controls, grid);
  for (const [file, title, view, column, caption] of clips[section.id]) {
    const base = "assets/supplementary/" + file;
    const card = document.createElement("figure");
    card.innerHTML = `
      <button class="stack" aria-label="Expand ${model} · ${title}" aria-haspopup="dialog">
        <video playsinline muted loop preload="none" poster="${base}-poster.jpg" src="${base}.mp4"></video>
        <span>GT</span><span>${model}</span><span>Ours</span>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>
      </button>
      <div class="clip-controls" role="group" aria-label="${model} · ${title}">
        <button class="toggle">Play</button>
        <button class="reset">Reset</button>
      </div>
      <figcaption><strong>${title}.</strong> ${caption}</figcaption>`;
    const preview = card.querySelector("video");
    preview.dataset.wide = column === null;
    if (column !== null) {
      preview.style.width = "300%";
      preview.style.left = -100 * column + "%";
    }
    if (reduced) paused.add(preview);
    card.querySelector(".toggle").onclick = () => {
      if (paused.has(preview)) paused.delete(preview);
      else paused.add(preview);
      updatePlayback();
    };
    card.querySelector(".reset").onclick = () => { preview.currentTime = 0; };
    card.querySelector(".stack").onclick = () => openClip(preview, model + " · " + title + " · " + view, caption);
    grid.append(card);
    group.videos.push(preview);
  }
  new IntersectionObserver(([entry]) => {
    group.visible = entry.isIntersecting;
    updatePlayback();
  }).observe(grid);
}

if (!reduced) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      if (!teaser.currentTime && !modal.open) play(teaser);
    } else teaser.pause();
  }, { threshold: 0.25 }).observe(teaser);
}

const copy = document.querySelector("#copy");
copy.onclick = async () => {
  const code = document.querySelector("code");
  try {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = "Copied";
  } catch {
    window.getSelection().selectAllChildren(code);
    copy.textContent = "Selected · Ctrl/Cmd + C";
  }
  setTimeout(() => { copy.textContent = "Copy BibTeX"; }, 2200);
};

highlightSection();
