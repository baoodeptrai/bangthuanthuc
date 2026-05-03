const STORAGE_KEY = "real-skill-proficiency-tracker";
const LEVEL_MULTIPLIER = 1.5;

const defaultState = {
  skills: [
    createSkill("ĐẤM BAO CÁT", 100),
    createSkill("HÍT ĐẤT", 100),
  ],
};

const elements = {
  skillName: document.getElementById("skillName"),
  baseXp: document.getElementById("baseXp"),
  addSkillBtn: document.getElementById("addSkillBtn"),
  resetAllBtn: document.getElementById("resetAllBtn"),
  skillCount: document.getElementById("skillCount"),
  totalActions: document.getElementById("totalActions"),
  skillList: document.getElementById("skillList"),
  template: document.getElementById("skillCardTemplate"),
};

let state = loadState();

initialize();

function initialize() {
  bindActions();
  render();
}

function bindActions() {
  elements.addSkillBtn.addEventListener("click", () => {
    const name = elements.skillName.value.trim().toUpperCase();
    const baseXp = sanitizeBaseXp(elements.baseXp.value);

    if (!name) {
      elements.skillName.focus();
      return;
    }

    state.skills.unshift(createSkill(name, baseXp));
    elements.skillName.value = "";
    elements.baseXp.value = String(baseXp);
    commit();
  });

  elements.resetAllBtn.addEventListener("click", () => {
    state = structuredClone(defaultState);
    commit();
  });
}

function render() {
  renderSummary();
  renderSkills();
}

function renderSummary() {
  elements.skillCount.textContent = String(state.skills.length);
  elements.totalActions.textContent = String(
    state.skills.reduce((sum, skill) => sum + skill.totalActions, 0),
  );
}

function renderSkills() {
  elements.skillList.innerHTML = "";

  if (state.skills.length === 0) {
    const empty = document.createElement("div");
    empty.className = "panel empty-state";
    empty.textContent = "Chưa có kỹ năng nào. Hãy thêm một kỹ năng để bắt đầu theo dõi.";
    elements.skillList.appendChild(empty);
    return;
  }

  state.skills.forEach((skill, index) => {
    const fragment = elements.template.content.cloneNode(true);
    const skillCard = fragment.querySelector(".skill-card");

    const skillName = fragment.querySelector(".skill-name");
    const skillLevel = fragment.querySelector(".skill-level");
    const skillLevelBox = fragment.querySelector(".skill-level-box");
    const xpValue = fragment.querySelector(".xp-value");
    const xpPercent = fragment.querySelector(".xp-percent");
    const nextXp = fragment.querySelector(".skill-next-xp");
    const actions = fragment.querySelector(".skill-actions");
    const progressFill = fragment.querySelector(".progress-fill");
    const gainBtn = fragment.querySelector(".gain-btn");
    const gainFiveBtn = fragment.querySelector(".gain-five-btn");
    const minusBtn = fragment.querySelector(".minus-btn");
    const deleteBtn = fragment.querySelector(".delete-btn");
    const note = fragment.querySelector(".level-up-note");

    skillCard.style.setProperty("--skill-card-bg", getSkillCardColor(skill.level));
    skillName.textContent = skill.name;
    skillLevel.textContent = skill.level;
    skillLevelBox.textContent = `LV ${skill.level}`;
    xpValue.textContent = `LV ${skill.level} (${skill.currentXp}/${skill.requiredXp})`;
    xpPercent.textContent = `${Math.floor(progressPercent(skill))}%`;
    nextXp.textContent = skill.requiredXp;
    actions.textContent = skill.totalActions;
    progressFill.style.width = `${progressPercent(skill)}%`;

    if (skill.justLeveledUp) {
      note.hidden = false;
      note.textContent = `LÊN LEVEL! LV ${skill.level}`;
    } else {
      note.hidden = true;
    }

    gainBtn.addEventListener("click", () => {
      increaseSkill(index, 1);
    });

    gainFiveBtn.addEventListener("click", () => {
      increaseSkill(index, 5);
    });

    minusBtn.addEventListener("click", () => {
      decreaseSkill(index, 1);
    });

    deleteBtn.addEventListener("click", () => {
      state.skills.splice(index, 1);
      commit();
    });

    elements.skillList.appendChild(fragment);
  });
}

function increaseSkill(index, amount) {
  const skill = state.skills[index];
  skill.justLeveledUp = false;

  for (let step = 0; step < amount; step += 1) {
    skill.currentXp += 1;
    skill.totalActions += 1;

    while (skill.currentXp >= skill.requiredXp) {
      skill.currentXp -= skill.requiredXp;
      skill.level += 1;
      skill.requiredXp = Math.ceil(skill.requiredXp * LEVEL_MULTIPLIER);
      skill.justLeveledUp = true;
    }
  }

  commit();
}

function decreaseSkill(index, amount) {
  const skill = state.skills[index];
  skill.justLeveledUp = false;
  skill.currentXp = Math.max(0, skill.currentXp - amount);
  skill.totalActions = Math.max(0, skill.totalActions - amount);
  commit();
}

function commit() {
  saveState();
  render();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(defaultState);
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.skills)) {
      return structuredClone(defaultState);
    }

    return {
      skills: parsed.skills.map((skill) => normalizeSkill(skill)),
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function createSkill(name, baseXp) {
  return {
    name,
    level: 1,
    currentXp: 0,
    requiredXp: sanitizeBaseXp(baseXp),
    totalActions: 0,
    justLeveledUp: false,
  };
}

function normalizeSkill(skill) {
  const level = clampInteger(skill.level, 1);
  const requiredXp = sanitizeBaseXp(skill.requiredXp);
  const currentXp = Math.max(0, clampInteger(skill.currentXp, 0));

  return {
    name: String(skill.name || "KỸ NĂNG").toUpperCase(),
    level,
    currentXp: currentXp % requiredXp,
    requiredXp,
    totalActions: clampInteger(skill.totalActions, 0),
    justLeveledUp: false,
  };
}

function sanitizeBaseXp(value) {
  return Math.max(10, clampInteger(value, 100));
}

function clampInteger(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.round(number);
}

function progressPercent(skill) {
  return Math.max(0, Math.min(100, (skill.currentXp / skill.requiredXp) * 100));
}

function getSkillCardColor(level) {
  if (level >= 10) return "#fbcfe8";
  if (level >= 8) return "#fde68a";
  if (level >= 6) return "#ddd6fe";
  if (level >= 4) return "#bfdbfe";
  if (level >= 2) return "#d1fae5";
  return "#e0f2fe";
}
