import { GAME_MODES, MISSIONS, loadGame, saveGame } from './data/game-data.js';

const KEY = 'deepvault_features_v1';
let state = (() => {
  try {
    return {
      ...loadGame(),
      ...JSON.parse(localStorage.getItem(KEY) || '{}')
    };
  } catch {
    return { coins:250, gems:0, level:1, completed:[], activeMission:MISSIONS[0].id, mode:'mining', progress:{} };
  }
})();

state.completed ||= [];
state.progress ||= {};
state.mode ||= 'mining';

const root = document.querySelector('.sidepanel');
const footer = root?.querySelector('.footer-note');

if (root && footer) {
  const panel = document.createElement('section');
  panel.id = 'deepvault-hub';
  panel.innerHTML = `
    <div class="panel-heading">GAME MODES <span>4 MODES</span></div>
    <div class="dv-modes">
      ${GAME_MODES.map(m => `<button class="dv-mode" data-mode="${m.id}">${m.name}</button>`).join('')}
    </div>
    <div class="panel-heading">MISSION CONTROL <span id="dv-count">120 MISSIONS</span></div>
    <div class="dv-mission">
      <small id="dv-mode-name">DEEP MINING</small>
      <b id="dv-title">Loading mission...</b>
      <p id="dv-objective"></p>
      <div class="bar"><i id="dv-progress"></i></div>
      <small id="dv-progress-label">0 / 0</small>
      <small id="dv-reward"></small>
    </div>
    <div class="dv-actions">
      <button id="dv-next">NEXT MISSION</button>
      <button id="dv-save">SAVE PROGRESS</button>
    </div>
    <div id="dv-status" role="status">Progress saves on this device.</div>
  `;
  root.insertBefore(panel, footer);
}

const $ = id => document.getElementById(id);
let active = () => MISSIONS.find(m => m.id === state.activeMission) ||
  MISSIONS.find(m => m.mode === state.mode) || MISSIONS[0];

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveGame(state);
    if ($('dv-status')) $('dv-status').textContent = 'PROGRESS SAVED ON THIS DEVICE';
  } catch {
    if ($('dv-status')) $('dv-status').textContent = 'SAVE FAILED — DEVICE STORAGE UNAVAILABLE';
  }
}

function render() {
  const mission = active();
  const mode = GAME_MODES.find(m => m.id === state.mode);
  const progress = state.progress[mission.id] || 0;
  const done = state.completed.includes(mission.id);

  document.querySelectorAll('.dv-mode').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === state.mode)
  );

  if (!$('dv-title')) return;
  $('dv-mode-name').textContent = mode.name;
  $('dv-title').textContent = mission.title;
  $('dv-objective').textContent = mission.objective;
  $('dv-progress').style.width = `${Math.min(100, progress / mission.target * 100)}%`;
  $('dv-progress-label').textContent = `${Math.min(progress, mission.target)} / ${mission.target} OBJECTIVES`;
  $('dv-reward').textContent = `REWARD: ${mission.reward} COINS · ${mission.difficulty}`;
  $('dv-count').textContent = `${state.completed.length} / 120 COMPLETE`;
  $('dv-status').textContent = done ? 'MISSION COMPLETED — SELECT NEXT MISSION' :
    state.mode === 'mining' ? 'DIG TREASURE BLOCKS TO ADVANCE' :
    'MISSION BRIEFING — GAMEPLAY MODULE IN DEVELOPMENT';
}

function chooseMode(id) {
  state.mode = id;
  const first = MISSIONS.find(m => m.mode === id && !state.completed.includes(m.id));
  state.activeMission = first?.id || MISSIONS.find(m => m.mode === id).id;

  const title = document.querySelector('.scene-title b');
  const subtitle = document.querySelector('.scene-title span');
  if (title) title.textContent = id === 'mining' ? 'THE FORGOTTEN MINE' : `${GAME_MODES.find(m=>m.id===id).name} · BRIEFING`;
  if (subtitle) subtitle.textContent = id === 'mining' ? 'EXPEDITION 01' : 'MISSION SELECTED';

  render();
  persist();
}

document.querySelectorAll('.dv-mode').forEach(button =>
  button.addEventListener('click', () => chooseMode(button.dataset.mode))
);

$('dv-next')?.addEventListener('click', () => {
  const current = active();
  const next = MISSIONS.find(m => m.mode === state.mode && !state.completed.includes(m.id));
  if (next) {
    state.activeMission = next.id;
    render();
    persist();
  } else {
    $('dv-status').textContent = 'ALL MISSIONS IN THIS MODE COMPLETED';
  }
});

$('dv-save')?.addEventListener('click', persist);

window.addEventListener('deepvault:dig', event => {
  if (state.mode !== 'mining') return;
  const mission = active();
  if (state.completed.includes(mission.id)) return;

  const kind = event.detail?.kind;
  if (!['gold','diamond','relic'].includes(kind)) return;

  state.progress[mission.id] = (state.progress[mission.id] || 0) + 1;

  if (state.progress[mission.id] >= mission.target) {
    state.completed.push(mission.id);
    state.coins = (state.coins || 250) + mission.reward;
    const coinUI = document.getElementById('coins');
    if (coinUI) coinUI.textContent = state.coins;
    if (typeof window.deepvaultToast === 'function') {
      window.deepvaultToast(`MISSION COMPLETE · +${mission.reward} COINS`);
    }
  }

  render();
  persist();
});

window.addEventListener('beforeunload', persist);
if (state.mode !== 'mining') state.mode = 'mining';
state.activeMission = MISSIONS.find(m => m.id === state.activeMission)?.id || MISSIONS[0].id;
render();
persist();
