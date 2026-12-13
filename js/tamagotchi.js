/**
 * てとらびふう ポケット - たまごっち風育成＆7人家族イベント＆ミニゲーム
 */

import { tamaSound } from './sound.js';
import { drawFullBodyDog, getGrowthStage } from './dogSprites.js';
import { MinigameManager, MINIGAME_LIST } from './minigames.js';

const SAVE_KEY = 'tetorabifu_tama_save_v1';

const PET_DEFS = [
  { id: 0, name: 'てとら', gender: '♂', breed: 'ポメラニアン', img: 'assets/tetora.jpg', ring: '#ffd166' },
  { id: 1, name: 'らびぃ', gender: '♂', breed: 'パピヨン', img: 'assets/rabi.jpg', ring: '#ff7597' },
  { id: 2, name: 'ふうか', gender: '♀', breed: 'ミニチュアダックス', img: 'assets/fuka.jpg', ring: '#8e7dff' },
];

// 指定された7人の家族（おとうさん、おかあさん、おにいさん、おじさん、おばさん、おじいさん、おばあさん）
const FAMILY = [
  {
    id: 'p2',
    name: 'おとうさん',
    img: 'assets/p2.jpg',
    gift: '特製ハンバーグ＆おさんぽ',
    msg: '「よしよし！ 特製ハンバーグを持ってきたぞ。たくさん食べな！」',
    effect: (pet, state) => { pet.hunger = Math.min(100, pet.hunger + 35); pet.happy = Math.min(100, pet.happy + 20); gainBond(pet, 20); state.coins += 20; },
  },
  {
    id: 'p3',
    name: 'おかあさん',
    img: 'assets/p3.jpg',
    gift: '愛情ごはん＆ブラッシング',
    msg: '「みんな元気にしてた？ 毛並みをふわふわにしてあげるわね♪」',
    effect: (pet) => { pet.hunger = Math.min(100, pet.hunger + 25); pet.happy = Math.min(100, pet.happy + 35); gainBond(pet, 25); },
  },
  {
    id: 'p1',
    name: 'おにいさん',
    img: 'assets/p1.jpg',
    gift: 'ボール遊び＆おこづかい',
    msg: '「おーい、ボール投げるぞ！ みんな元気いっぱいでいいな！」',
    effect: (pet, state) => { pet.happy = Math.min(100, pet.happy + 35); gainBond(pet, 22); state.coins += 35; },
  },
  {
    id: 'p5',
    name: 'おじさん',
    img: 'assets/p5.jpg',
    gift: 'おこづかい＆ごほうびおやつ',
    msg: '「よぉ、いい子にしてたか？ ほら、おやつ代を置いてくぜ！」',
    effect: (pet, state) => { pet.hunger = Math.min(100, pet.hunger + 15); gainBond(pet, 18); state.coins += 60; },
  },
  {
    id: 'p4',
    name: 'おばさん',
    img: 'assets/p4.jpg',
    gift: '記念写真撮影（アルバム追加）',
    msg: '「はいチーズ、カシャッ♪ とっても可愛い写真が撮れたわよ！」',
    effect: (pet, state) => {
      pet.happy = Math.min(100, pet.happy + 25);
      gainBond(pet, 25);
      captureBestShot(`おばさんが撮った ${pet.name}たちのベストショット📸`);
    },
  },
  {
    id: 'p6',
    name: 'おじいさん',
    img: 'assets/p6.jpg',
    gift: '縁側でのんびりお昼寝',
    msg: '「ほっほっほ、みんな可愛いのお。一緒に日向ぼっこしようかの。」',
    effect: (pet, state) => {
      state.pets.forEach((p) => { p.happy = Math.min(100, p.happy + 22); gainBond(p, 15); });
      state.poops = [];
    },
  },
  {
    id: 'p7',
    name: 'おばあさん',
    img: 'assets/p7.jpg',
    gift: 'ハイビスカス＆手づくりおやつ',
    msg: '「あらあら可愛いわね♪ ハイビスカスとおやつを持ってきたわよ。」',
    effect: (pet, state) => {
      state.pets.forEach((p) => { p.hunger = Math.min(100, p.hunger + 22); p.happy = Math.min(100, p.happy + 22); gainBond(p, 18); });
    },
  },
];

const FOODS = [
  { id: 'kibble', emoji: '🥣', name: 'カリカリごはん', desc: 'おなか +22', price: 0, hunger: 22, happy: 6, bond: 6 },
  { id: 'meat', emoji: '🍖', name: 'じゅわっとお肉', desc: 'おなか +40 / ごきげん +15', price: 25, hunger: 40, happy: 15, bond: 14 },
  { id: 'cake', emoji: '🍰', name: 'わんこケーキ', desc: 'おなか +25 / ごきげん +40', price: 40, hunger: 25, happy: 40, bond: 22 },
  { id: 'hibiscus_tea', emoji: '🌺', name: 'ハイビスカスおやつ', desc: '3匹みんなごきげん +30', price: 60, all: true, hunger: 20, happy: 30, bond: 20 },
];

const TITLES = ['あまえんぼ', 'げんきいっぱい', 'おうちの人気者', 'ハイビスカス天使', '伝説のてとらびふう'];

const ACTIONS = ['feed', 'clean', 'pet', 'play', 'family', 'album'];

// 画像ロード
const bgImg = new Image();
bgImg.src = 'assets/bg_ghibli.jpg';
const petImgs = PET_DEFS.map((p) => { const im = new Image(); im.src = p.img; return im; });
const famImgs = {};
FAMILY.forEach((f) => { const im = new Image(); im.src = f.img; famImgs[f.id] = im; });

const canvas = document.getElementById('tama-canvas');
const ctx = canvas.getContext('2d');

const state = {
  selectedPet: 0,
  focusedAction: 0,
  coins: 120,
  startedAt: Date.now(),
  lastSlotBonus: '', // 'YYYY-MM-DD-morning' など時間帯ボーナス重複防止
  pets: PET_DEFS.map((d, i) => ({
    ...d,
    hunger: 85,
    happy: 85,
    bond: 15,
    lv: 1,
    x: [0.22, 0.52, 0.78][i],
    y: [0.54, 0.74, 0.6][i],
    tx: [0.22, 0.52, 0.78][i],
    ty: [0.54, 0.74, 0.6][i],
    facing: i === 2 ? -1 : 1,
    pose: i === 2 ? 'lie' : 'walk',
    poseTimer: 4 + i * 2,
    bob: i * 1.7,
    jump: 0,
    moodEmoji: '',
    moodTimer: 0,
  })),
  playGroup: null, // { ids: [0, 1], cx, cy, timer } 2匹・3匹のじゃれあい状態
  nextPlayTimer: 12,
  poops: [], // { x, y }
  particles: [],
  album: [], // { img: dataURL, caption: string, time: string }
  cameraFlash: 0,
  visitCounts: {},
  activeVisitor: null,
  nextAutoVisit: 95, // ゆっくりペース（約95秒〜数分ごと）
  poopTimer: 240,    // 開いている間は4分に1回程度のゆっくりペース
  mode: 'room',
  mg: { x: 0.5, score: 0, timeLeft: 20, items: [], spawnTimer: 0 },
  w: 300,
  h: 300,
  time: 0,
  lastTime: 0,
};

function getTimePhase() {
  const now = new Date();
  const h = now.getHours();
  if (h >= 5 && h < 11) return { key: 'morning', icon: '🌅', label: 'あさ', greet: 'おはよう！' };
  if (h >= 11 && h < 16) return { key: 'noon', icon: '☀️', label: 'ひる', greet: 'こんにちは！' };
  if (h >= 16 && h < 19) return { key: 'evening', icon: '🌇', label: 'ゆうがた', greet: 'もうすぐ夕方だね♪' };
  return { key: 'night', icon: '🌙', label: 'よる', greet: 'こんばんは、もうすぐおやすみの時間だね💤' };
}

function getDaysTogether() {
  const diff = Math.max(0, Date.now() - (state.startedAt || Date.now()));
  return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
}

const minigame = new MinigameManager({
  getSelectedPet: () => state.pets[state.selectedPet],
  getPets: () => state.pets,
  spawnHearts: (x, y, c, e) => spawnHearts(x, y, c, e),
  onFinish: (res) => finishMinigame(res),
});

/* ==================== 成長・セーブ ==================== */
function gainBond(pet, amount) {
  const prevStage = getGrowthStage(pet.lv);
  pet.bond += amount;
  while (pet.bond >= 100) {
    pet.bond -= 100;
    pet.lv += 1;
    tamaSound.levelUp();
    const nextStage = getGrowthStage(pet.lv);
    if (nextStage.key !== prevStage.key) {
      // 赤ちゃん → こども → 成犬 への進化お祝い！
      pet.jump = 28;
      pet.pose = 'happy';
      pet.poseTimer = 3.5;
      pet.moodEmoji = '🎉';
      pet.moodTimer = 3.5;
      spawnHearts(pet.x * state.w, pet.y * state.h - 24, 18, '✨');
      setMsg(`🎉 おめでとう！ ${pet.name}が【${prevStage.label}】から【${nextStage.label}】に成長したよ！`);
      setTimeout(() => captureBestShot(`${pet.name}が${nextStage.label}に成長した記念日🎉`), 350);
    } else {
      setMsg(`✨ ${pet.name}（${nextStage.label}）が Lv.${pet.lv} に成長したよ！`);
      spawnHearts(pet.x * state.w, pet.y * state.h - 24, 10, '❤️');
    }
  }
}

function getTitle(lv) {
  return TITLES[Math.min(TITLES.length - 1, Math.floor((lv - 1) / 2))];
}

function saveState() {
  try {
    const payload = {
      coins: state.coins,
      startedAt: state.startedAt,
      lastSlotBonus: state.lastSlotBonus,
      pets: state.pets.map((p) => ({ hunger: p.hunger, happy: p.happy, bond: p.bond, lv: p.lv })),
      poops: state.poops,
      album: state.album,
      visitCounts: state.visitCounts,
      savedAt: Date.now(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch { /* ignore */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      applyTimeGreeting(0);
      return;
    }
    const data = JSON.parse(raw);
    if (typeof data.coins === 'number') state.coins = data.coins;
    if (typeof data.startedAt === 'number') state.startedAt = data.startedAt;
    if (typeof data.lastSlotBonus === 'string') state.lastSlotBonus = data.lastSlotBonus;
    if (Array.isArray(data.album)) state.album = data.album;
    if (Array.isArray(data.poops)) state.poops = data.poops;
    if (data.visitCounts) state.visitCounts = data.visitCounts;

    // 閉じていた間のリアル経過時間（時間単位）を計算してゆっくり反映
    const elapsedHours = data.savedAt ? Math.max(0, (Date.now() - data.savedAt) / (1000 * 60 * 60)) : 0;

    if (Array.isArray(data.pets)) {
      data.pets.forEach((sp, i) => {
        if (!state.pets[i]) return;
        // 1時間あたり おなか約6%、ごきげん約5% のゆるやか減少（最低10%で待ってくれる）
        const hungerDrop = elapsedHours * 6;
        const happyDrop = elapsedHours * 5;
        state.pets[i].hunger = Math.max(10, Math.min(100, (sp.hunger ?? 85) - hungerDrop));
        state.pets[i].happy = Math.max(10, Math.min(100, (sp.happy ?? 85) - happyDrop));
        state.pets[i].bond = sp.bond ?? 0;
        state.pets[i].lv = sp.lv ?? 1;
      });
    }

    // 3時間以上あいていたら 💩 が1〜2個増えていることも
    const addedPoops = Math.min(2, Math.floor(elapsedHours / 3.5));
    for (let i = 0; i < addedPoops && state.poops.length < 3; i++) {
      state.poops.push({ x: 0.18 + Math.random() * 0.64, y: 0.86 });
    }

    applyTimeGreeting(elapsedHours);
  } catch { /* ignore */ }
}

function applyTimeGreeting(elapsedHours) {
  const phase = getTimePhase();
  const now = new Date();
  const slotKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${phase.key}`;
  if (state.lastSlotBonus !== slotKey) {
    state.lastSlotBonus = slotKey;
    state.coins += 20;
    saveState();
    setMsg(`${phase.icon} ${phase.greet} ${phase.label}のログインボーナス +🪙20！`);
  } else if (elapsedHours >= 1) {
    setMsg(`${phase.icon} おかえりなさい！${Math.floor(elapsedHours)}時間ぶりに3匹がしっぽを振ってるよ♪`);
  } else {
    setMsg(`${phase.icon} ${phase.greet} 3匹はのんびり過ごしているよ♪`);
  }
}

/* ==================== UI更新 ==================== */
function setMsg(text) {
  document.getElementById('status-msg').textContent = text;
}

function syncHUD() {
  const now = new Date();
  const phase = getTimePhase();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const clockEl = document.getElementById('hud-clock');
  if (clockEl) clockEl.textContent = `${phase.icon} DAY ${getDaysTogether()} · ${hh}:${mm}`;

  document.getElementById('hud-coins').textContent = state.coins;
  state.pets.forEach((p, i) => {
    const hEl = document.getElementById(`hunger-${i}`);
    const hpEl = document.getElementById(`happy-${i}`);
    const bEl = document.getElementById(`bond-${i}`);
    const lvEl = document.getElementById(`lv-${i}`);
    if (hEl) hEl.style.width = `${Math.round(p.hunger)}%`;
    if (hpEl) hpEl.style.width = `${Math.round(p.happy)}%`;
    if (bEl) bEl.style.width = `${Math.round(p.bond)}%`;
    if (lvEl) lvEl.textContent = `Lv.${p.lv}`;
  });

  document.querySelectorAll('.pet-stat-card').forEach((b) => {
    b.classList.toggle('active', parseInt(b.dataset.pet, 10) === state.selectedPet);
  });
  document.querySelectorAll('.care-btn').forEach((b, i) => {
    b.classList.toggle('focused', i === state.focusedAction);
  });
}

function spawnHearts(x, y, count = 6, emoji = '❤️') {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 28,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 34,
      vy: -35 - Math.random() * 40,
      life: 1,
      emoji,
    });
  }
}

/* ==================== お世話アクション ==================== */
function triggerAction(action) {
  if (state.mode === 'minigame') return;
  tamaSound.select();

  if (action === 'feed') openFeedModal();
  else if (action === 'clean') doClean();
  else if (action === 'pet') doPet(state.pets[state.selectedPet]);
  else if (action === 'play') openMinigameMenu();
  else if (action === 'family') openFamilyModal();
  else if (action === 'album') openAlbumModal();
}

function openFeedModal() {
  const pet = state.pets[state.selectedPet];
  openModal(`🍖 ${pet.name}にごはんをあげる`, FOODS.map((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-row';
    btn.innerHTML = `
      <span class="row-emoji">${f.emoji}</span>
      <div class="row-info"><strong>${f.name}</strong><small>${f.desc}</small></div>
      <span class="row-price">${f.price === 0 ? '無料' : `🪙${f.price}`}</span>
    `;
    btn.onclick = () => {
      if (state.coins < f.price) {
        setMsg('コインが足りないよ！ミニゲームや家族の来客で集めよう！');
        closeModal();
        return;
      }
      state.coins -= f.price;
      tamaSound.eat();
      const targets = f.all ? state.pets : [pet];
      targets.forEach((p) => {
        p.hunger = Math.min(100, p.hunger + f.hunger);
        p.happy = Math.min(100, p.happy + f.happy);
        p.jump = 20;
        p.pose = 'eat';
        p.poseTimer = 2.4;
        p.moodEmoji = '😋';
        p.moodTimer = 2.2;
        gainBond(p, f.bond);
        spawnHearts(p.x * state.w, p.y * state.h - 24, 5, f.emoji);
      });
      setMsg(`${f.all ? '3匹みんなで' : pet.name + 'が'}「${f.name}」をモグモグ食べたよ！`);
      closeModal();
      syncHUD();
      saveState();
    };
    return btn;
  }));
}

function doClean() {
  if (state.poops.length === 0) {
    setMsg('お部屋はピカピカだよ！✨');
    tamaSound.beep();
    return;
  }
  const count = state.poops.length;
  state.poops = [];
  state.coins += count * 10;
  tamaSound.clean();
  state.pets.forEach((p) => {
    p.happy = Math.min(100, p.happy + 12);
    p.jump = 18;
    spawnHearts(p.x * state.w, p.y * state.h - 20, 4, '✨');
  });
  setMsg(`うんちを${count}個おそうじしたよ！お部屋ピカピカ（+🪙${count * 10}）`);
  syncHUD();
  saveState();
}

function doPet(pet) {
  tamaSound.pet();
  pet.happy = Math.min(100, pet.happy + 10);
  const showBelly = pet.pose !== 'belly' || Math.random() < 0.75;
  if (showBelly) {
    pet.pose = 'belly';
    pet.poseTimer = 3.2;
    pet.jump = 6;
    pet.moodEmoji = '💕';
  } else {
    pet.pose = 'happy';
    pet.poseTimer = 2.0;
    pet.jump = 22;
    pet.moodEmoji = '🥰';
  }
  pet.moodTimer = 2.6;
  gainBond(pet, 8);
  spawnHearts(pet.x * state.w, pet.y * state.h - 26, 7, '❤️');
  const lines = showBelly
    ? [
        `${pet.name}がゴロンとお腹を見せて大喜び！💕`,
        `${pet.name}「もっとお腹なでて〜♪」（足をバタバタ！）`,
      ]
    : [
        `${pet.name}はしっぽをブンブン振って大喜び！`,
        `${pet.name}が甘えてすり寄ってきたよ♪`,
      ];
  setMsg(lines[Math.floor(Math.random() * lines.length)]);
  syncHUD();
  saveState();
}

/* ==================== 7人の家族（来客＆呼び出し） ==================== */
function triggerFamilyVisit(member) {
  const pet = state.pets[state.selectedPet];
  tamaSound.visit();
  member.effect(pet, state);
  state.visitCounts[member.id] = (state.visitCounts[member.id] || 0) + 1;

  state.activeVisitor = { member, timer: 5.5 };
  document.getElementById('visitor-img').src = member.img;
  document.getElementById('visitor-name').textContent = `${member.name}が遊びに来た！`;
  document.getElementById('visitor-msg').textContent = member.msg;
  document.getElementById('visitor-toast').classList.remove('hidden');

  state.pets.forEach((p) => {
    p.jump = 26;
    p.moodEmoji = '🎵';
    p.moodTimer = 2.5;
    spawnHearts(p.x * state.w, p.y * state.h - 24, 5, '🌺');
  });

  setMsg(`${member.name}の「${member.gift}」で3匹が大喜び！`);
  syncHUD();
  saveState();
}

function openFamilyModal() {
  openModal('👨‍👩‍👧‍👦 かぞくを呼ぶ（7人）', FAMILY.map((m) => {
    const count = state.visitCounts[m.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-row';
    btn.innerHTML = `
      <img src="${m.img}" alt="${m.name}" />
      <div class="row-info">
        <strong>${m.name}（訪問 ${count}回）</strong>
        <small>🎁 ${m.gift}</small>
      </div>
      <span class="row-price">よぶ▶</span>
    `;
    btn.onclick = () => {
      closeModal();
      triggerFamilyVisit(m);
    };
    return btn;
  }));
}

function captureBestShot(caption) {
  try {
    state.cameraFlash = 0.85;
    // 現在のキャンバスの様子をそのまま縮小JPEGで撮影保存
    const snap = document.createElement('canvas');
    snap.width = 260;
    snap.height = 260;
    const sctx = snap.getContext('2d');
    sctx.drawImage(canvas, 0, 0, snap.width, snap.height);
    const dataUrl = snap.toDataURL('image/jpeg', 0.72);
    const now = new Date();
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    state.album.unshift({ img: dataUrl, caption, time: timeStr });
    if (state.album.length > 6) state.album.pop();
    saveState();
  } catch { /* ignore */ }
}

function openAlbumModal() {
  const rows = [];
  state.pets.forEach((p) => {
    const st = getGrowthStage(p.lv);
    const nextHint = st.key === 'baby' ? `（Lv.3でこどもへ）` : st.key === 'child' ? `（Lv.6で成犬へ）` : '（りっぱな成犬✨）';
    const div = document.createElement('div');
    div.className = 'menu-row';
    div.innerHTML = `
      <img src="${p.img}" alt="${p.name}" />
      <div class="row-info">
        <strong>${p.name}${p.gender} ${st.icon}${st.label} Lv.${p.lv}</strong>
        <small>🍖おなか ${Math.round(p.hunger)}% ／ 🎵ごきげん ${Math.round(p.happy)}% ／ ❤️${Math.round(p.bond)}% ${nextHint}</small>
      </div>
    `;
    rows.push(div);
  });

  // 好きなタイミングで撮れるシャッターボタン
  const snapBtn = document.createElement('button');
  snapBtn.type = 'button';
  snapBtn.className = 'menu-row';
  snapBtn.innerHTML = `<span class="row-emoji">📷</span><div class="row-info"><strong>いまの3匹を撮影する！</strong><small>可愛い瞬間をベストショットに保存</small></div>`;
  snapBtn.onclick = () => {
    closeModal();
    tamaSound.select();
    captureBestShot('てとら・らびぃ・ふうかの思い出ショット📷');
    setMsg('カシャッ📸 いまの3匹をベストショットに保存したよ！「📖きろく」で見れるよ！');
  };
  rows.push(snapBtn);

  const hsHead = document.createElement('div');
  hsHead.style.fontSize = '12px';
  hsHead.style.fontWeight = '900';
  hsHead.style.color = '#b45309';
  hsHead.style.marginTop = '4px';
  hsHead.textContent = '🏆 ミニゲーム ハイスコア';
  rows.push(hsHead);

  const hsWrap = document.createElement('div');
  hsWrap.style.display = 'grid';
  hsWrap.style.gridTemplateColumns = 'repeat(3, 1fr)';
  hsWrap.style.gap = '6px';
  MINIGAME_LIST.forEach((g) => {
    const box = document.createElement('div');
    box.style.background = '#fff9ec';
    box.style.border = '1.5px solid #f4d399';
    box.style.borderRadius = '10px';
    box.style.padding = '6px 4px';
    box.style.textAlign = 'center';
    box.style.fontSize = '11px';
    const best = minigame.bestScores[g.id] || 0;
    box.innerHTML = `<div>${g.emoji} ${g.name}</div><strong style="color:#b45309;font-size:13px">${best.toLocaleString()}</strong>`;
    hsWrap.appendChild(box);
  });
  rows.push(hsWrap);

  const head = document.createElement('div');
  head.style.fontSize = '12px';
  head.style.fontWeight = '900';
  head.style.color = '#ff5d8f';
  head.style.marginTop = '4px';
  head.textContent = '📸 ベストショット アルバム（最新6枚）';
  rows.push(head);

  const photos = state.album.filter((item) => item && typeof item === 'object' && item.img);
  if (photos.length === 0) {
    const empty = document.createElement('div');
    empty.style.fontSize = '12px';
    empty.style.color = '#7c6650';
    empty.style.textAlign = 'center';
    empty.style.padding = '10px';
    empty.textContent = 'まだ写真がないよ！「おばさん」を呼ぶか上のカメラボタンで撮ってみよう📸';
    rows.push(empty);
  } else {
    const grid = document.createElement('div');
    grid.className = 'photo-grid';
    photos.forEach((ph) => {
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `<img src="${ph.img}" alt="ベストショット" /><span>${ph.time} ${ph.caption}</span>`;
      grid.appendChild(card);
    });
    rows.push(grid);
  }

  openModal('📖 3匹のせいちょう＆アルバム', rows);
}

/* ==================== ミニゲーム選択＆終了処理 ==================== */
function startMinigameById(gameId) {
  state.mode = 'minigame';
  document.getElementById('visitor-toast').classList.add('hidden');
  document.getElementById('care-icons').classList.add('hidden');
  document.getElementById('minigame-hud').classList.remove('hidden');
  document.getElementById('tetris-pad').classList.toggle('hidden', gameId !== 'tetris');
  document.getElementById('mg-special-bar').classList.remove('hidden');
  resizeCanvas();
  minigame.start(gameId, state.w, state.h);
  renderMgSpecialBar();
  const tips = {
    tetris: '時間無制限！ボタン・スワイプ・キーで操作しよう！',
    tsum: '同じツムを3個以上なぞって消そう！6個以上でボム出現！',
    jigsaw: 'ピースを2つタップして入れ替え！正しい位置は緑枠になるよ！',
  };
  setMsg(tips[gameId] || '');
}

function openMinigameMenu() {
  openModal('🎮 あそぶ（ミニゲームをえらぶ）', MINIGAME_LIST.map((g) => {
    const best = minigame.bestScores[g.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-row';
    btn.innerHTML = `
      <span class="row-emoji">${g.emoji}</span>
      <div class="row-info">
        <strong>${g.name}</strong>
        <small>${g.desc}</small>
      </div>
      <span class="row-price">🏆${best.toLocaleString()}</span>
    `;
    btn.onclick = () => {
      closeModal();
      startMinigameById(g.id);
    };
    return btn;
  }));
}

function renderMgSpecialBar() {
  const bar = document.getElementById('mg-special-bar');
  if (state.mode !== 'minigame') {
    bar.classList.add('hidden');
    return;
  }
  const btns = minigame.getSpecialButtons();
  bar.innerHTML = '';
  btns.forEach((b) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `mg-sp-btn ${b.ready ? 'ready' : ''}`;
    el.disabled = b.disabled;
    el.textContent = b.label;
    el.onclick = () => {
      minigame.triggerSpecial(b.id, state.w, state.h);
      renderMgSpecialBar();
    };
    bar.appendChild(el);
  });
}

function finishMinigame({ gameId, score, isNewBest, aborted }) {
  state.mode = 'room';
  document.getElementById('minigame-hud').classList.add('hidden');
  document.getElementById('tetris-pad').classList.add('hidden');
  document.getElementById('mg-special-bar').classList.add('hidden');
  document.getElementById('care-icons').classList.remove('hidden');
  resizeCanvas();

  if (aborted) {
    setMsg(isNewBest ? `🏆 ハイスコア更新（${score.toLocaleString()}点）！お部屋にもどったよ♪` : 'お部屋にもどったよ♪');
    return;
  }

  const reward = Math.max(15, Math.round(score * 0.25));
  state.coins += reward;
  const pet = state.pets[state.selectedPet];
  pet.happy = Math.min(100, pet.happy + 28);
  pet.pose = 'happy';
  pet.poseTimer = 2.5;
  gainBond(pet, Math.min(45, 16 + Math.floor(score / 80)));
  tamaSound.levelUp();
  const bestTag = isNewBest ? ' 🏆新記録!!' : '';
  setMsg(`🎮 終了！スコア ${score.toLocaleString()}点${bestTag}（+🪙${reward} ゲット！）`);
  syncHUD();
  saveState();

  // 急に切り替わらず、結果モーダルを表示（「もういちど」or「お部屋にもどる」）
  const gInfo = MINIGAME_LIST.find((g) => g.id === gameId);
  const summary = document.createElement('div');
  summary.style.textAlign = 'center';
  summary.style.padding = '8px 4px';
  summary.innerHTML = `
    <div style="font-size:28px;font-weight:900;color:#ff5d8f">${score.toLocaleString()} 点</div>
    <div style="font-size:12px;color:#7c6650;margin-top:4px">${isNewBest ? '🎉 ハイスコア更新!! ' : ''}ごほうび +🪙${reward}</div>
  `;
  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'menu-row';
  retryBtn.innerHTML = `<span class="row-emoji">↺</span><div class="row-info"><strong>もういちど遊ぶ</strong><small>${gInfo ? gInfo.name : 'ミニゲーム'}</small></div>`;
  retryBtn.onclick = () => {
    closeModal();
    startMinigameById(gameId);
  };
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'menu-row';
  backBtn.innerHTML = `<span class="row-emoji">🏠</span><div class="row-info"><strong>お部屋にもどる</strong><small>3匹のところへ帰る</small></div>`;
  backBtn.onclick = closeModal;

  openModal(`${gInfo ? gInfo.emoji + ' ' + gInfo.name : 'ゲーム'} 終了！`, [summary, retryBtn, backBtn]);
}

/* ==================== モーダル ==================== */
function openModal(title, nodes) {
  document.getElementById('modal-title').textContent = title;
  const body = document.getElementById('modal-body');
  body.innerHTML = '';
  nodes.forEach((n) => body.appendChild(n));
  document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
}

/* ==================== 更新 & 描画 ==================== */
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.w = Math.max(180, rect.width);
  state.h = Math.max(180, rect.height);
  canvas.width = state.w * dpr;
  canvas.height = state.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  state.time += dt;
  if (state.mode === 'minigame') {
    minigame.update(dt, state.w, state.h);
    const hud = minigame.getHudText();
    document.getElementById('mg-left').textContent = hud.left;
    document.getElementById('mg-score').textContent = hud.score;
    document.getElementById('mg-best').textContent = hud.best;
    document.getElementById('mg-time').textContent = hud.time;
    if (Math.floor(state.time * 4) !== Math.floor((state.time - dt) * 4)) {
      renderMgSpecialBar();
    }
  } else {
    // 通常のお部屋シミュレーション（斜め上視点・重なり回避・2匹/3匹じゃれあい）
    const phase = getTimePhase();
    const isNight = phase.key === 'night';

    // 2匹または3匹のじゃれあいイベント管理
    if (state.playGroup) {
      state.playGroup.timer -= dt;
      if (state.playGroup.timer <= 0) {
        // じゃれあい終了 → みんなごきげんUPして解散
        state.playGroup.ids.forEach((id) => {
          const p = state.pets[id];
          p.happy = Math.min(100, p.happy + 5);
          p.pose = 'walk';
          const spot = pickSpacedSpot(id);
          p.tx = spot.x;
          p.ty = spot.y;
          p.poseTimer = 4.0;
        });
        state.playGroup = null;
        state.nextPlayTimer = 18 + Math.random() * 16;
      }
    } else if (!isNight || Math.random() < 0.35) {
      state.nextPlayTimer -= dt;
      if (state.nextPlayTimer <= 0) {
        startPlayGroup();
      }
    }

    state.pets.forEach((p) => {
      // 1時間で約6%減る超ゆるやかペース
      p.hunger = Math.max(10, p.hunger - dt * (6 / 3600));
      p.happy = Math.max(10, p.happy - dt * ((state.poops.length > 0 ? 10 : 5) / 3600));
      p.bob += dt * 4.2;
      if (p.jump > 0) p.jump = Math.max(0, p.jump - dt * 58);
      if (p.moodTimer > 0) p.moodTimer -= dt;
      p.poseTimer -= dt;

      // じゃれあい参加中の動き
      if (state.playGroup && state.playGroup.ids.includes(p.id) && p.pose !== 'belly') {
        const g = state.playGroup;
        const slotIdx = g.ids.indexOf(p.id);
        const angle = state.time * 1.4 + (slotIdx * Math.PI * 2) / g.ids.length;
        const radX = g.ids.length === 3 ? 0.14 : 0.12;
        const radY = g.ids.length === 3 ? 0.08 : 0.05;
        const gx = Math.max(0.14, Math.min(0.86, g.cx + Math.cos(angle) * radX));
        const gy = Math.max(0.46, Math.min(0.86, g.cy + Math.sin(angle) * radY));

        const dx = gx - p.x;
        const dy = gy - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.015) {
          p.pose = 'walk';
          p.x += (dx / dist) * Math.min(dist, dt * 0.2);
          p.y += (dy / dist) * Math.min(dist, dt * 0.14);
          p.facing = dx >= 0 ? 1 : -1;
        } else {
          p.pose = 'happy';
          p.facing = g.cx >= p.x ? 1 : -1;
          if (Math.random() < dt * 2.2) {
            p.jump = 14;
            spawnHearts(p.x * state.w, p.y * state.h - 22, 1, slotIdx % 2 === 0 ? '🎵' : '✨');
          }
        }
        return;
      }

      if (p.pose === 'walk') {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.02 || p.poseTimer <= 0) {
          const r = Math.random();
          if (isNight && r < 0.68) {
            p.pose = 'sleep';
            p.poseTimer = 8.0 + Math.random() * 8.0;
          } else if (r < 0.42) {
            p.pose = 'lie';
            p.poseTimer = 5.0 + Math.random() * 5.0;
          } else if (r < 0.72) {
            p.pose = 'sleep';
            p.poseTimer = 5.5 + Math.random() * 5.0;
          } else {
            p.pose = 'sit';
            p.poseTimer = 3.5 + Math.random() * 3.5;
          }
        } else {
          if (Math.abs(dx) > 0.005) p.facing = dx > 0 ? 1 : -1;
          const stage = getGrowthStage(p.lv);
          const spd = (p.id === 2 ? 0.1 : 0.13) * stage.speedMult;
          p.x += (dx / dist) * Math.min(dist, dt * spd);
          p.y += (dy / dist) * Math.min(dist, dt * spd * 0.75);
        }
      } else if (p.poseTimer <= 0) {
        p.pose = 'walk';
        const spot = pickSpacedSpot(p.id);
        p.tx = spot.x;
        p.ty = spot.y;
        p.poseTimer = 4.0 + Math.random() * 3.5;
      }
    });

    // 3匹が重ならないようにやさしいパーソナルスペース反発
    for (let i = 0; i < state.pets.length; i++) {
      for (let j = i + 1; j < state.pets.length; j++) {
        const a = state.pets[i];
        const b = state.pets[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = (state.playGroup && state.playGroup.ids.includes(a.id) && state.playGroup.ids.includes(b.id))
          ? 0.2
          : 0.28;
        if (dist < minDist && dist > 0.0001) {
          const push = (minDist - dist) * dt * 1.8;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x = Math.max(0.14, Math.min(0.86, a.x - nx * push));
          a.y = Math.max(0.45, Math.min(0.87, a.y - ny * push * 0.7));
          b.x = Math.max(0.14, Math.min(0.86, b.x + nx * push));
          b.y = Math.max(0.45, Math.min(0.87, b.y + ny * push * 0.7));
        }
      }
    }

    // うんち発生（ゆっくり：数分に1回）
    state.poopTimer -= dt;
    if (state.poopTimer <= 0 && state.poops.length < 3) {
      const rp = state.pets[Math.floor(Math.random() * 3)];
      state.poops.push({ x: Math.max(0.14, Math.min(0.86, rp.x)), y: 0.86 });
      state.poopTimer = 240 + Math.random() * 180;
      setMsg('あっ！お部屋にうんちが…🧻「そうじ」でキレイにしよう！');
      saveState();
    }

    // 7人の家族の自動来客（まったりペース）
    if (state.activeVisitor) {
      state.activeVisitor.timer -= dt;
      if (state.activeVisitor.timer <= 0) {
        state.activeVisitor = null;
        document.getElementById('visitor-toast').classList.add('hidden');
      }
    } else {
      state.nextAutoVisit -= dt;
      if (state.nextAutoVisit <= 0) {
        const m = FAMILY[Math.floor(Math.random() * FAMILY.length)];
        triggerFamilyVisit(m);
        state.nextAutoVisit = 120 + Math.random() * 90;
      }
    }

    syncHUD();
  }

  // パーティクル更新
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt * 1.1;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

function pickSpacedSpot(selfId) {
  let best = { x: 0.5, y: 0.68 };
  let bestScore = -1;
  for (let tries = 0; tries < 12; tries++) {
    const x = 0.16 + Math.random() * 0.68;
    const y = 0.46 + Math.random() * 0.4;
    let minD = 99;
    state.pets.forEach((o) => {
      if (o.id === selfId) return;
      minD = Math.min(minD, Math.hypot(o.x - x, o.y - y));
    });
    if (minD > bestScore) {
      bestScore = minD;
      best = { x, y };
    }
  }
  return best;
}

function startPlayGroup() {
  const allThree = Math.random() < 0.42;
  let ids;
  if (allThree) {
    ids = [0, 1, 2];
  } else {
    const pairs = [[0, 1], [1, 2], [0, 2]];
    ids = pairs[Math.floor(Math.random() * pairs.length)];
  }
  const cx = 0.34 + Math.random() * 0.32;
  const cy = 0.56 + Math.random() * 0.22;
  state.playGroup = { ids, cx, cy, timer: 6.5 };

  const names = ids.map((id) => state.pets[id].name).join('・');
  setMsg(
    allThree
      ? `🐾 ${names}、3匹みんなで仲良くじゃれあって遊んでるよ♪`
      : `🐾 ${names} が楽しそうにじゃれあってるよ♪`
  );
}

function drawSimpleRoom(w, h, phase) {
  // 斜め上から見下ろしたシンプルなリビング（奥の壁30%・広い床70%）
  const wallH = h * 0.3;

  // 1. 奥の壁
  const wallColors = {
    morning: ['#fff8ee', '#f3e3cc'],
    noon: ['#fdf8f0', '#efe0ca'],
    evening: ['#fdebd8', '#e8c2a5'],
    night: ['#272a42', '#1d1f33'],
  };
  const [wt, wb] = wallColors[phase.key] || wallColors.noon;
  const wallGrad = ctx.createLinearGradient(0, 0, 0, wallH);
  wallGrad.addColorStop(0, wt);
  wallGrad.addColorStop(1, wb);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, wallH);

  // 2. 奥の壁のシンプルな窓（横長・時間帯の空）
  const wx = w * 0.52;
  const wy = h * 0.05;
  const ww = w * 0.36;
  const wh = h * 0.19;

  const skyColors = {
    morning: ['#a5d8ff', '#ffe8cc'],
    noon: ['#74c0fc', '#d0ebff'],
    evening: ['#e85d04', '#ffba08'],
    night: ['#0c1430', '#1d2d5c'],
  };
  const [st, sb] = skyColors[phase.key] || skyColors.noon;
  const skyGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  skyGrad.addColorStop(0, st);
  skyGrad.addColorStop(1, sb);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(wx, wy, ww, wh);

  if (phase.key === 'night') {
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath();
    ctx.arc(wx + ww * 0.76, wy + wh * 0.4, 7, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(wx + 8 + ((i * 21) % (ww - 16)), wy + 6 + ((i * 11) % (wh - 12)), 2, 2);
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(wx + ww * 0.32, wy + wh * 0.48, 7, 0, Math.PI * 2);
    ctx.arc(wx + ww * 0.44, wy + wh * 0.43, 9, 0, Math.PI * 2);
    ctx.arc(wx + ww * 0.56, wy + wh * 0.49, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = phase.key === 'night' ? '#8c735b' : '#c6a584';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.stroke();

  // 3. 巾木（壁と床の境目）
  ctx.fillStyle = phase.key === 'night' ? '#463930' : '#d6bc9f';
  ctx.fillRect(0, wallH - 4, w, 5);

  // 4. 斜め上から見下ろした広いフローリング床（パース付き木目ライン）
  const floorGrad = ctx.createLinearGradient(0, wallH, 0, h);
  if (phase.key === 'night') {
    floorGrad.addColorStop(0, '#5a4739');
    floorGrad.addColorStop(1, '#3c2e24');
  } else {
    floorGrad.addColorStop(0, '#edd6b5');
    floorGrad.addColorStop(1, '#d9b88c');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, wallH, w, h - wallH);

  // 遠近感（斜め見下ろし）が出る横ライン＆放射線ライン
  ctx.strokeStyle = phase.key === 'night' ? 'rgba(0,0,0,0.18)' : 'rgba(130, 92, 55, 0.13)';
  ctx.lineWidth = 1;
  // 横板ライン（奥は狭く、手前は広く）
  let fy = wallH + 14;
  let step = 15;
  while (fy < h) {
    ctx.beginPath();
    ctx.moveTo(0, fy);
    ctx.lineTo(w, fy);
    ctx.stroke();
    fy += step;
    step += 3.5;
  }
  // 縦板のパースライン（斜め上から見た奥行き感）
  const vanishX = w * 0.5;
  const vanishY = -h * 0.45;
  for (let i = -3; i <= 3; i++) {
    const bx = w * 0.5 + i * (w * 0.24);
    const t = (wallH - vanishY) / (h - vanishY);
    const tx = vanishX + (bx - vanishX) * t;
    ctx.beginPath();
    ctx.moveTo(tx, wallH);
    ctx.lineTo(bx, h);
    ctx.stroke();
  }

  // 5. 斜め見下ろしのやさしい楕円ラグマット
  ctx.fillStyle = phase.key === 'night' ? 'rgba(235, 220, 200, 0.14)' : 'rgba(255, 250, 240, 0.45)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.67, w * 0.41, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. 左奥に小さなハイビスカスの鉢植え
  const px = w * 0.13;
  const py = wallH + 14;
  ctx.fillStyle = '#c97b54';
  ctx.beginPath();
  ctx.moveTo(px - 10, py - 12);
  ctx.lineTo(px + 10, py - 12);
  ctx.lineTo(px + 7, py);
  ctx.lineTo(px - 7, py);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#52824c';
  ctx.beginPath();
  ctx.ellipse(px - 6, py - 18, 7, 3.5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(px + 6, py - 18, 7, 3.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌺', px, py - 24);
}

function draw() {
  const w = state.w;
  const h = state.h;
  ctx.clearRect(0, 0, w, h);

  // シンプルな室内背景（朝・昼・夕方・夜で窓の外と照明が変化）
  const phase = getTimePhase();
  drawSimpleRoom(w, h, phase);

  if (state.mode === 'minigame') {
    minigame.draw(ctx, w, h);
  } else {
    // 白いクッション（斜め上から見たふんわりクッションを中央奥寄りに配置）
    ctx.fillStyle = 'rgba(248, 242, 232, 0.94)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.54, w * 0.24, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d6c5b3';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 右奥に「ごはん皿」（みんなの満腹度に合わせてフードの量が変化！）
    const avgHunger = state.pets.reduce((s, p) => s + p.hunger, 0) / 3;
    const bx = w * 0.84;
    const by = h * 0.43;
    ctx.fillStyle = '#e07a5f';
    ctx.beginPath();
    ctx.ellipse(bx, by + 4, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5eb';
    ctx.beginPath();
    ctx.ellipse(bx, by, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (avgHunger > 40) {
      // カリカリフードの山（おなかが満たされている表現）
      ctx.fillStyle = '#8d5b3c';
      const fillR = avgHunger > 70 ? 11 : 7;
      ctx.beginPath();
      ctx.ellipse(bx, by - 1, fillR, fillR * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // うんち描画
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    state.poops.forEach((pp) => ctx.fillText('💩', pp.x * w, pp.y * h));

    // 3匹を奥行き順（y順）に全身描画（奥は少し小さく、手前は少し大きく！）
    const sorted = [...state.pets].sort((a, b) => a.y - b.y);
    sorted.forEach((p) => {
      const px = p.x * w;
      const walkBounce = p.pose === 'walk' ? Math.abs(Math.sin(p.bob * 2.2)) * 4 : 0;
      const py = p.y * h - walkBounce - p.jump;
      const selected = p.id === state.selectedPet;
      const depthScale = 0.86 + ((p.y - 0.44) / 0.44) * 0.28;
      const scale = Math.max(1.15, Math.min(1.75, Math.min(w, h) / 215)) * 1.5 * depthScale * (selected ? 1.05 : 1.0);

      drawFullBodyDog(ctx, p, px, py, scale, state.time, selected);

      // 名前＋成長段階アイコン＋なかよしハート
      const st = getGrowthStage(p.lv);
      const tagY = py + 23 * scale * st.scale;
      const heartCount = Math.min(3, Math.floor((p.lv - 1) / 2) + 1);
      const hearts = '♥'.repeat(heartCount);
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      const label = `${st.icon}${p.name} ${hearts}`;
      const tw = ctx.measureText(label).width + 12;
      ctx.fillStyle = selected ? 'rgba(255, 93, 143, 0.92)' : 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.roundRect(px - tw / 2, tagY - 7.5, tw, 15, 7.5);
      ctx.fill();
      ctx.fillStyle = selected ? '#ffffff' : '#5c4033';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px, tagY);
      ctx.restore();

      // 感情吹き出し（おなか🍖・ごきげん♪/💧・すやすや💤・よろこび💕 を部屋の中で自然に表示！）
      let bubble = '';
      if (p.moodTimer > 0) {
        bubble = p.moodEmoji;
      } else if (p.hunger < 45) {
        bubble = '🍖';
      } else if (p.happy < 45) {
        bubble = '💧';
      } else if (p.pose === 'sleep') {
        bubble = '💤';
      } else if (p.happy >= 80 && Math.sin(state.time * 1.2 + p.id * 2) > 0.72) {
        bubble = '♪';
      }

      if (bubble) {
        ctx.save();
        const bxPos = px + 22 * scale;
        const byPos = py - 24 * scale;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.beginPath();
        ctx.arc(bxPos, byPos, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 93, 143, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bubble, bxPos, byPos + 1);
        ctx.restore();
      }
    });
  }

  // パーティクル
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'center';
  state.particles.forEach((pt) => {
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillText(pt.emoji, pt.x, pt.y);
  });
  ctx.globalAlpha = 1;
  // カメラフラッシュ演出
  if (state.cameraFlash > 0) {
    state.cameraFlash = Math.max(0, state.cameraFlash - 0.05);
    ctx.fillStyle = `rgba(255, 255, 255, ${state.cameraFlash})`;
    ctx.fillRect(0, 0, w, h);
  }
}

function loop(now) {
  const dt = state.lastTime ? Math.min(0.05, (now - state.lastTime) / 1000) : 0.016;
  state.lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

/* ==================== 入力イベント ==================== */
canvas.addEventListener('pointerdown', (e) => {
  tamaSound.init();
  const rect = canvas.getBoundingClientRect();
  const rx = (e.clientX - rect.left) / rect.width;
  const ry = (e.clientY - rect.top) / rect.height;

  if (state.mode === 'minigame') {
    canvas.setPointerCapture(e.pointerId);
    minigame.onPointerDown(rx, ry, state.w, state.h);
    return;
  }

  // 3匹の誰かをタップしたら選択＋なでなで！
  let hitIdx = -1;
  state.pets.forEach((p, i) => {
    if (Math.hypot((p.x - rx) * state.w, (p.y - ry) * state.h) < 56) hitIdx = i;
  });
  if (hitIdx >= 0) {
    state.selectedPet = hitIdx;
    doPet(state.pets[hitIdx]);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (state.mode !== 'minigame') return;
  const rect = canvas.getBoundingClientRect();
  minigame.onPointerMove((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, state.w, state.h);
});

canvas.addEventListener('pointerup', () => {
  if (state.mode === 'minigame') minigame.onPointerUp(state.w, state.h);
});
canvas.addEventListener('pointercancel', () => {
  if (state.mode === 'minigame') minigame.onPointerUp(state.w, state.h);
});

document.querySelectorAll('.tp-btn').forEach((btn) => {
  const act = btn.dataset.tact;
  const repeatable = act === 'left' || act === 'right' || act === 'down';
  let timer = null;

  const stopRepeat = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stopRepeat();
    minigame.tetrisAction(act);
    if (!repeatable) return;

    // 長押しで少しずつ加速しながら連続移動
    let interval = act === 'down' ? 110 : 145;
    const stepLoop = () => {
      if (state.mode !== 'minigame') { stopRepeat(); return; }
      minigame.tetrisAction(act);
      interval = Math.max(38, Math.round(interval * 0.84));
      timer = setTimeout(stepLoop, interval);
    };
    timer = setTimeout(stepLoop, 170);
  });

  btn.addEventListener('pointerup', stopRepeat);
  btn.addEventListener('pointerleave', stopRepeat);
  btn.addEventListener('pointercancel', stopRepeat);
});

// 3匹ステータスカード（タップでメイン選択）
document.querySelectorAll('.pet-stat-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    tamaSound.beep();
    state.selectedPet = parseInt(btn.dataset.pet, 10);
    syncHUD();
  });
});

// 6つのお世話アイコン直接タップ
document.querySelectorAll('.care-btn').forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    state.focusedAction = idx;
    syncHUD();
    triggerAction(btn.dataset.action);
  });
});

// PCキーボードでもミニゲーム操作可能
window.addEventListener('keydown', (e) => {
  if (state.mode !== 'minigame') return;
  minigame.onKeyDown(e.code);
});

document.getElementById('btn-mg-quit').addEventListener('click', () => minigame.stop(true));

document.getElementById('btn-modal-close').addEventListener('click', closeModal);
document.getElementById('btn-sound').addEventListener('click', () => {
  tamaSound.init();
  tamaSound.enabled = !tamaSound.enabled;
  document.getElementById('btn-sound').textContent = tamaSound.enabled ? '🔊' : '🔇';
});

window.addEventListener('resize', resizeCanvas);
window.addEventListener('beforeunload', saveState);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveState();
});
setInterval(saveState, 30000);
loadState();
resizeCanvas();
syncHUD();
requestAnimationFrame(loop);
