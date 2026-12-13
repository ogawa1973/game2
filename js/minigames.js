/**
 * てとらびふう ポケット - スペシャルアイテム搭載 本格パズル3種
 * 1. テトリス: ボムブロック💣・タイムブロック⏱️・スター🌟・下3段爆破スペシャル
 * 2. ツムツム: 4種ボム（🐾ノーマル / ⏱️タイム+3秒 / 🌟スコア2倍 / 🌈同種全消し）＋シャッフル＆大消去スキル
 * 3. ジグソーパズル: 💡自動はめ込みヒント・👀完成図プレビュー・完成時+15秒ボーナス
 */

import { tamaSound } from './sound.js';

const MG_BEST_KEY = 'tetorabifu_mg_best_v2';

export const MINIGAME_LIST = [
  {
    id: 'tetris',
    emoji: '🧱',
    name: 'テトリス',
    desc: '時間無制限！💣爆破・❄️スロー・🌟ボーナス＆下3段爆破付き',
  },
  {
    id: 'tsum',
    emoji: '🐾',
    name: 'ツムツム',
    desc: '4種のボム（🐾⏱️🌟🌈）＆シャッフル＆大消去スキル！',
  },
  {
    id: 'jigsaw',
    emoji: '🧩',
    name: 'ジグソーパズル',
    desc: '💡自動はめ込み＆👀お手本プレビューで楽しく完成！',
  },
];

// テトリス定義
const T_COLS = 10;
const T_ROWS = 18;
const T_SHAPES = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  J: [[1,0,0],[1,1,1],[0,0,0]],
  L: [[0,0,1],[1,1,1],[0,0,0]],
  O: [[1,1],[1,1]],
  S: [[0,1,1],[1,1,0],[0,0,0]],
  T: [[0,1,0],[1,1,1],[0,0,0]],
  Z: [[1,1,0],[0,1,1],[0,0,0]],
};
const T_COLORS = {
  I: '#38bdf8', J: '#60a5fa', L: '#fb923c', O: '#facc15',
  S: '#4ade80', T: '#c084fc', Z: '#fb7185',
};

const TSUM_IMGS = ['assets/tetora.jpg', 'assets/rabi.jpg', 'assets/fuka.jpg'].map((src) => {
  const im = new Image(); im.src = src; return im;
});
const JIGSAW_SRCS = [
  { src: 'assets/tetora.jpg', label: 'てとら' },
  { src: 'assets/rabi.jpg', label: 'らびぃ' },
  { src: 'assets/fuka.jpg', label: 'ふうか' },
  { src: 'assets/bg_ghibli.jpg', label: 'おさんぽの丘' },
];
const JIGSAW_IMGS = JIGSAW_SRCS.map((j) => {
  const im = new Image(); im.src = j.src; return im;
});

const TSUM_META = [
  { ring: '#ffd166', bg: '#fff3c4', imgIdx: 0 },
  { ring: '#ff7597', bg: '#ffd6e0', imgIdx: 1 },
  { ring: '#8e7dff', bg: '#d8d4ff', imgIdx: 2 },
  { ring: '#ff9f1c', bg: '#fff0d6', sym: '🌺' },
  { ring: '#4cc9f0', bg: '#dff7ff', sym: '🦴' },
];

const BOMB_STYLES = {
  normal: { bg: '#ffbe0b', emoji: '🐾', label: 'ノーマルボム' },
  time: { bg: '#4cc9f0', emoji: '⏱️', label: 'タイムボム(+3秒)' },
  score: { bg: '#ff5d8f', emoji: '🌟', label: 'スコアボム(2倍)' },
  rainbow: { bg: '#a78bfa', emoji: '🌈', label: 'レインボーボム(全消し)' },
};

export class MinigameManager {
  constructor(callbacks) {
    this.cb = callbacks; // { spawnHearts, onFinish, setMsg }
    this.active = false;
    this.gameId = null;
    this.score = 0;
    this.timeLeft = 60;
    this.time = 0;
    this.bestScores = this.loadBest();

    this.tetris = null;
    this.tsum = null;
    this.jigsaw = null;
    this.touchStart = null;
    this.bannerText = '';
    this.bannerTimer = 0;
  }

  loadBest() {
    try { return JSON.parse(localStorage.getItem(MG_BEST_KEY) || '{}'); } catch { return {}; }
  }

  saveBest(id, score) {
    if ((this.bestScores[id] || 0) < score) {
      this.bestScores[id] = score;
      try { localStorage.setItem(MG_BEST_KEY, JSON.stringify(this.bestScores)); } catch { /* ignore */ }
      return true;
    }
    return false;
  }

  showMiniBanner(text) {
    this.bannerText = text;
    this.bannerTimer = 1.2;
  }

  start(gameId, w = 360, h = 360) {
    this.active = true;
    this.gameId = gameId;
    this.score = 0;
    this.time = 0;
    this.touchStart = null;
    this.bannerTimer = 0;

    if (gameId === 'tetris') {
      this.timeLeft = 9999; // テトリスは時間無制限（エンドレス！）
      this.tetris = {
        grid: Array.from({ length: T_ROWS }, () => Array(T_COLS).fill(null)),
        bag: [],
        current: null,
        lines: 0,
        dropTimer: 0,
        slowTimer: 0,
        bombsLeft: 2,
      };
      this.spawnTetrisPiece();
    } else if (gameId === 'tsum') {
      this.timeLeft = 45;
      this.tsum = {
        items: [],
        chain: [],
        dragging: false,
        combo: 0,
        skillGauge: 0, // 0..15 で満タン！
        nextId: 1,
      };
      this.refillTsums(w, h);
    } else if (gameId === 'jigsaw') {
      this.timeLeft = 90;
      this.jigsaw = {
        imgIdx: Math.floor(Math.random() * JIGSAW_IMGS.length),
        solvedCount: 0,
        selected: -1,
        tiles: [],
        hintsLeft: 3,
        previewTimer: 0,
      };
      this.shuffleJigsaw();
    }
  }

  stop(aborted = false) {
    if (!this.active) return;
    this.active = false;
    const isNewBest = this.score > 0 && this.saveBest(this.gameId, this.score);
    const res = { gameId: this.gameId, score: this.score, isNewBest, aborted };
    this.gameId = null;
    this.cb.onFinish(res);
  }

  getHudText() {
    let left = '🎮';
    if (this.gameId === 'tetris') left = `🧱 ${this.tetris.lines}ライン`;
    else if (this.gameId === 'tsum') left = `🐾 ${this.tsum.combo}コンボ`;
    else if (this.gameId === 'jigsaw') left = `🧩 ${this.jigsaw.solvedCount}枚`;
    const best = Math.max(this.bestScores[this.gameId] || 0, this.score);
    const timeText = this.gameId === 'tetris' ? '∞' : Math.max(0, Math.ceil(this.timeLeft));
    return { left, score: this.score, best, time: timeText };
  }

  /* ==================== スペシャルボタン状態 ==================== */
  getSpecialButtons() {
    if (!this.active) return [];
    if (this.gameId === 'tetris') {
      return [
        { id: 'tetris_bomb', label: `💥 下3段爆破 (${this.tetris.bombsLeft})`, disabled: this.tetris.bombsLeft <= 0, ready: this.tetris.bombsLeft > 0 },
      ];
    }
    if (this.gameId === 'tsum') {
      const ready = this.tsum.skillGauge >= 15;
      return [
        { id: 'tsum_shuffle', label: '🌀 まぜる', disabled: false, ready: false },
        { id: 'tsum_skill', label: ready ? '✨ 大消去スキル発動!' : `✨ スキル ${this.tsum.skillGauge}/15`, disabled: !ready, ready },
      ];
    }
    if (this.gameId === 'jigsaw') {
      return [
        { id: 'jigsaw_hint', label: `💡 自動はめ込み (${this.jigsaw.hintsLeft})`, disabled: this.jigsaw.hintsLeft <= 0, ready: this.jigsaw.hintsLeft > 0 },
        { id: 'jigsaw_peek', label: '👀 お手本を見る', disabled: false, ready: false },
      ];
    }
    return [];
  }

  triggerSpecial(spId, w, h) {
    if (!this.active) return;

    if (spId === 'tetris_bomb' && this.tetris.bombsLeft > 0) {
      this.tetris.bombsLeft--;
      // 下3段をまるごと吹き飛ばす！
      for (let i = 0; i < 3; i++) {
        this.tetris.grid.pop();
        this.tetris.grid.unshift(Array(T_COLS).fill(null));
      }
      this.score += 180;
      tamaSound.levelUp();
      this.showMiniBanner('💥 下3段を吹き飛ばした!!');
      this.cb.spawnHearts(w / 2, h * 0.78, 10, '💥');
    } else if (spId === 'tsum_shuffle') {
      tamaSound.select();
      this.tsum.items.forEach((t) => {
        t.vx += (Math.random() - 0.5) * 14;
        t.vy -= 7 + Math.random() * 6;
      });
      this.showMiniBanner('🌀 シャッフル！');
    } else if (spId === 'tsum_skill' && this.tsum.skillGauge >= 15) {
      this.tsum.skillGauge = 0;
      tamaSound.levelUp();
      const cx = w / 2, cy = h * 0.58;
      const blastR = Math.min(w, h) * 0.36;
      const victims = this.tsum.items.filter((t) => !t.isBomb && Math.hypot(t.x - cx, t.y - cy) <= blastR);
      this.showMiniBanner('✨ てとらびふう大消去!!');
      this.clearTsumList(victims, w, h, false, 1.5);
    } else if (spId === 'jigsaw_hint' && this.jigsaw.hintsLeft > 0) {
      const wrongIdx = this.jigsaw.tiles.findIndex((v, i) => v !== i);
      if (wrongIdx >= 0) {
        this.jigsaw.hintsLeft--;
        const targetVal = wrongIdx;
        const currentPos = this.jigsaw.tiles.indexOf(targetVal);
        [this.jigsaw.tiles[wrongIdx], this.jigsaw.tiles[currentPos]] = [this.jigsaw.tiles[currentPos], this.jigsaw.tiles[wrongIdx]];
        this.jigsaw.selected = -1;
        this.score += 30;
        tamaSound.select();
        this.showMiniBanner('💡 1ピース自動はめ込み！');
        this.checkJigsawComplete(w, h);
      }
    } else if (spId === 'jigsaw_peek') {
      this.jigsaw.previewTimer = 2.2;
      tamaSound.beep();
    }
  }

  /* ==================== 1. テトリス ==================== */
  pullTetrisType() {
    const t = this.tetris;
    if (t.bag.length === 0) {
      const types = Object.keys(T_SHAPES);
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
      }
      t.bag = types;
    }
    return t.bag.shift();
  }

  spawnTetrisPiece() {
    const type = this.pullTetrisType();
    const matrix = T_SHAPES[type].map((r) => [...r]);
    // 30%の確率でスペシャルアイテム付きブロックが混ざる！
    let item = null;
    const r = Math.random();
    if (r < 0.12) item = 'bomb';
    else if (r < 0.22) item = 'time';
    else if (r < 0.32) item = 'star';

    this.tetris.current = { type, matrix, item, x: Math.floor((T_COLS - matrix[0].length) / 2), y: 0 };
    if (this.tetrisCollides(matrix, this.tetris.current.x, 0)) {
      this.stop(false);
    }
  }

  tetrisCollides(mat, ox, oy) {
    for (let y = 0; y < mat.length; y++) {
      for (let x = 0; x < mat[y].length; x++) {
        if (!mat[y][x]) continue;
        const nx = ox + x, ny = oy + y;
        if (nx < 0 || nx >= T_COLS || ny >= T_ROWS) return true;
        if (ny >= 0 && this.tetris.grid[ny][nx]) return true;
      }
    }
    return false;
  }

  tetrisAction(act) {
    if (!this.active || this.gameId !== 'tetris' || !this.tetris.current) return;
    const p = this.tetris.current;
    if (act === 'left') {
      if (!this.tetrisCollides(p.matrix, p.x - 1, p.y)) { p.x--; tamaSound.beep(); }
    } else if (act === 'right') {
      if (!this.tetrisCollides(p.matrix, p.x + 1, p.y)) { p.x++; tamaSound.beep(); }
    } else if (act === 'down') {
      if (!this.tetrisCollides(p.matrix, p.x, p.y + 1)) { p.y++; this.score += 1; }
      else this.lockTetrisPiece();
    } else if (act === 'rotate' || act === 'rotR' || act === 'rotL') {
      const N = p.matrix.length;
      const rot = act === 'rotL'
        ? Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => p.matrix[c][N - 1 - r]))
        : Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => p.matrix[N - 1 - c][r]));
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!this.tetrisCollides(rot, p.x + kick, p.y)) {
          p.matrix = rot; p.x += kick; tamaSound.select(); return;
        }
      }
    } else if (act === 'drop') {
      let dist = 0;
      while (!this.tetrisCollides(p.matrix, p.x, p.y + 1)) { p.y++; dist++; }
      this.score += dist * 2;
      tamaSound.catchGood();
      this.lockTetrisPiece();
    }
  }

  lockTetrisPiece() {
    const t = this.tetris;
    const p = t.current;
    let itemPlaced = false;
    for (let y = 0; y < p.matrix.length; y++) {
      for (let x = 0; x < p.matrix[y].length; x++) {
        if (p.matrix[y][x] && p.y + y >= 0) {
          const cellItem = !itemPlaced && p.item ? p.item : null;
          if (cellItem) itemPlaced = true;
          t.grid[p.y + y][p.x + x] = { type: p.type, item: cellItem };
        }
      }
    }

    let cleared = 0;
    let triggeredBomb = false;
    let triggeredTime = false;
    let triggeredStar = false;

    for (let y = T_ROWS - 1; y >= 0; y--) {
      if (t.grid[y].every((c) => c !== null)) {
        t.grid[y].forEach((c) => {
          if (c.item === 'bomb') triggeredBomb = true;
          if (c.item === 'time') triggeredTime = true;
          if (c.item === 'star') triggeredStar = true;
        });
        t.grid.splice(y, 1);
        t.grid.unshift(Array(T_COLS).fill(null));
        cleared++; y++;
      }
    }

    if (cleared > 0) {
      t.lines += cleared;
      this.score += [0, 100, 260, 450, 750][cleared] || 750;
      if (triggeredBomb) {
        // 下からさらに2段爆破！
        for (let i = 0; i < 2; i++) { t.grid.pop(); t.grid.unshift(Array(T_COLS).fill(null)); }
        this.score += 150;
        this.showMiniBanner('💣 ボム連鎖！2段爆破!!');
      } else if (triggeredTime) {
        t.slowTimer = 8;
        this.showMiniBanner('❄️ スロー発動！8秒間ゆっくり落下');
      } else if (triggeredStar) {
        this.score += 300;
        this.showMiniBanner('🌟 スターボーナス +300点！');
      }
      tamaSound.levelUp();
    }
    this.spawnTetrisPiece();
  }

  /* ==================== 2. ツムツム ==================== */
  refillTsums(w, h) {
    const ts = this.tsum;
    const r = Math.max(20, Math.min(26, Math.floor(Math.min(w, h) / 13)));
    const targetCount = Math.max(26, Math.min(44, Math.floor((w * (h - 36)) / (r * r * 5.6))));
    const nonBombs = ts.items.filter((i) => !i.isBomb).length;
    for (let i = 0; i < targetCount - nonBombs; i++) {
      ts.items.push({
        id: ts.nextId++,
        type: Math.floor(Math.random() * TSUM_META.length),
        isBomb: false,
        bombType: null,
        x: r + 8 + Math.random() * Math.max(40, w - (r + 8) * 2),
        y: -r - Math.random() * 140,
        vx: (Math.random() - 0.5) * 1.0,
        vy: 0,
        r,
      });
    }
  }

  updateTsum(dt, w, h) {
    const items = this.tsum.items;
    const topWall = 36;
    const chainIds = new Set(this.tsum.chain.map((c) => c.id));

    for (const t of items) {
      if (chainIds.has(t.id)) {
        t.vx *= 0.2; t.vy *= 0.2;
      } else {
        t.vy += 0.45;
        t.vx *= 0.96; t.vy *= 0.96;
        t.x += t.vx; t.y += t.vy;
      }
      if (t.x < t.r + 4) { t.x = t.r + 4; t.vx = Math.abs(t.vx) * 0.25; }
      if (t.x > w - t.r - 4) { t.x = w - t.r - 4; t.vx = -Math.abs(t.vx) * 0.25; }
      if (t.y > h - t.r - 4) { t.y = h - t.r - 4; t.vy = -Math.abs(t.vy) * 0.12; t.vx *= 0.82; }
    }
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const minD = a.r + b.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2);
            const ov = (minD - d) * 0.5;
            const nx = dx / d, ny = dy / d;
            a.x -= nx * ov; a.y -= ny * ov;
            b.x += nx * ov; b.y += ny * ov;
            if (a.y > h - a.r - 4) a.y = h - a.r - 4;
            if (b.y > h - b.r - 4) b.y = h - b.r - 4;
            if (a.x < a.r + 4) a.x = a.r + 4;
            if (b.x < b.r + 4) b.x = b.r + 4;
            if (a.x > w - a.r - 4) a.x = w - a.r - 4;
            if (b.x > w - b.r - 4) b.x = w - b.r - 4;
          }
        }
      }
    }
    for (const t of items) {
      if (t.y < topWall && t.vy < 0) t.vy = 0;
    }
  }

  clearTsumList(list, w, h, allowBomb = true, scoreMult = 1) {
    if (!list.length) return;
    const ids = new Set(list.map((t) => t.id));
    let ax = 0, ay = 0;
    list.forEach((t) => { ax += t.x; ay += t.y; this.cb.spawnHearts(t.x, t.y, 2, '✨'); });
    ax /= list.length; ay /= list.length;

    this.tsum.items = this.tsum.items.filter((t) => !ids.has(t.id));
    this.tsum.combo++;
    this.tsum.skillGauge = Math.min(15, this.tsum.skillGauge + list.length);
    this.score += Math.round(list.length * list.length * 15 * scoreMult);
    tamaSound.catchGood();

    // 6個以上で4種類のスペシャルボムを生成！
    if (allowBomb && list.length >= 6) {
      const r = list[0].r;
      let bombType = 'normal';
      if (list.length >= 9 || Math.random() < 0.14) bombType = 'rainbow';
      else if (list.length >= 8 || Math.random() < 0.35) bombType = 'score';
      else if (list.length >= 7 || Math.random() < 0.45) bombType = 'time';

      this.tsum.items.push({
        id: this.tsum.nextId++,
        type: 0,
        isBomb: true,
        bombType,
        x: ax,
        y: ay,
        vx: 0,
        vy: 0,
        r: r * 1.1,
      });
      this.showMiniBanner(`${BOMB_STYLES[bombType].emoji} ${BOMB_STYLES[bombType].label}出現！`);
      tamaSound.levelUp();
    }
    this.refillTsums(w, h);
  }

  explodeTsumBomb(bomb, w, h) {
    const bt = bomb.bombType || 'normal';
    if (bt === 'rainbow') {
      // ランダムな1種類のツムを盤面からぜんぶ消す！
      const nonBombs = this.tsum.items.filter((t) => !t.isBomb);
      const targetType = nonBombs.length ? nonBombs[Math.floor(Math.random() * nonBombs.length)].type : 0;
      const victims = this.tsum.items.filter((t) => t.id === bomb.id || (!t.isBomb && t.type === targetType));
      this.showMiniBanner('🌈 レインボーボム！同種ぜんぶ消去!!');
      this.clearTsumList(victims, w, h, false, 1.5);
    } else {
      const victims = this.tsum.items.filter((t) => t.id === bomb.id || Math.hypot(t.x - bomb.x, t.y - bomb.y) <= bomb.r * 4.3);
      if (bt === 'time') {
        this.timeLeft += 3;
        this.showMiniBanner('⏱️ タイムボム！ +3秒');
      } else if (bt === 'score') {
        this.showMiniBanner('🌟 スコアボム！ スコア2倍!!');
      }
      this.clearTsumList(victims, w, h, false, bt === 'score' ? 2 : 1);
    }
  }

  /* ==================== 3. ジグソーパズル (3x3) ==================== */
  shuffleJigsaw() {
    const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    do {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    } while (arr.every((v, i) => v === i));
    this.jigsaw.tiles = arr;
    this.jigsaw.selected = -1;
  }

  checkJigsawComplete(w, h) {
    if (this.jigsaw.tiles.every((v, i) => v === i)) {
      this.jigsaw.solvedCount += 1;
      this.jigsaw.hintsLeft = Math.min(5, this.jigsaw.hintsLeft + 1);
      this.score += 250;
      this.timeLeft += 15;
      tamaSound.levelUp();
      this.showMiniBanner('🎉 パズル完成！ +15秒＆💡ヒント+1');
      this.cb.spawnHearts(w / 2, h / 2, 12, '🎉');
      setTimeout(() => {
        if (!this.active || this.gameId !== 'jigsaw') return;
        this.jigsaw.imgIdx = (this.jigsaw.imgIdx + 1) % JIGSAW_IMGS.length;
        this.shuffleJigsaw();
      }, 750);
    }
  }

  /* ==================== 共通更新・入力・描画 ==================== */
  update(dt, w, h) {
    if (!this.active) return;
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.jigsaw && this.jigsaw.previewTimer > 0) {
      this.jigsaw.previewTimer = Math.max(0, this.jigsaw.previewTimer - dt);
    }
    if (this.gameId !== 'tetris') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.stop(false);
        return;
      }
    }

    if (this.gameId === 'tetris') {
      if (this.tetris.slowTimer > 0) this.tetris.slowTimer = Math.max(0, this.tetris.slowTimer - dt);
      this.tetris.dropTimer += dt;
      const baseInterval = Math.max(0.18, 0.72 - this.tetris.lines * 0.025);
      const interval = this.tetris.slowTimer > 0 ? baseInterval * 1.9 : baseInterval;
      if (this.tetris.dropTimer >= interval) {
        this.tetris.dropTimer = 0;
        this.tetrisAction('down');
      }
    } else if (this.gameId === 'tsum') {
      this.updateTsum(dt, w, h);
    }
  }

  onPointerDown(rx, ry, w, h) {
    if (!this.active) return;
    const px = rx * w, py = ry * h;

    if (this.gameId === 'tetris') {
      this.touchStart = { x: px, y: py, moved: false };
    } else if (this.gameId === 'tsum') {
      const hit = this.tsum.items.find((t) => Math.hypot(t.x - px, t.y - py) <= t.r + 6);
      if (!hit) return;
      if (hit.isBomb) {
        this.explodeTsumBomb(hit, w, h);
        return;
      }
      this.tsum.dragging = true;
      this.tsum.chain = [hit];
      tamaSound.beep();
    } else if (this.gameId === 'jigsaw') {
      const size = Math.min(w, h) * 0.78;
      const ox = (w - size) / 2;
      const oy = (h - size) / 2 + 12;
      const cell = size / 3;
      const col = Math.floor((px - ox) / cell);
      const row = Math.floor((py - oy) / cell);
      if (col < 0 || col > 2 || row < 0 || row > 2) return;
      const idx = row * 3 + col;

      if (this.jigsaw.selected === -1) {
        this.jigsaw.selected = idx;
        tamaSound.beep();
      } else if (this.jigsaw.selected === idx) {
        this.jigsaw.selected = -1;
      } else {
        const a = this.jigsaw.selected;
        [this.jigsaw.tiles[a], this.jigsaw.tiles[idx]] = [this.jigsaw.tiles[idx], this.jigsaw.tiles[a]];
        this.jigsaw.selected = -1;
        tamaSound.select();

        if (this.jigsaw.tiles[idx] === idx || this.jigsaw.tiles[a] === a) {
          this.score += 20;
          this.cb.spawnHearts(px, py, 3, '✨');
        }
        this.checkJigsawComplete(w, h);
      }
    }
  }

  onPointerMove(rx, ry, w, h) {
    if (!this.active) return;
    const px = rx * w, py = ry * h;

    if (this.gameId === 'tetris' && this.touchStart) {
      const dx = px - this.touchStart.x;
      const dy = py - this.touchStart.y;
      if (Math.abs(dx) > 26) {
        this.tetrisAction(dx > 0 ? 'right' : 'left');
        this.touchStart.x = px; this.touchStart.moved = true;
      } else if (dy > 34) {
        this.tetrisAction('down');
        this.touchStart.y = py; this.touchStart.moved = true;
      }
    } else if (this.gameId === 'tsum' && this.tsum.dragging) {
      const last = this.tsum.chain[this.tsum.chain.length - 1];
      const hit = this.tsum.items.find((t) => !t.isBomb && Math.hypot(t.x - px, t.y - py) <= t.r + 8);
      if (!hit || hit.id === last.id) return;
      if (this.tsum.chain.length >= 2 && hit.id === this.tsum.chain[this.tsum.chain.length - 2].id) {
        this.tsum.chain.pop();
        tamaSound.beep();
        return;
      }
      if (hit.type === last.type && !this.tsum.chain.some((c) => c.id === hit.id) && Math.hypot(hit.x - last.x, hit.y - last.y) <= hit.r * 2.55) {
        this.tsum.chain.push(hit);
        tamaSound.beep();
      }
    }
  }

  onPointerUp(w, h) {
    if (!this.active) return;
    if (this.gameId === 'tetris' && this.touchStart) {
      if (!this.touchStart.moved) this.tetrisAction('rotate');
      this.touchStart = null;
    } else if (this.gameId === 'tsum' && this.tsum.dragging) {
      this.tsum.dragging = false;
      if (this.tsum.chain.length >= 3) {
        this.clearTsumList([...this.tsum.chain], w, h, true);
      }
      this.tsum.chain = [];
    }
  }

  onKeyDown(code) {
    if (!this.active || this.gameId !== 'tetris') return;
    if (code === 'ArrowLeft') this.tetrisAction('left');
    else if (code === 'ArrowRight') this.tetrisAction('right');
    else if (code === 'ArrowDown') this.tetrisAction('down');
    else if (code === 'ArrowUp' || code === 'KeyX') this.tetrisAction('rotR');
    else if (code === 'KeyZ') this.tetrisAction('rotL');
    else if (code === 'Space') this.tetrisAction('drop');
  }

  /* ==================== 描画 ==================== */
  draw(ctx, w, h) {
    if (!this.active) return;

    if (this.gameId === 'tetris') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const cell = Math.floor(Math.min((w - 24) / T_COLS, (h - 46) / T_ROWS));
      const bw = cell * T_COLS, bh = cell * T_ROWS;
      const ox = Math.floor((w - bw) / 2);
      const oy = Math.floor((h - bh) / 2) + 14;

      ctx.fillStyle = '#070b14';
      ctx.fillRect(ox, oy, bw, bh);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, bw, bh);

      const itemIcons = { bomb: '💣', time: '❄️', star: '🌟' };
      const drawCell = (gx, gy, color, alpha = 1, item = null) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        const cx = ox + gx * cell, cy = oy + gy * cell;
        ctx.fillStyle = color;
        ctx.fillRect(cx + 1, cy + 1, cell - 2, cell - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(cx + 1, cy + 1, cell - 2, 3);
        if (item && itemIcons[item]) {
          ctx.font = `${Math.max(10, Math.round(cell * 0.72))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(itemIcons[item], cx + cell / 2, cy + cell / 2 + 1);
        }
        ctx.restore();
      };

      for (let y = 0; y < T_ROWS; y++) {
        for (let x = 0; x < T_COLS; x++) {
          const c = this.tetris.grid[y][x];
          if (c) drawCell(x, y, T_COLORS[c.type], 1, c.item);
        }
      }

      const p = this.tetris.current;
      if (p) {
        let gy = p.y;
        while (!this.tetrisCollides(p.matrix, p.x, gy + 1)) gy++;
        let itemShown = false;
        for (let y = 0; y < p.matrix.length; y++) {
          for (let x = 0; x < p.matrix[y].length; x++) {
            if (!p.matrix[y][x]) continue;
            const cellItem = !itemShown && p.item ? p.item : null;
            if (cellItem) itemShown = true;
            drawCell(p.x + x, gy + y, T_COLORS[p.type], 0.22);
            drawCell(p.x + x, p.y + y, T_COLORS[p.type], 1, cellItem);
          }
        }
      }
    } else if (this.gameId === 'tsum') {
      ctx.fillStyle = '#fff0f5';
      ctx.fillRect(0, 0, w, h);

      const chainIds = new Set(this.tsum.chain.map((t) => t.id));
      for (const t of this.tsum.items) {
        const ch = chainIds.has(t.id);
        ctx.save();
        ctx.translate(t.x, t.y);
        if (ch) ctx.scale(1.12, 1.12);

        if (t.isBomb) {
          const bs = BOMB_STYLES[t.bombType] || BOMB_STYLES.normal;
          ctx.fillStyle = bs.bg;
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.8; ctx.stroke();
          ctx.font = `${Math.round(t.r * 1.05)}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(bs.emoji, 0, 2);
        } else {
          const m = TSUM_META[t.type];
          ctx.fillStyle = m.bg;
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          if (m.imgIdx !== undefined) {
            const im = TSUM_IMGS[m.imgIdx];
            if (im.complete && im.naturalWidth > 0) {
              ctx.save();
              ctx.beginPath(); ctx.arc(0, 0, t.r - 2, 0, Math.PI * 2); ctx.clip();
              ctx.drawImage(im, -t.r, -t.r, t.r * 2, t.r * 2);
              ctx.restore();
            }
          } else {
            ctx.font = `${Math.round(t.r * 1.1)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(m.sym, 0, 2);
          }
          ctx.beginPath(); ctx.arc(0, 0, t.r - 1, 0, Math.PI * 2);
          ctx.lineWidth = ch ? 3.5 : 2.2;
          ctx.strokeStyle = ch ? '#ff5d8f' : m.ring;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (this.tsum.chain.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(this.tsum.chain[0].x, this.tsum.chain[0].y);
        for (let i = 1; i < this.tsum.chain.length; i++) ctx.lineTo(this.tsum.chain[i].x, this.tsum.chain[i].y);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.lineWidth = 7; ctx.strokeStyle = '#ff5d8f';
        ctx.stroke();
        ctx.restore();
      }
    } else if (this.gameId === 'jigsaw') {
      ctx.fillStyle = '#fdf6ec';
      ctx.fillRect(0, 0, w, h);

      const size = Math.min(w, h) * 0.78;
      const ox = (w - size) / 2;
      const oy = (h - size) / 2 + 12;
      const cell = size / 3;
      const img = JIGSAW_IMGS[this.jigsaw.imgIdx];

      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#6b4f35';
      ctx.textAlign = 'center';
      ctx.fillText(`お題：${JIGSAW_SRCS[this.jigsaw.imgIdx].label}（2枚タップで入れ替え）`, w / 2, oy - 8);

      for (let slot = 0; slot < 9; slot++) {
        const piece = this.jigsaw.tiles[slot];
        const dc = slot % 3, dr = Math.floor(slot / 3);
        const sc = piece % 3, sr = Math.floor(piece / 3);
        const dx = ox + dc * cell, dy = oy + dr * cell;

        if (img && img.complete && img.naturalWidth > 0) {
          const sw = img.naturalWidth / 3;
          const sh = img.naturalHeight / 3;
          ctx.drawImage(img, sc * sw, sr * sh, sw, sh, dx + 1.5, dy + 1.5, cell - 3, cell - 3);
        }

        const isCorrect = piece === slot;
        const isSel = this.jigsaw.selected === slot;
        ctx.strokeStyle = isSel ? '#ff5d8f' : isCorrect ? '#52b788' : '#d5bfa8';
        ctx.lineWidth = isSel ? 4 : 2;
        ctx.strokeRect(dx + 1.5, dy + 1.5, cell - 3, cell - 3);
      }

      // 👀 お手本プレビュー重ね表示
      if (this.jigsaw.previewTimer > 0 && img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.drawImage(img, ox, oy, size, size);
        ctx.restore();
      }
    }

    // スペシャル発動バナー
    if (this.bannerTimer > 0 && this.bannerText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.bannerTimer * 1.4);
      ctx.fillStyle = 'rgba(255, 93, 143, 0.92)';
      const bw = Math.min(w - 24, 240);
      ctx.beginPath();
      ctx.roundRect((w - bw) / 2, h * 0.22 - 16, bw, 32, 16);
      ctx.fill();
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.bannerText, w / 2, h * 0.22);
      ctx.restore();
    }
  }
}
