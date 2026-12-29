import { MISSIONS } from './data/game-data.js';

const KEY = 'deepvault-expedition-progress-v1';
let saved = {};
try {
  const primary = localStorage.getItem(KEY);
  const backup = localStorage.getItem(KEY + '-backup');
  try {
    saved = JSON.parse(primary || '{}');
  } catch {
    saved = JSON.parse(backup || '{}');
    console.warn('[DEEPVAULT] Progress restored from backup.');
  }
} catch (error) {
  console.warn('[DEEPVAULT] Save storage unavailable:', error);
}
let current = Math.max(0, Math.min(119, Number(saved.current) || 0));
let stageIndex = Math.max(0, Number(saved.stageIndex) || 0);
let progress = Math.max(0, Number(saved.progress) || 0);
const completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);

const style = document.createElement('style');
style.textContent = `
#expedition-launch{position:fixed;right:14px;top:82px;z-index:40;background:#c99b43;color:#17130d;border:1px solid #f0c66e;border-radius:9px;padding:11px 15px;font-weight:900;letter-spacing:1px;box-shadow:0 5px 24px #0009}
#expedition-panel{position:fixed;right:14px;top:128px;z-index:39;width:min(350px,calc(100vw - 28px));max-height:72vh;overflow:auto;background:#171a19f5;color:#eee5d3;border:1px solid #92703b;border-radius:13px;padding:16px;box-shadow:0 15px 50px #000c;font:13px/1.5 system-ui}
#expedition-panel[hidden]{display:none}
#expedition-panel h3{color:#e3b85e;margin:0 0 9px;font-size:16px;letter-spacing:1px}
#expedition-panel select{width:100%;padding:9px;background:#292b27;color:#f5e8c9;border:1px solid #79613a;border-radius:7px;margin:7px 0 12px}
#expedition-panel .ep-muted{color:#b7ad98;font-size:11px}
#expedition-panel .ep-track{height:8px;background:#39372f;border-radius:8px;overflow:hidden;margin:10px 0}
#expedition-panel .ep-fill{height:100%;width:0;background:linear-gradient(90deg,#99702e,#f2ca70);transition:width .2s}
#expedition-panel .ep-stage{padding:10px;background:#252721;border-radius:8px;margin-top:10px}
#expedition-panel .ep-count{color:#edc46c;font-weight:800}
#expedition-panel button{background:#b88a3e;color:#17130d;border:0;border-radius:7px;padding:8px 12px;font-weight:800;margin-top:10px}
`;
document.head.appendChild(style);

const launch = document.createElement('button');
launch.id = 'expedition-launch';
launch.textContent = 'EXPEDITIONS';
document.body.appendChild(launch);

const panel = document.createElement('section');
panel.id = 'expedition-panel';
panel.hidden = true;
panel.innerHTML = `
  <h3>DEEPVAULT · EXPEDITION LOG</h3>
  <div class="ep-muted" id="ep-chapter"></div>
  <select id="ep-select" aria-label="Select unlocked expedition"></select>
  <div id="ep-title"></div>
  <div class="ep-muted" id="ep-description"></div>
  <div class="ep-track"><div class="ep-fill" id="ep-fill"></div></div>
  <div class="ep-count" id="ep-progress"></div>
  <div class="ep-stage">
    <div class="ep-muted" id="ep-stage-number"></div>
    <strong id="ep-stage-title"></strong>
    <div class="ep-muted" id="ep-stage-description"></div>
  </div>
  <div class="ep-muted" id="ep-reward" style="margin-top:10px"></div>
  <button id="ep-close">CLOSE LOG</button>
`;
document.body.appendChild(panel);

const $ = id => document.getElementById(id);
const persist = () => {
  const data = JSON.stringify({
    current, stageIndex, progress, completed: [...completed]
  });
  try {
    const previous = localStorage.getItem(KEY);
    if (previous) localStorage.setItem(KEY + '-backup', previous);
    localStorage.setItem(KEY, data);
    localStorage.setItem(KEY + '-backup', data);
  } catch (error) {
    console.error('[DEEPVAULT] Progress save failed:', error);
  }
};

function unlocked(i) {
  return i === 0 || completed.has(MISSIONS[i - 1]?.id);
}

function render() {
  const mission = MISSIONS[current];
  if (!mission) return;
  const select = $('ep-select');
  select.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    if (!unlocked(i) && i !== current) return;
    const option = document.createElement('option');
    option.value = String(i);
    option.textContent = `${String(i + 1).padStart(3, '0')} · ${m.title}${completed.has(m.id) ? ' ✓' : ''}`;
    select.appendChild(option);
  });
  select.value = String(current);

  $('ep-chapter').textContent = `CHAPTER ${mission.chapter} / 6 · ${mission.region || 'UNDERGROUND FRONTIER'}`;
  $('ep-title').textContent = mission.title;
  $('ep-description').textContent = mission.longDescription || mission.objective;

  const stages = mission.stages || [];
  const done = completed.has(mission.id);
  const stage = stages[Math.min(stageIndex, stages.length - 1)];
  const ratio = done ? 100 : stage ? Math.min(100, progress / stage.target * 100) : 0;
  $('ep-fill').style.width = ratio + '%';
  $('ep-progress').textContent = done
    ? 'EXPEDITION COMPLETE'
    : `STAGE PROGRESS · ${progress} / ${stage?.target || 0}`;
  $('ep-stage-number').textContent = done
    ? 'ALL 5 STAGES COMPLETED'
    : `STAGE ${stageIndex + 1} / ${stages.length}`;
  $('ep-stage-title').textContent = done ? 'TREASURE SECURED' : stage?.title || 'Expedition complete';
  $('ep-stage-description').textContent = done
    ? 'This expedition has been completed. The next expedition is unlocked.'
    : stage?.description || '';
  $('ep-reward').textContent = `DIFFICULTY: ${mission.difficulty} · REWARD: ${mission.reward} · COMPLETED: ${completed.size}/120`;
}

launch.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  if (!panel.hidden) render();
});
$('ep-close').addEventListener('click', () => panel.hidden = true);
$('ep-select').addEventListener('change', e => {
  const next = Number(e.target.value);
  if (!unlocked(next)) return;
  current = next;
  stageIndex = 0;
  progress = 0;
  render();
  persist();
});

window.addEventListener('deepvault:dig', () => {
  const mission = MISSIONS[current];
  if (!mission || completed.has(mission.id)) return;
  const stages = mission.stages || [];
  const stage = stages[stageIndex];
  if (!stage) return;

  progress++;
  if (progress >= stage.target) {
    stageIndex++;
    progress = 0;
    if (stageIndex >= stages.length) {
      completed.add(mission.id);
      window.dispatchEvent(new CustomEvent('deepvault:mission-reward', {
        detail: {
          reward: Number(mission.reward) || 0,
          title: mission.title,
          id: mission.id
        }
      }));
      if (current < MISSIONS.length - 1) {
        current++;
        stageIndex = 0;
      } else {
        stageIndex = stages.length - 1;
      }
    }
  }
  persist();
  if (!panel.hidden) render();
});

render();
persist();
console.info('[DEEPVAULT] 120 expeditions / 600 stages connected to mining progress.');
