// Glacier Potentiometer — 2D Alpine Resource Management Game

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// UI Elements
const ui = {
  ice: document.getElementById('val-ice'),
  power: document.getElementById('val-power'),
  heat: document.getElementById('val-heat'),
  stability: document.getElementById('val-stability'),
  level: document.getElementById('val-level'),
  score: document.getElementById('val-score'),
  timer: document.getElementById('val-timer'),
  day: document.getElementById('val-day'),
  weatherIcon: document.getElementById('weather-icon'),
  weatherName: document.getElementById('weather-name'),
  weatherEffect: document.getElementById('weather-effect'),
  potSlider: document.getElementById('pot-slider'),
  wiperTrack: document.getElementById('wiper-track'),
  wiperContact: document.getElementById('wiper-contact'),
  potReadout: document.getElementById('pot-readout'),
  motorSplit: document.getElementById('motor-split'),
  motorAVal: document.getElementById('motor-a-val'),
  motorAFill: document.getElementById('motor-a-fill'),
  motorBVal: document.getElementById('motor-b-val'),
  motorBFill: document.getElementById('motor-b-fill'),
  dialNeedle: document.getElementById('dial-needle'),
  potDial: document.getElementById('pot-dial'),
  buildButtons: document.querySelectorAll('.build-btn'),
  buildHint: document.getElementById('build-hint'),
  tooltip: document.getElementById('tile-tooltip'),
  eventBanner: document.getElementById('event-banner'),
  chTitle: document.getElementById('ch-title'),
  chTarget: document.getElementById('ch-target'),
  chFill: document.getElementById('ch-fill'),
  btnPause: document.getElementById('btn-pause'),
  btnSpeed: document.getElementById('btn-speed'),
  btnMute: document.getElementById('btn-mute'),
  btnRestart: document.getElementById('btn-restart'),
  btnHelp: document.getElementById('btn-help'),
  modal: document.getElementById('modal-overlay'),
  modalTitle: document.getElementById('modal-title'),
  modalDesc: document.getElementById('modal-desc'),
  modalList: document.getElementById('modal-list'),
  modalBtn: document.getElementById('modal-primary-btn'),
  modalSecBtn: document.getElementById('modal-secondary-btn'),
};

// Web Audio API Synthesizer (Ambient Alpine Music + SFX)
let audioCtx = null;
let audioMuted = false;
let bgmStarted = false;

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!bgmStarted && !audioMuted) {
    startAmbientBGM();
  }
}

function startAmbientBGM() {
  if (bgmStarted || !audioCtx) return;
  bgmStarted = true;
  // Gentle ambient alpine pad
  const notes = [130.81, 196.0, 246.94, 293.66]; // C3, G3, B3, D4
  let step = 0;
  setInterval(() => {
    if (audioMuted || !audioCtx || state.paused || state.gameOver) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = notes[step % notes.length];
    step++;
    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 3.3);
  }, 3400);
}

function playTone(freq, duration, type = 'sine', vol = 0.08, delay = 0) {
  if (audioMuted || !audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playConnectSound() {
  ensureAudio();
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.18, 'triangle', 0.09, 0.08);
}

function playWarningSound() {
  ensureAudio();
  playTone(196.0, 0.18, 'sawtooth', 0.07, 0);
  playTone(164.81, 0.22, 'sawtooth', 0.07, 0.12);
}

function playLevelCompleteSound() {
  ensureAudio();
  playTone(523.25, 0.15, 'triangle', 0.1, 0);
  playTone(659.25, 0.15, 'triangle', 0.1, 0.1);
  playTone(783.99, 0.18, 'triangle', 0.1, 0.2);
  playTone(1046.5, 0.35, 'triangle', 0.11, 0.32);
}

ui.btnMute.addEventListener('click', () => {
  audioMuted = !audioMuted;
  ui.btnMute.textContent = audioMuted ? '🔇 Muted' : '🔊 Audio';
  if (!audioMuted) ensureAudio();
});

// Constants
const GRID_COLS = 12;
const GRID_ROWS = 7;
const DAY_DURATION = 22; // seconds per alpine day
const MAX_DAYS = 10;

const STRUCTURES = {
  outpost: { name: 'Alpine Outpost', icon: '🏠', cost: 0, desc: 'Central command & thermal core.' },
  drill: { name: 'Ice Drill', icon: '⛏️', cost: 15, desc: 'Extracts Ice Cores. +2x output on Crystal Veins.' },
  turbine: { name: 'Wind Turbine', icon: '🌬️', cost: 20, desc: 'Generates Power. Boosted in Gales & Blizzards.' },
  geothermal: { name: 'Geo Tap', icon: '🌋', cost: 30, desc: 'Must be on a Geothermal Vent. Steady Power + Heat.' },
  stabilizer: { name: 'Cryo-Stabilizer', icon: '🛡️', cost: 25, desc: 'Uses Power to reinforce Glacier Stability.' },
  capacitor: { name: 'Capacitor Bank', icon: '🔋', cost: 20, desc: 'Increases Max Power storage by +50.' },
  bridge: { name: 'Crevasse Bridge', icon: '🌉', cost: 18, desc: 'Spans a Crevasse to regulate electrical voltage. Click to cycle (25%/50%/85%).' },
  posBlock: { name: 'Positive Block (+)', icon: '➕', cost: 10, desc: 'Pair adjacent to a Negative Block (-) for +1.5 Power/s & Stability.' },
  negBlock: { name: 'Negative Block (-)', icon: '➖', cost: 10, desc: 'Pair adjacent to a Positive Block (+) for +1.5 Power/s & Stability.' },
};

const WEATHERS = [
  { id: 'clear', name: 'CLEAR FROST', icon: '🌨️', effect: 'Normal conditions', heatLoss: 1.0, windMult: 1.0, meltMult: 1.0 },
  { id: 'gale', name: 'ALPINE GALE', icon: '💨', effect: 'Wind +60%, Heat loss +25%', heatLoss: 1.25, windMult: 1.6, meltMult: 0.9 },
  { id: 'blizzard', name: 'WHITEOUT BLIZZARD', icon: '❄️', effect: 'Wind +100%, Heat loss +60%', heatLoss: 1.6, windMult: 2.0, meltMult: 0.7 },
  { id: 'glare', name: 'SOLAR GLARE', icon: '☀️', effect: 'Glacier Melt +50%, Heat loss -20%', heatLoss: 0.8, windMult: 0.8, meltMult: 1.5 },
];

const CHALLENGES = [
  { name: 'Bridge Calibration', targetB: 50, duration: 5 },
  { name: 'Thermal Surge', targetB: 65, duration: 6 },
  { name: 'Cryo Lock', targetB: 30, duration: 6 },
  { name: 'Glacier Equilibrium', targetB: 48, duration: 6 },
  { name: 'High-Voltage Arc', targetB: 75, duration: 6 },
  { name: 'Deep Freeze', targetB: 25, duration: 6 },
  { name: 'Twin-Motor Sync', targetB: 52, duration: 7 },
  { name: 'Vent Boost', targetB: 60, duration: 7 },
  { name: 'Crevasse Seal', targetB: 40, duration: 7 },
  { name: 'Final Stabilization', targetB: 50, duration: 8 },
];

// Game State
let state = {};
let grid = [];
let snowflakes = [];
let bridgePulses = [];
let movingObstacles = [];
let hoverTile = null;
let lastTime = 0;
let bannerTimer = 0;

function initGame() {
  state = {
    running: true,
    paused: false,
    speed: 1,
    day: 1,
    dayProgress: 0,
    ice: 45,
    power: 65,
    maxPower: 100,
    heat: 78,
    stability: 92,
    potentiometer: 25, // 0..100 (starts at 25% so player adjusts to 50% in Tutorial)
    selectedTool: 'inspect',
    weather: WEATHERS[0],
    weatherTimer: 16,
    tutorialStep: 2, // Start directly in Level 2
    level: 2,
    score: 0,
    timeRemaining: 120, // 2 minutes (120 seconds)
    corniceTimer: 12,
    bridgesMilestoneDone: false,
    challengeIndex: 3,
    challengeProgress: 0,
    gameOver: false,
  };

  generateGrid();
  initSnow();
  updatePotentiometerUI();
  // Tutorial Room progression
  if (state.tutorialStep === 0) {
    if (state.potentiometer >= 45 && state.potentiometer <= 55) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= 2.5) {
        state.tutorialStep = 1;
        state.challengeProgress = 0;
        showBanner('🎓 Tutorial Step 2: Place ➕ and ➖ blocks adjacent to form an Ice Bridge!');
      }
    } else {
      state.challengeProgress = 0;
    }
    updateHUD();
    return;
  }

  if (state.tutorialStep === 1) {
    // Advances automatically when player pairs + and - blocks (handled in click handler),
    // or if they already have a paired block on the grid
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (getPolarityStatus(grid[r][c]) === 'paired') {
          state.tutorialStep = 2;
          state.challengeProgress = 0;
          showBanner('🎉 Tutorial Complete! Welcome to Level 1: Bridge Calibration!');
          updateHUD();
          return;
        }
      }
    }
    updateHUD();
    return;
  }

  if (!state.bridgesMilestoneDone && stableBridgeCount >= 2) {
    state.bridgesMilestoneDone = true;
    state.ice += 25;
    state.power = Math.min(state.maxPower, state.power + 20);
    showBanner('🏆 STABLE BRIDGES COMPLETE! +25 ❄️ Ice Cores & +20 ⚡ Power!');
  }

  // Twin-Motor Voltage Challenge (requires electrical power to sync)
  if (state.tutorialStep === 0) {
    ui.chTitle.textContent = '🎓 TUTORIAL 1/2: BASIC POTENTIOMETER';
    ui.chTarget.textContent = 'Move Wiper or press Q/E to balance Motors at 45–55%';
    ui.chFill.style.width = `${Math.min(100, (state.challengeProgress / 2.5) * 100)}%`;
    return;
  }
  if (state.tutorialStep === 1) {
    ui.chTitle.textContent = '🎓 TUTORIAL 2/2: POLARITY PAIRING';
    ui.chTarget.textContent = 'Place a ➕ Pos Block next to a ➖ Neg Block';
    ui.chFill.style.width = '50%';
    return;
  }

  const ch = CHALLENGES[state.challengeIndex];
  if (ch) {
    const polarityReady = state.level < 2 || (pairedPolarity >= 2 && conflictPolarity === 0);
    const inRange = state.power > 0.5 && polarityReady && Math.abs(state.potentiometer - ch.targetB) <= 5;
    if (inRange) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= ch.duration) {
        state.ice += 15;
        state.stability = Math.min(100, state.stability + 10);
        showBanner(`🎯 Challenge "${ch.name}" Complete! +15 ❄️, +10% Stability`);
        playLevelCompleteSound();
        state.challengeIndex += 1;
        state.challengeProgress = 0;
        if (state.level === 1 && state.challengeIndex >= 3) {
          state.level = 2;
          state.paused = true;
          ui.btnPause.textContent = '▶️ Resume';
          showModal(
            '🏔️ LEVEL 2: GLACIAL RIDGE',
            'You have reached the upper alpine ridge! The environment is now far more treacherous:',
            [
              'Moving Snow Cornices: Shifting snowdrifts on the cliffs shed icy gusts across the outer icefield.',
              'Dangerous Icy Surroundings: Heat loss is +25% faster—keep Geo Taps, Wind Turbines, and Stable Bridges active.',
              'Complete the remaining Twin-Motor Voltage Challenges to stabilize the Glacier!',
            ],
            'ENTER LEVEL 2',
            () => {
              ui.modal.classList.add('hidden');
              state.paused = false;
              ui.btnPause.textContent = '⏸️ Pause';
            }
          );
          return;
        }
        if (state.challengeIndex >= CHALLENGES.length) {
          endGame(true, 'All 10 Twin-Motor Voltage Challenges Completed! The Glacier is stabilized.');
          return;
        }
      }
    } else {
      state.challengeProgress = Math.max(0, state.challengeProgress - simDt * 0.4);
    }
  }

  updateHUD();
  showBanner('Expedition Day 1 — Regulate the Potentiometer to survive!');
}

function generateGrid() {
  grid = [];
  const centerC = Math.floor(GRID_COLS / 2);
  const centerR = Math.floor(GRID_ROWS / 2);

  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      let terrain = 'ice';
      const rand = Math.random();
      if (r === centerR && c === centerC) {
        terrain = 'ice';
      } else if (rand < 0.14) {
        terrain = 'crystal';
      } else if (rand < 0.22) {
        terrain = 'vent';
      } else if (rand < 0.29) {
        terrain = 'crevasse';
      }

      row.push({
        c,
        r,
        terrain,
        structure: (r === centerR && c === centerC) ? 'outpost' : null,
        pulse: Math.random() * Math.PI * 2,
      });
    }
    grid.push(row);
  }
}

function initSnow() {
  snowflakes = [];
  for (let i = 0; i < 110; i++) {
    snowflakes.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1 + Math.random() * 2.2,
      vx: -15 - Math.random() * 25,
      vy: 25 + Math.random() * 45,
      alpha: 0.3 + Math.random() * 0.6,
    });
  }
}

// Resize Canvas
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Potentiometer Controls
function setPotentiometer(val) {
  state.potentiometer = Math.max(0, Math.min(100, Math.round(val)));
  updatePotentiometerUI();
}

function updatePotentiometerUI() {
  const p = state.potentiometer;
  ui.potSlider.value = p;
  ui.wiperContact.style.left = `${p}%`;
  const angle = -135 + (p / 100) * 270;
  ui.dialNeedle.style.transform = `rotate(${angle}deg)`;

  let zone = 'OPTIMAL';
  let color = '#10b981';
  if (p < 35) {
    zone = 'CRYO';
    color = '#38bdf8';
  } else if (p > 70) {
    zone = 'OVERDRIVE';
    color = '#ef4444';
  }
  ui.potReadout.textContent = `${p}% • ${zone}`;
  ui.potReadout.style.color = color;

  const motorA = 100 - p;
  const motorB = p;
  const stable = p >= 45 && p <= 55;
  ui.motorAVal.textContent = `${motorA}%`;
  ui.motorAFill.style.width = `${motorA}%`;
  ui.motorBVal.textContent = `${motorB}%`;
  ui.motorBFill.style.width = `${motorB}%`;
  ui.motorSplit.textContent = `Bridges: ${stable ? 'STABLE (45–55% Sync)' : 'UNSTABLE — Balance Motors!'}`;
  ui.motorSplit.style.color = stable ? '#10b981' : '#f59e0b';
}

ui.potSlider.addEventListener('input', (e) => setPotentiometer(Number(e.target.value)));

let draggingWiper = false;
function updateWiperFromMouse(e) {
  const rect = ui.wiperTrack.getBoundingClientRect();
  const ratio = (e.clientX - rect.left) / rect.width;
  setPotentiometer(ratio * 100);
}
ui.wiperTrack.addEventListener('mousedown', (e) => {
  draggingWiper = true;
  updateWiperFromMouse(e);
});
window.addEventListener('mousemove', (e) => {
  if (draggingWiper) updateWiperFromMouse(e);
});
window.addEventListener('mouseup', () => { draggingWiper = false; });

let draggingDial = false;
let dialStartY = 0;
let dialStartVal = 50;
ui.potDial.addEventListener('mousedown', (e) => {
  draggingDial = true;
  dialStartY = e.clientY;
  dialStartVal = state.potentiometer;
});
window.addEventListener('mousemove', (e) => {
  if (!draggingDial) return;
  const delta = (dialStartY - e.clientY) * 0.7;
  setPotentiometer(dialStartVal + delta);
});
window.addEventListener('mouseup', () => { draggingDial = false; });

ui.potDial.addEventListener('wheel', (e) => {
  e.preventDefault();
  setPotentiometer(state.potentiometer + (e.deltaY < 0 ? 2 : -2));
}, { passive: false });

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (state.gameOver || !state.running) return;
  if (e.key === 'q' || e.key === 'Q' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    setPotentiometer(state.potentiometer - 5);
  }
  if (e.key === 'e' || e.key === 'E' || e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
    setPotentiometer(state.potentiometer + 5);
  }
  if (e.key === ' ') {
    e.preventDefault();
    togglePause();
  }
  if (e.key === 'Escape') selectTool('inspect');
});

// Build Tool Selection
function selectTool(tool) {
  state.selectedTool = tool;
  ui.buildButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
  if (tool === 'inspect') {
    ui.buildHint.textContent = 'Hover or click tiles to inspect';
  } else {
    const s = STRUCTURES[tool];
    ui.buildHint.textContent = `Placing ${s.name} (${s.cost} ❄️) — ${s.desc}`;
  }
}

ui.buildButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectTool(btn.dataset.tool));
});

// System Buttons
function togglePause() {
  state.paused = !state.paused;
  ui.btnPause.textContent = state.paused ? '▶️ Resume' : '⏸️ Pause';
}
ui.btnPause.addEventListener('click', togglePause);

ui.btnSpeed.addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
  ui.btnSpeed.textContent = `⏩ ${state.speed}x`;
});

ui.btnRestart.addEventListener('click', () => {
  movingObstacles = [];
  bridgePulses = [];
  initGame();
});

ui.btnHelp.addEventListener('click', () => {
  state.paused = true;
  ui.btnPause.textContent = '▶️ Resume';
  showModal(
    '🏔️ EXPEDITION GUIDE',
    'Balance your Glacier Potentiometer to survive 10 Alpine Days.',
    [
      'Potentiometer (Q / E or Dial): 0-35% saves Power & Ice but drops Core Heat. 35-70% is Optimal. 70-100% boosts Heat & Drills but melts Glacier Stability.',
      'Ice Drills (15 ❄️): Mine Ice Cores. Place on 💎 Crystal Veins for 2x output.',
      'Wind Turbines (20 ❄️): Generate Power, especially during Gales & Blizzards.',
      'Geo Taps (30 ❄️): Must be placed on 🔥 Geothermal Vents for steady Power + Heat.',
      'Cryo-Stabilizers (25 ❄️): Use Power to restore Glacier Stability.',
    ],
    'RESUME',
    () => {
      ui.modal.classList.add('hidden');
      state.paused = false;
      ui.btnPause.textContent = '⏸️ Pause';
    }
  );
});

// Canvas Grid Geometry
function getGridMetrics() {
  const padX = 48;
  const padY = 34;
  const availW = canvas.width - padX * 2;
  const availH = canvas.height - padY * 2;
  const tileSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
  const startX = Math.floor((canvas.width - tileSize * GRID_COLS) / 2);
  const startY = Math.floor((canvas.height - tileSize * GRID_ROWS) / 2);
  return { tileSize, startX, startY };
}

function getPolarityStatus(tile) {
  if (tile.structure !== 'posBlock' && tile.structure !== 'negBlock') return null;
  const opposite = tile.structure === 'posBlock' ? 'negBlock' : 'posBlock';
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let hasOpposite = false;
  let hasSame = false;
  for (const [dr, dc] of dirs) {
    const nr = tile.r + dr;
    const nc = tile.c + dc;
    if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
      const n = grid[nr][nc];
      if (n.structure === opposite) hasOpposite = true;
      if (n.structure === tile.structure) hasSame = true;
    }
  }
  if (hasOpposite) return 'paired';
  if (hasSame) return 'conflict';
  return 'unpaired';
}

function getTileAt(mx, my) {
  const { tileSize, startX, startY } = getGridMetrics();
  const c = Math.floor((mx - startX) / tileSize);
  const r = Math.floor((my - startY) / tileSize);
  if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
    return grid[r][c];
  }
  return null;
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  hoverTile = getTileAt(mx, my);

  if (hoverTile) {
    let terrainLabel = 'Solid Ice';
    if (hoverTile.terrain === 'crystal') terrainLabel = '💎 Crystal Vein (2x Drill)';
    if (hoverTile.terrain === 'vent') terrainLabel = '🔥 Geothermal Vent';
    if (hoverTile.terrain === 'crevasse') terrainLabel = '🕳️ Deep Crevasse (Unbuildable)';

    let html = `<strong>${terrainLabel}</strong>`;
    if (hoverTile.structure) {
      const s = STRUCTURES[hoverTile.structure];
      html += `<br/>${s.icon} ${s.name}`;
      if (hoverTile.structure === 'bridge') {
        const vLabel = hoverTile.voltage === 25 ? 'LOW (25%)' : hoverTile.voltage === 50 ? 'MED (50%)' : 'HIGH (85%)';
        html += `<br/><span style="color:#f59e0b">⚡ Voltage Tap: ${vLabel} (Click to cycle)</span>`;
      }
      if (hoverTile.structure === 'posBlock' || hoverTile.structure === 'negBlock') {
        const pStatus = getPolarityStatus(hoverTile);
        const pText = pStatus === 'paired' ? '✅ Paired (+1.5 ⚡, +Stability)' : pStatus === 'conflict' ? '⚠️ Same-Polarity Conflict!' : '⏳ Unpaired (Place opposite adjacent)';
        const pColor = pStatus === 'paired' ? '#10b981' : pStatus === 'conflict' ? '#ef4444' : '#f59e0b';
        html += `<br/><span style="color:${pColor}">${pText}</span>`;
      }
      html += `<br/><span style="color:#8ab4d6">${s.desc}</span>`;
    }
    ui.tooltip.innerHTML = html;
    ui.tooltip.style.left = `${Math.min(mx + 14, canvas.width - 230)}px`;
    ui.tooltip.style.top = `${Math.min(my + 14, canvas.height - 90)}px`;
    ui.tooltip.classList.remove('hidden');
  } else {
    ui.tooltip.classList.add('hidden');
  }
});

canvas.addEventListener('mouseleave', () => {
  hoverTile = null;
  ui.tooltip.classList.add('hidden');
});

canvas.addEventListener('click', (e) => {
  if (state.gameOver || !state.running) return;
  const rect = canvas.getBoundingClientRect();
  const tile = getTileAt(e.clientX - rect.left, e.clientY - rect.top);
  if (!tile) return;

  const tool = state.selectedTool;

  // Clicking an existing Crevasse Bridge cycles its electrical voltage tap
  if (tile.structure === 'bridge' && (tool === 'inspect' || tool === 'bridge')) {
    tile.voltage = tile.voltage === 25 ? 50 : tile.voltage === 50 ? 85 : 25;
    showBanner(`🌉 Crevasse Bridge voltage set to ${tile.voltage}%`);
    return;
  }

  if (tool === 'inspect') return;

  if (tool === 'bridge') {
    if (tile.terrain !== 'crevasse') {
      showBanner('Crevasse Bridge must be placed on a Deep Crevasse!');
      return;
    }
  } else if (tile.terrain === 'crevasse') {
    showBanner('Cannot build on a deep crevasse! Use a Crevasse Bridge.');
    return;
  }

  if (tile.structure) {
    showBanner('Tile already occupied!');
    return;
  }
  if (tool === 'geothermal' && tile.terrain !== 'vent') {
    showBanner('Geo Tap must be placed on a Geothermal Vent!');
    return;
  }

  const struct = STRUCTURES[tool];
  if (state.ice < struct.cost) {
    showBanner(`Not enough Ice Cores! Need ${struct.cost} ❄️`);
    return;
  }

  state.ice -= struct.cost;
  tile.structure = tool;
  if (tool === 'bridge') {
    tile.voltage = 50;
  }
  if (tool === 'posBlock' || tool === 'negBlock') {
    if (getPolarityStatus(tile) === 'paired') {
      // Find nearest unoccupied crevasse tile to bridge
      let bestCrevasse = null;
      let bestDist = Infinity;
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const t = grid[r][c];
          if (t.terrain === 'crevasse' && !t.structure) {
            const d = Math.abs(t.r - tile.r) + Math.abs(t.c - tile.c);
            if (d < bestDist) {
              bestDist = d;
              bestCrevasse = t;
            }
          }
        }
      }
      if (bestCrevasse) {
        bestCrevasse.structure = 'bridge';
        bestCrevasse.voltage = 50;
        const { tileSize, startX, startY } = getGridMetrics();
        bridgePulses.push({
          x: startX + bestCrevasse.c * tileSize + tileSize / 2,
          y: startY + bestCrevasse.r * tileSize + tileSize / 2,
          life: 1.8,
          maxLife: 1.8,
          label: '⚡ STABLE BRIDGE!',
        });
        showBanner('🌉 Opposite polarity paired! Ice Bridge formed across crevasse!');
        playConnectSound();
      } else {
        showBanner('✅ Polarity blocks paired!');
        playConnectSound();
      }
    } else if (getPolarityStatus(tile) === 'conflict') {
      const { tileSize, startX, startY } = getGridMetrics();
      bridgePulses.push({
        x: startX + tile.c * tileSize + tileSize / 2,
        y: startY + tile.r * tileSize + tileSize / 2,
        life: 1.8,
        maxLife: 1.8,
        label: '⚠️ POLARITY CONFLICT!',
        color: '#ef4444',
      });
      showBanner('⚠️ Polarity Conflict! Same-polarity blocks drain Glacier Stability!');
      playWarningSound();
    }
  }
  if (tool === 'capacitor') {
    state.maxPower += 50;
    state.power = Math.min(state.maxPower, state.power + 20);
  }
  // Tutorial Room progression
  if (state.tutorialStep === 0) {
    if (state.potentiometer >= 45 && state.potentiometer <= 55) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= 2.5) {
        state.tutorialStep = 1;
        state.challengeProgress = 0;
        showBanner('🎓 Tutorial Step 2: Place ➕ and ➖ blocks adjacent to form an Ice Bridge!');
      }
    } else {
      state.challengeProgress = 0;
    }
    updateHUD();
    return;
  }

  if (state.tutorialStep === 1) {
    // Advances automatically when player pairs + and - blocks (handled in click handler),
    // or if they already have a paired block on the grid
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (getPolarityStatus(grid[r][c]) === 'paired') {
          state.tutorialStep = 2;
          state.challengeProgress = 0;
          showBanner('🎉 Tutorial Complete! Welcome to Level 1: Bridge Calibration!');
          updateHUD();
          return;
        }
      }
    }
    updateHUD();
    return;
  }

  if (!state.bridgesMilestoneDone && stableBridgeCount >= 2) {
    state.bridgesMilestoneDone = true;
    state.ice += 25;
    state.power = Math.min(state.maxPower, state.power + 20);
    showBanner('🏆 STABLE BRIDGES COMPLETE! +25 ❄️ Ice Cores & +20 ⚡ Power!');
  }

  // Twin-Motor Voltage Challenge (requires electrical power to sync)
  if (state.tutorialStep === 0) {
    ui.chTitle.textContent = '🎓 TUTORIAL 1/2: BASIC POTENTIOMETER';
    ui.chTarget.textContent = 'Move Wiper or press Q/E to balance Motors at 45–55%';
    ui.chFill.style.width = `${Math.min(100, (state.challengeProgress / 2.5) * 100)}%`;
    return;
  }
  if (state.tutorialStep === 1) {
    ui.chTitle.textContent = '🎓 TUTORIAL 2/2: POLARITY PAIRING';
    ui.chTarget.textContent = 'Place a ➕ Pos Block next to a ➖ Neg Block';
    ui.chFill.style.width = '50%';
    return;
  }

  const ch = CHALLENGES[state.challengeIndex];
  if (ch) {
    const polarityReady = state.level < 2 || (pairedPolarity >= 2 && conflictPolarity === 0);
    const inRange = state.power > 0.5 && polarityReady && Math.abs(state.potentiometer - ch.targetB) <= 5;
    if (inRange) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= ch.duration) {
        state.ice += 15;
        state.stability = Math.min(100, state.stability + 10);
        showBanner(`🎯 Challenge "${ch.name}" Complete! +15 ❄️, +10% Stability`);
        playLevelCompleteSound();
        state.challengeIndex += 1;
        state.challengeProgress = 0;
        if (state.level === 1 && state.challengeIndex >= 3) {
          state.level = 2;
          state.paused = true;
          ui.btnPause.textContent = '▶️ Resume';
          showModal(
            '🏔️ LEVEL 2: GLACIAL RIDGE',
            'You have reached the upper alpine ridge! The environment is now far more treacherous:',
            [
              'Moving Snow Cornices: Shifting snowdrifts on the cliffs shed icy gusts across the outer icefield.',
              'Dangerous Icy Surroundings: Heat loss is +25% faster—keep Geo Taps, Wind Turbines, and Stable Bridges active.',
              'Complete the remaining Twin-Motor Voltage Challenges to stabilize the Glacier!',
            ],
            'ENTER LEVEL 2',
            () => {
              ui.modal.classList.add('hidden');
              state.paused = false;
              ui.btnPause.textContent = '⏸️ Pause';
            }
          );
          return;
        }
        if (state.challengeIndex >= CHALLENGES.length) {
          endGame(true, 'All 10 Twin-Motor Voltage Challenges Completed! The Glacier is stabilized.');
          return;
        }
      }
    } else {
      state.challengeProgress = Math.max(0, state.challengeProgress - simDt * 0.4);
    }
  }

  updateHUD();
});

// Simulation Loop
function update(dt) {
  if (!state.running || state.paused || state.gameOver) return;

  const simDt = dt * state.speed;
  state.timeRemaining = Math.max(0, state.timeRemaining - simDt);
  state.score += simDt * 2;
  if (state.timeRemaining <= 0) {
    endGame(false, 'Time expired! The 2-minute expedition window closed.');
    return;
  }

  // Banner timer
  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) ui.eventBanner.classList.add('hidden');
  }

  // Day progression
  state.dayProgress += simDt;
  if (state.dayProgress >= DAY_DURATION) {
    state.dayProgress -= DAY_DURATION;
    state.day += 1;
    if (state.day > MAX_DAYS) {
      endGame(true, 'Expedition Complete! You survived 10 Alpine Days and stabilized the Glacier.');
      return;
    }
    showBanner(`☀️ Alpine Day ${state.day} of ${MAX_DAYS} begins!`);
  }

  // Weather changes
  state.weatherTimer -= simDt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = 15 + Math.random() * 12;
    const next = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
    if (next.id !== state.weather.id) {
      state.weather = next;
      showBanner(`Weather Shift: ${next.icon} ${next.name} (${next.effect})`);
    }
  }

  // Count structures
  let drills = 0, crystalDrills = 0, turbines = 0, geos = 0, stabilizers = 0;
  let bridgePower = 0, bridgeHeat = 0, bridgeMelt = 0, stableBridgeCount = 0;
  let pairedPolarity = 0, conflictPolarity = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const t = grid[r][c];
      if (t.structure === 'drill') {
        if (t.terrain === 'crystal') crystalDrills++;
        else drills++;
      } else if (t.structure === 'turbine') turbines++;
      else if (t.structure === 'geothermal') geos++;
      else if (t.structure === 'stabilizer') stabilizers++;
      else if (t.structure === 'posBlock' || t.structure === 'negBlock') {
        const st = getPolarityStatus(t);
        if (st === 'paired') pairedPolarity++;
        else if (st === 'conflict') conflictPolarity++;
      }
      else if (t.structure === 'bridge') {
        const v = (t.voltage || 50) / 100;
        const bridgesStable = state.potentiometer >= 45 && state.potentiometer <= 55;
        if (bridgesStable) {
          stableBridgeCount++;
          bridgePower += 0.6 + v * 1.4;
          bridgeHeat += v * 0.6;
        } else {
          bridgePower += 0.15;
          bridgeMelt += 0.55;
        }
      }
    }
  }

  const pot = state.potentiometer / 100; // 0.0 to 1.0

  // Power balance (limited electrical energy — requires turbines, geo taps, or paired polarity)
  const powerGen = (turbines * 2.1 * state.weather.windMult) + (geos * 3.0) + bridgePower + (pairedPolarity * 0.75);
  const potDrain = 1.2 + pot * 4.8;
  const stabDrain = stabilizers * 1.4;
  const netPower = powerGen - potDrain - stabDrain;
  state.netPower = netPower;
  state.power = Math.max(0, Math.min(state.maxPower, state.power + netPower * simDt));

  // Effective potentiometer (drops if out of power)
  const effectivePot = state.power > 0.5 ? pot : pot * 0.2;

  // Ice Core mining
  const drillSpeed = 0.4 + effectivePot * 1.1;
  const iceGain = (drills * 0.9 + crystalDrills * 1.9) * drillSpeed + 0.25;
  state.ice += iceGain * simDt;

  // Core Heat balance (Level 2 icy surroundings increase heat loss by 25%)
  const levelHeatMult = state.level >= 2 ? 1.25 : 1.0;
  const heatGen = effectivePot * 5.2 + geos * 0.8 + bridgeHeat;
  const heatLoss = 2.4 * state.weather.heatLoss * levelHeatMult;
  state.heat = Math.max(0, Math.min(100, state.heat + (heatGen - heatLoss) * simDt));

  // Level 2: Continuously moving shearing snow cornices hazard & obstacle spawning
  if (state.level >= 2) {
    state.corniceTimer -= simDt;
    if (state.corniceTimer <= 0) {
      state.corniceTimer = 9 + Math.random() * 5;
      const fromLeft = Math.random() < 0.5;
      movingObstacles.push({
        x: fromLeft ? 10 : canvas.width - 10,
        y: 80 + Math.random() * Math.max(120, canvas.height - 160),
        vx: fromLeft ? (85 + Math.random() * 45) : -(85 + Math.random() * 45),
        vy: (Math.random() - 0.5) * 20,
        r: 14,
      });
      showBanner('❄️ Shearing Snow Cornice! Moving ice chunk approaching!');
    }
  }

  // Collision detection between moving obstacles, bridges, and structures
  const { tileSize, startX, startY } = getGridMetrics();
  for (let i = movingObstacles.length - 1; i >= 0; i--) {
    const ob = movingObstacles[i];
    ob.x += ob.vx * simDt;
    ob.y += ob.vy * simDt;

    if (ob.x < -30 || ob.x > canvas.width + 30 || ob.y < -30 || ob.y > canvas.height + 30) {
      movingObstacles.splice(i, 1);
      continue;
    }

    // Check collision with grid structures / bridges
    const c = Math.floor((ob.x - startX) / tileSize);
    const r = Math.floor((ob.y - startY) / tileSize);
    if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
      const hitTile = grid[r][c];
      if (hitTile.structure && hitTile.structure !== 'outpost') {
        const hitX = startX + c * tileSize + tileSize / 2;
        const hitY = startY + r * tileSize + tileSize / 2;
        if (hitTile.structure === 'bridge') {
          const bridgesStable = state.potentiometer >= 45 && state.potentiometer <= 55;
          if (bridgesStable) {
            state.ice += 5;
            bridgePulses.push({ x: hitX, y: hitY, life: 1.2, maxLife: 1.2, label: '🛡️ DEFLECTED (+5 ❄️)' });
          } else {
            state.stability = Math.max(0, state.stability - 8);
            bridgePulses.push({ x: hitX, y: hitY, life: 1.4, maxLife: 1.4, label: '⚠️ BRIDGE HIT (-8%)', color: '#ef4444' });
          }
        } else {
          state.stability = Math.max(0, state.stability - 5);
          bridgePulses.push({ x: hitX, y: hitY, life: 1.4, maxLife: 1.4, label: '💥 IMPACT (-5%)', color: '#ef4444' });
        }
        movingObstacles.splice(i, 1);
      }
    }
  }

  // Glacier Stability balance
  const meltRate = (Math.max(0, (effectivePot - 0.55) * 4.8) + bridgeMelt + (conflictPolarity * 0.35)) * state.weather.meltMult;
  const stabGain = (state.power > 1 ? stabilizers * 1.6 : 0) + (pairedPolarity * 0.25) + (effectivePot < 0.4 ? 0.45 : 0);
  state.stability = Math.max(0, Math.min(100, state.stability + (stabGain - meltRate) * simDt));

  // Check Lose Conditions
  if (state.heat <= 0) {
    endGame(false, 'Core Heat reached 0%. Alpine Outpost #04 froze over in the icefield.');
    return;
  }
  if (state.stability <= 0) {
    endGame(false, 'Glacier Stability reached 0%. The icefield fractured beneath the outpost!');
    return;
  }

  // Tutorial Room progression
  if (state.tutorialStep === 0) {
    if (state.potentiometer >= 45 && state.potentiometer <= 55) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= 2.5) {
        state.tutorialStep = 1;
        state.challengeProgress = 0;
        showBanner('🎓 Tutorial Step 2: Place ➕ and ➖ blocks adjacent to form an Ice Bridge!');
      }
    } else {
      state.challengeProgress = 0;
    }
    updateHUD();
    return;
  }

  if (state.tutorialStep === 1) {
    // Advances automatically when player pairs + and - blocks (handled in click handler),
    // or if they already have a paired block on the grid
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (getPolarityStatus(grid[r][c]) === 'paired') {
          state.tutorialStep = 2;
          state.challengeProgress = 0;
          showBanner('🎉 Tutorial Complete! Welcome to Level 1: Bridge Calibration!');
          updateHUD();
          return;
        }
      }
    }
    updateHUD();
    return;
  }

  if (!state.bridgesMilestoneDone && stableBridgeCount >= 2) {
    state.bridgesMilestoneDone = true;
    state.ice += 25;
    state.power = Math.min(state.maxPower, state.power + 20);
    showBanner('🏆 STABLE BRIDGES COMPLETE! +25 ❄️ Ice Cores & +20 ⚡ Power!');
  }

  // Twin-Motor Voltage Challenge (requires electrical power to sync)
  if (state.tutorialStep === 0) {
    ui.chTitle.textContent = '🎓 TUTORIAL 1/2: BASIC POTENTIOMETER';
    ui.chTarget.textContent = 'Move Wiper or press Q/E to balance Motors at 45–55%';
    ui.chFill.style.width = `${Math.min(100, (state.challengeProgress / 2.5) * 100)}%`;
    return;
  }
  if (state.tutorialStep === 1) {
    ui.chTitle.textContent = '🎓 TUTORIAL 2/2: POLARITY PAIRING';
    ui.chTarget.textContent = 'Place a ➕ Pos Block next to a ➖ Neg Block';
    ui.chFill.style.width = '50%';
    return;
  }

  const ch = CHALLENGES[state.challengeIndex];
  if (ch) {
    const polarityReady = state.level < 2 || (pairedPolarity >= 2 && conflictPolarity === 0);
    const inRange = state.power > 0.5 && polarityReady && Math.abs(state.potentiometer - ch.targetB) <= 5;
    if (inRange) {
      state.challengeProgress += simDt;
      if (state.challengeProgress >= ch.duration) {
        state.ice += 15;
        state.stability = Math.min(100, state.stability + 10);
        showBanner(`🎯 Challenge "${ch.name}" Complete! +15 ❄️, +10% Stability`);
        playLevelCompleteSound();
        state.challengeIndex += 1;
        state.challengeProgress = 0;
        if (state.level === 1 && state.challengeIndex >= 3) {
          state.level = 2;
          state.paused = true;
          ui.btnPause.textContent = '▶️ Resume';
          showModal(
            '🏔️ LEVEL 2: GLACIAL RIDGE',
            'You have reached the upper alpine ridge! The environment is now far more treacherous:',
            [
              'Moving Snow Cornices: Shifting snowdrifts on the cliffs shed icy gusts across the outer icefield.',
              'Dangerous Icy Surroundings: Heat loss is +25% faster—keep Geo Taps, Wind Turbines, and Stable Bridges active.',
              'Complete the remaining Twin-Motor Voltage Challenges to stabilize the Glacier!',
            ],
            'ENTER LEVEL 2',
            () => {
              ui.modal.classList.add('hidden');
              state.paused = false;
              ui.btnPause.textContent = '⏸️ Pause';
            }
          );
          return;
        }
        if (state.challengeIndex >= CHALLENGES.length) {
          endGame(true, 'All 10 Twin-Motor Voltage Challenges Completed! The Glacier is stabilized.');
          return;
        }
      }
    } else {
      state.challengeProgress = Math.max(0, state.challengeProgress - simDt * 0.4);
    }
  }

  updateHUD();
}

function updateHUD() {
  ui.ice.textContent = Math.floor(state.ice);
  const net = state.netPower || 0;
  const netStr = `${net >= 0 ? '+' : ''}${net.toFixed(1)}/s`;
  ui.power.textContent = `${Math.floor(state.power)}/${state.maxPower} (${netStr})`;
  ui.power.style.color = state.power < 15 ? '#ef4444' : net < 0 ? '#f59e0b' : '#e2f1ff';
  ui.heat.textContent = `${Math.round(state.heat)}%`;
  ui.stability.textContent = `${Math.round(state.stability)}%`;
  ui.level.textContent = state.tutorialStep < 2 ? 'TUTORIAL' : `LEVEL ${state.level}`;
  ui.score.textContent = Math.floor(state.score);
  const mins = String(Math.floor(state.timeRemaining / 60)).padStart(2, '0');
  const secs = String(Math.floor(state.timeRemaining % 60)).padStart(2, '0');
  ui.timer.textContent = `${mins}:${secs}`;
  ui.timer.style.color = state.timeRemaining <= 20 ? '#ef4444' : '#e2f1ff';
  ui.day.textContent = `DAY ${state.day} / ${MAX_DAYS}`;

  ui.heat.style.color = state.heat < 25 ? '#ef4444' : state.heat < 45 ? '#f59e0b' : '#e2f1ff';
  ui.stability.style.color = state.stability < 25 ? '#ef4444' : state.stability < 45 ? '#f59e0b' : '#e2f1ff';

  ui.weatherIcon.textContent = state.weather.icon;
  ui.weatherName.textContent = state.weather.name;
  ui.weatherEffect.textContent = state.weather.effect;

  if (state.tutorialStep === 0) {
    ui.chTitle.textContent = '🎓 TUTORIAL 1/2: BASIC POTENTIOMETER';
    ui.chTarget.textContent = 'Move Wiper or press Q/E to balance Motors at 45–55%';
    ui.chFill.style.width = `${Math.min(100, (state.challengeProgress / 2.5) * 100)}%`;
    return;
  }
  if (state.tutorialStep === 1) {
    ui.chTitle.textContent = '🎓 TUTORIAL 2/2: POLARITY PAIRING';
    ui.chTarget.textContent = 'Place a ➕ Pos Block next to a ➖ Neg Block';
    ui.chFill.style.width = '50%';
    return;
  }

  const ch = CHALLENGES[state.challengeIndex];
  if (ch) {
    const targetA = 100 - ch.targetB;
    ui.chTitle.textContent = `🎯 CHALLENGE ${state.challengeIndex + 1}/${CHALLENGES.length}: ${ch.name.toUpperCase()}`;
    ui.chTarget.textContent = state.level >= 2
      ? `Target: A ${targetA}% / B ${ch.targetB}% (±5%) + Paired ➕/➖`
      : `Target: Motor A ${targetA}% / Motor B ${ch.targetB}% (±5%)`;
    ui.chFill.style.width = `${Math.min(100, (state.challengeProgress / ch.duration) * 100)}%`;
  }
}

function showBanner(msg) {
  ui.eventBanner.textContent = msg;
  ui.eventBanner.classList.remove('hidden');
  bannerTimer = 4.5;
}

function showModal(title, desc, listItems, btnText, onConfirm, secText = null, onSec = null) {
  ui.modalTitle.textContent = title;
  ui.modalDesc.innerHTML = desc;
  ui.modalList.innerHTML = listItems.map((i) => `<li>${i}</li>`).join('');
  ui.modalBtn.textContent = btnText;
  ui.modalBtn.onclick = onConfirm;
  if (secText && onSec) {
    ui.modalSecBtn.textContent = secText;
    ui.modalSecBtn.onclick = onSec;
    ui.modalSecBtn.classList.remove('hidden');
  } else {
    ui.modalSecBtn.classList.add('hidden');
  }
  ui.modal.classList.remove('hidden');
}

function endGame(victory, reason) {
  state.gameOver = true;
  if (victory) playLevelCompleteSound();
  else playWarningSound();

  const stats = [
    `Score: ${Math.floor(state.score)} 🏆`,
    `Level Reached: ${state.level}`,
    `Final Ice Cores: ${Math.floor(state.ice)} ❄️`,
    `Final Core Heat: ${Math.round(state.heat)}% 🔥 | Stability: ${Math.round(state.stability)}% 🧊`,
  ];

  if (victory) {
    showModal(
      '🏆 EXPEDITION VICTORY',
      reason,
      stats,
      'NEXT LEVEL (LEVEL 2)',
      () => {
        ui.modal.classList.add('hidden');
        initGame();
        state.tutorialStep = 2;
        state.level = 2;
        state.challengeIndex = 3;
        updateHUD();
      },
      'RESTART',
      () => {
        ui.modal.classList.add('hidden');
        initGame();
      }
    );
  } else {
    showModal(
      '❄️ OUTPOST LOST',
      reason,
      stats,
      'RESTART',
      () => {
        ui.modal.classList.add('hidden');
        initGame();
      }
    );
  }
}

// Rendering
function drawAlpineBackground(time) {
  const w = canvas.width;
  const h = canvas.height;

  // 1. Deep Alpine Twilight Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#040c18');
  skyGrad.addColorStop(0.45, '#0b2239');
  skyGrad.addColorStop(1, '#153b5c');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle Aurora Borealis
  const auroraGrad = ctx.createLinearGradient(0, h * 0.05, w, h * 0.35);
  auroraGrad.addColorStop(0, 'rgba(16, 185, 129, 0.04)');
  auroraGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.10)');
  auroraGrad.addColorStop(1, 'rgba(16, 185, 129, 0.03)');
  ctx.fillStyle = auroraGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.18);
  for (let x = 0; x <= w; x += 60) {
    const wave = Math.sin(x * 0.004 + time * 0.0006) * 22;
    ctx.lineTo(x, h * 0.16 + wave);
  }
  ctx.lineTo(w, h * 0.38);
  ctx.lineTo(0, h * 0.38);
  ctx.closePath();
  ctx.fill();

  // 2. Distant Snowy Mountain Range
  ctx.fillStyle = '#102a43';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.65);
  const farPeaks = [
    [0.08, 0.32], [0.18, 0.44], [0.30, 0.24], [0.42, 0.42],
    [0.55, 0.20], [0.68, 0.38], [0.80, 0.26], [0.92, 0.40], [1.0, 0.30]
  ];
  for (const [px, py] of farPeaks) {
    ctx.lineTo(w * px, h * py);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Snow caps on distant peaks
  ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
  for (let i = 0; i < farPeaks.length - 1; i += 2) {
    const [px, py] = farPeaks[i];
    ctx.beginPath();
    ctx.moveTo(w * px, h * py);
    ctx.lineTo(w * (px - 0.04), h * (py + 0.09));
    ctx.lineTo(w * (px + 0.045), h * (py + 0.08));
    ctx.closePath();
    ctx.fill();
  }

  // 3. Sweeping Glaciers flowing between valleys
  const glacierGrad = ctx.createLinearGradient(0, h * 0.35, 0, h * 0.85);
  glacierGrad.addColorStop(0, 'rgba(125, 211, 252, 0.35)');
  glacierGrad.addColorStop(1, 'rgba(14, 165, 233, 0.12)');
  ctx.fillStyle = glacierGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.22, h * 0.42);
  ctx.quadraticCurveTo(w * 0.35, h * 0.58, w * 0.48, h * 0.78);
  ctx.lineTo(w * 0.68, h * 0.78);
  ctx.quadraticCurveTo(w * 0.58, h * 0.55, w * 0.64, h * 0.38);
  ctx.closePath();
  ctx.fill();

  // 4. Midground Snow-Covered Cliffs (Left & Right)
  ctx.fillStyle = '#0c1f33';
  // Left cliff
  ctx.beginPath();
  ctx.moveTo(0, h * 0.42);
  ctx.lineTo(w * 0.14, h * 0.48);
  ctx.lineTo(w * 0.19, h * 0.72);
  ctx.lineTo(w * 0.12, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Left cliff snow cornice (moves dynamically in Level 2)
  const corniceShift = state.level >= 2 ? Math.sin(time * 0.0015) * 14 : 0;
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.41);
  ctx.lineTo(w * 0.145 + corniceShift, h * 0.475);
  ctx.lineTo(w * 0.13 + corniceShift * 0.6, h * 0.50);
  ctx.lineTo(0, h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Right cliff
  ctx.fillStyle = '#0c1f33';
  ctx.beginPath();
  ctx.moveTo(w, h * 0.38);
  ctx.lineTo(w * 0.85, h * 0.46);
  ctx.lineTo(w * 0.80, h * 0.74);
  ctx.lineTo(w * 0.88, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Right cliff snow cornice (moves dynamically in Level 2)
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.beginPath();
  ctx.moveTo(w, h * 0.37);
  ctx.lineTo(w * 0.845 - corniceShift, h * 0.455);
  ctx.lineTo(w * 0.86 - corniceShift * 0.6, h * 0.48);
  ctx.lineTo(w, h * 0.40);
  ctx.closePath();
  ctx.fill();

  // 5. Arched Ice Bridges spanning the glacial valley
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h * 0.58);
  ctx.quadraticCurveTo(w * 0.50, h * 0.46, w * 0.85, h * 0.56);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.60);
  ctx.quadraticCurveTo(w * 0.50, h * 0.49, w * 0.83, h * 0.58);
  ctx.stroke();

  // 6. Frozen Surroundings Mist
  const mistGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
  mistGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
  mistGrad.addColorStop(1, 'rgba(186, 230, 253, 0.14)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
}

function render(time, dt) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawAlpineBackground(time);

  // Draw Grid
  const { tileSize, startX, startY } = getGridMetrics();
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const tile = grid[r][c];
      const x = startX + c * tileSize;
      const y = startY + r * tileSize;
      const pad = 2;

      // Base tile color (semi-translucent to blend with alpine backdrop)
      let fill = 'rgba(19, 49, 77, 0.78)';
      if (tile.terrain === 'crystal') fill = 'rgba(22, 66, 102, 0.82)';
      if (tile.terrain === 'vent') fill = 'rgba(51, 34, 34, 0.82)';
      if (tile.terrain === 'crevasse') fill = 'rgba(5, 13, 23, 0.88)';

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, tileSize - pad * 2, tileSize - pad * 2, 6);
      ctx.fill();

      // Hover highlight
      if (hoverTile === tile) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Terrain icons
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (!tile.structure) {
        if (tile.terrain === 'crystal') {
          ctx.font = `${Math.floor(tileSize * 0.38)}px sans-serif`;
          ctx.fillText('💎', x + tileSize / 2, y + tileSize / 2);
        } else if (tile.terrain === 'vent') {
          ctx.font = `${Math.floor(tileSize * 0.38)}px sans-serif`;
          ctx.fillText('🔥', x + tileSize / 2, y + tileSize / 2);
        } else if (tile.terrain === 'crevasse') {
          ctx.font = `${Math.floor(tileSize * 0.32)}px sans-serif`;
          ctx.fillText('🕳️', x + tileSize / 2, y + tileSize / 2);
        }
      } else {
        // Structure icon
        const s = STRUCTURES[tile.structure];
        ctx.font = `${Math.floor(tileSize * 0.48)}px sans-serif`;
        ctx.fillText(s.icon, x + tileSize / 2, y + tileSize / 2);

        // Voltage arc indicator for Crevasse Bridge (reflects Motor A/B sync)
        if (tile.structure === 'bridge') {
          const bridgesStable = state.potentiometer >= 45 && state.potentiometer <= 55;
          ctx.strokeStyle = bridgesStable ? '#10b981' : (Math.sin(time * 0.02) > 0 ? '#ef4444' : '#f59e0b');
          ctx.lineWidth = bridgesStable ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + tileSize - 8);
          ctx.quadraticCurveTo(x + tileSize / 2, y + tileSize - 16, x + tileSize - 6, y + tileSize - 8);
          ctx.stroke();
          if (!bridgesStable) {
            ctx.font = '12px sans-serif';
            ctx.fillText('⚠️', x + tileSize - 12, y + 12);
          }
        }

        // Polarity Block pairing indicator
        if (tile.structure === 'posBlock' || tile.structure === 'negBlock') {
          const pStatus = getPolarityStatus(tile);
          ctx.strokeStyle = pStatus === 'paired' ? '#10b981' : pStatus === 'conflict' ? '#ef4444' : '#f59e0b';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 5, tileSize - 10, tileSize - 10);
          if (pStatus === 'conflict') {
            ctx.font = '12px sans-serif';
            ctx.fillText('⚠️', x + tileSize - 12, y + 12);
          }
        }
      }
    }
  }

  // Draw moving shearing cornice obstacles
  for (const ob of movingObstacles) {
    ctx.save();
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧊', ob.x, ob.y);
    ctx.restore();
  }

  // Visual confirmation pulses for newly created stable bridges
  for (let i = bridgePulses.length - 1; i >= 0; i--) {
    const p = bridgePulses[i];
    p.life -= dt;
    if (p.life <= 0) {
      bridgePulses.splice(i, 1);
      continue;
    }
    const progress = 1 - p.life / p.maxLife;
    const radius = 16 + progress * 44;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = p.color || '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = p.color ? '#fecaca' : '#a7f3d0';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.label, p.x, p.y - 18 - progress * 22);
    ctx.restore();
  }

  // Snowfall particles
  const windFactor = state.weather.id === 'blizzard' ? 2.8 : state.weather.id === 'gale' ? 2.0 : 1.0;
  ctx.fillStyle = '#e0f2fe';
  for (const f of snowflakes) {
    if (!state.paused) {
      f.x += f.vx * windFactor * dt;
      f.y += f.vy * windFactor * dt;
      if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
      if (f.x < 0) f.x = canvas.width;
    }
    ctx.globalAlpha = f.alpha;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;

  update(dt);
  render(timestamp, dt);
  requestAnimationFrame(loop);
}

// Start Modal
ui.modalBtn.onclick = () => {
  ensureAudio();
  ui.modal.classList.add('hidden');
  initGame();
};

initGame();
state.paused = true; // Wait for player to click START EXPEDITION
requestAnimationFrame(loop);
