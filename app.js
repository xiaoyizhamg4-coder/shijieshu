const fallbackCopyLibrary = [
  {
    id: "copy_001",
    title: "上海又将迎来重磅展览｜聚焦上博 世界树之巅",
    body:
      "上海的宝子们还记得去年从开始一直到结束持续火爆的“古埃及文明大展”吗？今年上博再次放大招，联合墨西哥、秘鲁顶尖文博机构，汇聚1129组，近3000件精美文物，力图全景式勾勒古代中南美洲的文明长卷，打造全球史上规模最大、等级最高、叙事最全、呈现最新的美洲古代文明大展。此次展览也是上海博物馆继“金字塔之巅：古埃及文明大展”之后，又一聚焦全球古代文明的重磅巨献，将于2026年7月9日至2027年11月14日在上博人民广场馆举办，以16个月的超长展期，让观众从容步入这场“一生只有一次，一生必看一次”的文明盛典。",
    hashtags: [
      "#上海博物馆",
      "#世界树之巅",
      "#美洲古代文明",
      "#上海展览",
      "#周末去哪儿",
      "#博物馆",
      "#值得看的展览安利",
      "#邀你去看展",
      "#跟我去看展",
      "#魔都看展",
    ],
    companion: "好友同行",
    category: "观展攻略",
    style: "真实分享",
    angle: "展览推荐",
    material: "世界树之巅",
    tone: "朋友分享",
    vibe: "轻网感",
  },
];

let copyLibrary = [...fallbackCopyLibrary];
let copyLibraryPromise = null;

const steps = [
  {
    key: "companion",
    label: "第一段分支",
    question: "你是谁？",
    options: [
      { label: "独自探索", value: "独自探索" },
      { label: "好友同行", value: "好友同行" },
      { label: "亲子同行", value: "亲子同行" },
      { label: "情侣同行", value: "情侣同行" },
      { label: "长辈同行", value: "长辈同行" },
      { label: "家人同行", value: "家人同行" },
    ],
  },
  {
    key: "category",
    label: "第二段分支",
    question: "你想揭开哪一面？",
    multiple: true,
    options: [
      { label: "观展攻略", value: "观展攻略" },
      { label: "现场问答", value: "现场问答" },
      { label: "智能导览", value: "智能导览" },
      { label: "文物解读", value: "文物解读" },
      { label: "文明故事", value: "文明故事" },
      { label: "拍照打卡", value: "拍照打卡" },
      { label: "亲子探索", value: "亲子探索" },
      { label: "活动资讯", value: "活动资讯" },
    ],
  },
  {
    key: "style",
    label: "第三段分支",
    question: "你想怎么说？",
    options: [
      { label: "真实分享", value: "真实分享" },
      { label: "轻松活泼", value: "轻松活泼" },
      { label: "攻略收藏", value: "攻略收藏" },
      { label: "专业克制", value: "专业克制" },
      { label: "强网感", value: "强网感" },
    ],
  },
];

const RECENT_KEY = "world_tree_copy_recent_ids";
const CURSOR_KEY = "world_tree_copy_combo_cursors";
const DATA_URL = "./assets/data/copy-library.json";

const state = {
  screen: "home",
  step: 0,
  selections: {},
  currentCopy: copyLibrary[0],
};

const screens = [...document.querySelectorAll("[data-screen]")];
const treeProgress = document.querySelector(".tree-progress");
const chooseScreen = document.querySelector(".screen-choose");
const stepIndex = document.getElementById("stepIndex");
const stepLabel = document.getElementById("stepLabel");
const questionTitle = document.getElementById("questionTitle");
const optionsEl = document.getElementById("options");
const confirmButton = document.querySelector("[data-action='confirm-step']");
const selectedTags = document.getElementById("selectedTags");
const copyTitle = document.getElementById("copyTitle");
const copyBody = document.getElementById("copyBody");
const copyHashtags = document.getElementById("copyHashtags");
const copySheet = document.getElementById("copySheet");
const toast = document.getElementById("toast");

function showScreen(name) {
  loadScreenAssets(name);
  state.screen = name;
  screens.forEach((screen) => {
    screen.classList.toggle("is-active", screen.dataset.screen === name);
  });
}

function loadScreenAssets(name) {
  const screen = document.querySelector(`[data-screen="${name}"]`);
  if (!screen) return;

  screen.querySelectorAll("img[data-src]").forEach((image) => {
    const source = image.dataset.src;
    const fallback = image.dataset.fallback;
    if (!source) return;

    if (fallback) {
      image.addEventListener(
        "error",
        () => {
          if (image.src.endsWith(fallback)) return;
          image.src = fallback;
        },
        { once: true },
      );
    }

    image.src = source;
    image.removeAttribute("data-src");
  });
}

async function loadCopyLibrary() {
  try {
    const response = await fetch(`${DATA_URL}?v=4`, { cache: "force-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error("empty library");
    copyLibrary = data;
  } catch (error) {
    console.warn("Failed to load copy library, using fallback.", error);
    showToast("文案主库加载失败，暂用备用文案");
  }
}

function ensureCopyLibraryLoaded() {
  if (!copyLibraryPromise) copyLibraryPromise = loadCopyLibrary();
  return copyLibraryPromise;
}

function renderStep() {
  const current = steps[state.step];
  if (state.step === steps.length - 1) loadScreenAssets("loading");
  stepIndex.textContent = String(state.step + 1);
  stepLabel.textContent = current.label;
  questionTitle.textContent = current.question;
  treeProgress.dataset.lit = String(state.step);
  chooseScreen.classList.toggle("is-multi-step", Boolean(current.multiple));

  optionsEl.innerHTML = "";
  optionsEl.classList.toggle("is-odd", current.options.length % 2 === 1);
  if (confirmButton) {
    confirmButton.disabled = current.multiple && getSelectionArray(current.key).length === 0;
  }

  current.options.forEach((option) => {
    const button = document.createElement("button");
    button.className = "branch-option";
    button.type = "button";
    button.textContent = option.label;
    button.dataset.value = option.value;
    button.classList.toggle("is-selected", getSelectionArray(current.key).includes(option.value));
    button.addEventListener("click", () => selectOption(option.value, button));
    optionsEl.append(button);
  });
}

function selectOption(value, button) {
  const current = steps[state.step];
  if (current.multiple) {
    const values = new Set(getSelectionArray(current.key));
    if (values.has(value)) {
      values.delete(value);
      button.classList.remove("is-selected");
    } else {
      values.add(value);
      button.classList.add("is-selected");
    }
    state.selections[current.key] = [...values];
    if (confirmButton) confirmButton.disabled = state.selections[current.key].length === 0;
    treeProgress.dataset.lit = String(state.step + 1);
    pulseBranch();
    vibrate();
    return;
  }

  state.selections[current.key] = value;

  [...optionsEl.children].forEach((child) => child.classList.remove("is-selected"));
  button.classList.add("is-selected");
  treeProgress.dataset.lit = String(state.step + 1);
  pulseBranch();
  vibrate();

  window.setTimeout(nextStep, 360);
}

function chooseByChance() {
  const current = steps[state.step];
  const chanceButton = document.querySelector("[data-action='chance']");
  chanceButton.classList.add("is-randomizing");
  window.setTimeout(() => chanceButton.classList.remove("is-randomizing"), 520);

  if (current.multiple) {
    const shuffled = [...current.options].sort(() => Math.random() - 0.5);
    const count = Math.min(shuffled.length, 1 + Math.floor(Math.random() * 3));
    state.selections[current.key] = shuffled.slice(0, count).map((item) => item.value);
    renderStep();
    treeProgress.dataset.lit = String(state.step + 1);
    pulseBranch();
    vibrate();
    return;
  }

  const option = current.options[Math.floor(Math.random() * current.options.length)];
  const button = optionsEl.querySelector(`[data-value="${option.value}"]`);
  selectOption(option.value, button);
}

function confirmStep() {
  const current = steps[state.step];
  if (current.multiple && getSelectionArray(current.key).length === 0) {
    showToast("至少选一面再继续");
    return;
  }
  treeProgress.dataset.lit = String(state.step + 1);
  pulseBranch();
  window.setTimeout(nextStep, 220);
}

function pulseBranch() {
  chooseScreen.classList.add("is-branch-lit");
  treeProgress.querySelectorAll(".branch.active").forEach((branch) => {
    branch.classList.remove("active-flash");
    void branch.offsetWidth;
    branch.classList.add("active-flash");
  });
  window.setTimeout(() => chooseScreen.classList.remove("is-branch-lit"), 380);
}

function nextStep() {
  if (state.step < steps.length - 1) {
    state.step += 1;
    renderStep();
    return;
  }

  treeProgress.dataset.lit = "3";
  generateResult();
}

function goBack() {
  if (state.screen === "choose" && state.step > 0) {
    const key = steps[state.step].key;
    delete state.selections[key];
    state.step -= 1;
    renderStep();
    return;
  }

  state.step = 0;
  state.selections = {};
  showScreen("home");
}

async function generateResult() {
  showScreen("loading");
  await Promise.all([
    ensureCopyLibraryLoaded(),
    new Promise((resolve) => window.setTimeout(resolve, 1500)),
  ]);
  state.currentCopy = pickCopy();
  renderResult();
  showScreen("result");
}

function pickCopy() {
  const combo = buildComboKey();
  const pool = buildMatchedPool();
  const recent = readJson(RECENT_KEY, []);
  const freshPool = pool.filter((item) => !recent.includes(item.id));
  const availablePool = freshPool.length > 0 ? freshPool : pool;
  const cursors = readJson(CURSOR_KEY, {});
  const cursor = cursors[combo] || 0;
  const selected = availablePool[cursor % availablePool.length];

  cursors[combo] = (cursor + 1) % availablePool.length;
  writeJson(CURSOR_KEY, cursors);
  writeJson(RECENT_KEY, [selected.id, ...recent.filter((id) => id !== selected.id)].slice(0, 20));

  return selected;
}

function buildMatchedPool() {
  const companionValues = getSelectedValues("companion");
  const categoryValues = getSelectedValues("category");
  const styleValues = getSelectedValues("style");
  const levels = [
    (item) =>
      companionValues.includes(item.companion) &&
      categoryValues.includes(item.category) &&
      styleValues.includes(item.style),
    (item) => categoryValues.includes(item.category) && styleValues.includes(item.style),
    (item) => companionValues.includes(item.companion) && styleValues.includes(item.style),
    (item) => categoryValues.includes(item.category),
    (item) => styleValues.includes(item.style),
  ];

  for (const matcher of levels) {
    const pool = copyLibrary.filter(matcher);
    if (pool.length > 0) return pool;
  }

  return copyLibrary;
}

function getSelectedValues(key) {
  const step = steps.find((item) => item.key === key);
  return getSelectionArray(key)
    .flatMap((selected) => {
      const option = step?.options.find((item) => item.value === selected);
      return [selected, ...(option?.aliases || [])];
    })
    .filter(Boolean);
}

function getSelectionArray(key) {
  const value = state.selections[key];
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function buildComboKey() {
  return steps
    .map((step) => {
      const value = state.selections[step.key];
      return Array.isArray(value) ? value.join("+") : value || "chance";
    })
    .join("|");
}

function renderResult() {
  copyTitle.textContent = state.currentCopy.title;
  copyBody.textContent = state.currentCopy.body;

  copyHashtags.innerHTML = "";
  state.currentCopy.hashtags.forEach((tag) => {
    const item = document.createElement("span");
    item.textContent = tag;
    copyHashtags.append(item);
  });

  selectedTags.innerHTML = "";
  steps.forEach((step) => {
    const selectedLabels = getSelectionArray(step.key)
      .map((value) => step.options.find((item) => item.value === value)?.label)
      .filter(Boolean);
    const tag = document.createElement("span");
    tag.className = "tag-pill";
    tag.textContent =
      selectedLabels.length > 0
        ? `${step.question.replace("？", "")}：${selectedLabels.join(" / ")}`
        : `${step.question.replace("？", "")}：随缘`;
    selectedTags.append(tag);
  });

  [state.currentCopy.angle, state.currentCopy.material].filter(Boolean).forEach((value) => {
    const tag = document.createElement("span");
    tag.className = "tag-pill tag-pill-muted";
    tag.textContent = value;
    selectedTags.append(tag);
  });
}

async function copyCurrentText() {
  const text = `${state.currentCopy.title}\n\n${state.currentCopy.body}\n\n${state.currentCopy.hashtags.join(" ")}`;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      fallbackCopy(text);
    }
    openSheet();
  } catch (error) {
    fallbackCopy(text);
    openSheet();
  }
}

async function copyTitleOnly() {
  const title = state.currentCopy?.title || "";
  if (!title) return;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(title);
    } else {
      fallbackCopy(title);
    }
    showToast("标题已复制");
  } catch (error) {
    fallbackCopy(title);
    showToast("标题已复制");
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-999px";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function openSheet() {
  copySheet.classList.add("is-open");
  copySheet.setAttribute("aria-hidden", "false");
}

function closeSheet() {
  copySheet.classList.remove("is-open");
  copySheet.setAttribute("aria-hidden", "true");
}

function reroll() {
  if (copyLibrary.length <= 1) {
    showToast("文案库后续补充后，就能换到更多签");
    return;
  }
  state.currentCopy = pickCopy();
  renderResult();
  showToast("已换一支灵感签");
}

function restartQuestions() {
  closeSheet();
  state.step = 0;
  state.selections = {};
  treeProgress.dataset.lit = "0";
  renderStep();
  showScreen("choose");
}

function vibrate() {
  if (navigator.vibrate) {
    navigator.vibrate(18);
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 1600);
}

function readJson(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage may be unavailable in private browsing; the app can still run.
  }
}

document.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;

  if (action === "start") {
    ensureCopyLibraryLoaded();
    state.step = 0;
    state.selections = {};
    renderStep();
    showScreen("choose");
  }

  if (action === "back") {
    goBack();
  }

  if (action === "chance") {
    chooseByChance();
  }

  if (action === "confirm-step") {
    confirmStep();
  }

  if (action === "copy") {
    copyCurrentText();
  }

  if (action === "copy-title") {
    copyTitleOnly();
  }

  if (action === "reroll") {
    reroll();
  }

  if (action === "restart") {
    restartQuestions();
  }

  if (action === "close-sheet") {
    closeSheet();
  }
});

copySheet.addEventListener("click", (event) => {
  if (event.target === copySheet) closeSheet();
});

window.addEventListener(
  "load",
  () => {
    const schedule = window.requestIdleCallback || ((callback) => window.setTimeout(callback, 800));
    schedule(() => ensureCopyLibraryLoaded(), { timeout: 1600 });
  },
  { once: true },
);
