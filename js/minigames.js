/**
 * てとらびふう ポケット - 本格パズルミニゲーム3種
 * 1. テトリス (tetris): 7-Bag・ゴースト・ライン消去・スマホボタン＆スワイプ＆キーボード対応
 * 2. つむつむ (tsum): 物理落下＆なぞり消し・6個以上ボム・コンボスコア
 * 3. ジグソーパズル (jigsaw): 3匹＆思い出画像の3x3ピース入れ替えパズル（完成で次へ！）
 */

import { tamaSound } from './sound.js';

const MG_BEST_KEY = 'tetorabifu_mg_best_v2';

export const MINIGAME_LIST = [
  {
    id: 'tetris',
    emoji: '🧱',
    name: 'テトリス',
    desc: 'ブロックをそろえて消そう！ボタン・スワイプ・キー対応',
  },
  {
    id: 'tsum',
    emoji: '🐾',
    name: 'ツムツム',
    desc: '3匹のツムを3個以上なぞって消そう！6個でボム出現',
  },
  {
    id: 'jigsaw',
    emoji: '🧩',
    name: 'ジグソーパズル',
    desc: 'ピースを2つタップして入れ替え！3匹の絵を完成させよう',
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

// ツムツム＆ジグソー用画像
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

export class MinigameManager {
  constructor(callbacks) {
    this.cb = callbacks; // { spawnHearts, onFinish }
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

  start(gameId, w = 360, h = 360) {
    this.active = true;
    this.gameId = gameId;
    this.score = 0;
    this.time = 0;
    this.touchStart = null;

    if (gameId === 'tetris') {
      this.timeLeft = 90;
      this.tetris = {
        grid: Array.from({ length: T_ROWS }, () => Array(T_COLS).fill(null)),
        bag: [],
        current: null,
        lines: 0,
        dropTimer: 0,
      };
      this.spawnTetrisPiece();
    } else if (gameId === 'tsum') {
      this.timeLeft = 45;
      this.tsum = {
        items: [],
        chain: [],
        dragging: false,
        combo: 0,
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
    return { left, score: this.score, best, time: Math.max(0, Math.ceil(this.timeLeft)) };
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
    this.tetris.current = { type, matrix, x: Math.floor((T_COLS - matrix[0].length) / 2), y: 0 };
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
    } else if (act === 'rotate') {
      const N = p.matrix.length;
      const rot = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => p.matrix[N - 1 - c][r]));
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
    for (let y = 0; y < p.matrix.length; y++) {
      for (let x = 0; x < p.matrix[y].length; x++) {
        if (p.matrix[y][x] && p.y + y >= 0) t.grid[p.y + y][p.x + x] = p.type;
      }
    }
    let cleared = 0;
    for (let y = T_ROWS - 1; y >= 0; y--) {
      if (t.grid[y].every((c) => c !== null)) {
        t.grid.splice(y, 1);
        t.grid.unshift(Array(T_COLS).fill(null));
        cleared++; y++;
      }
    }
    if (cleared > 0) {
      t.lines += cleared;
      this.score += [0, 100, 260, 450, 750][cleared] || 750;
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
        // なぞり中のツムが暴れて離れないよう安定させる
        t.vx *= 0.2;
        t.vy *= 0.2;
      } else {
        t.vy += 0.45;
        t.vx *= 0.96;
        t.vy *= 0.96;
        t.x += t.vx;
        t.y += t.vy;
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
    // 画面外に大きくはみ出さないようガード
    for (const t of items) {
      if (t.y < topWall && t.vy < 0) t.vy = 0;
    }
  }

  clearTsumList(list, w, h, allowBomb = true) {
    if (!list.length) return;
    const ids = new Set(list.map((t) => t.id));
    let ax = 0, ay = 0;
    list.forEach((t) => { ax += t.x; ay += t.y; this.cb.spawnHearts(t.x, t.y, 2, '✨'); });
    ax /= list.length; ay /= list.length;

    this.tsum.items = this.tsum.items.filter((t) => !ids.has(t.id));
    this.tsum.combo++;
    this.score += list.length * list.length * 15;
    tamaSound.catchGood();

    if (allowBomb && list.length >= 6) {
      const r = list[0].r;
      this.tsum.items.push({ id: this.tsum.nextId++, type: 0, isBomb: true, x: ax, y: ay, vx: 0, vy: 0, r: r * 1.08 });
      tamaSound.levelUp();
    }
    this.refillTsums(w, h);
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

  /* ==================== 共通更新・入力・描画 ==================== */
  update(dt, w, h) {
    if (!this.active) return;
    this.time += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.stop(false);
      return;
    }

    if (this.gameId === 'tetris') {
      this.tetris.dropTimer += dt;
      const interval = Math.max(0.18, 0.7 - this.tetris.lines * 0.03);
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
        const victims = this.tsum.items.filter((t) => t.id === hit.id || Math.hypot(t.x - hit.x, t.y - hit.y) <= hit.r * 4.2);
        this.clearTsumList(victims, w, h, false);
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

        // 完成チェック！
        if (this.jigsaw.tiles.every((v, i) => v === i)) {
          this.jigsaw.solvedCount += 1;
          this.score += 250;
          this.timeLeft += 15;
          tamaSound.levelUp();
          this.cb.spawnHearts(w / 2, h / 2, 12, '🎉');
          setTimeout(() => {
            if (!this.active || this.gameId !== 'jigsaw') return;
            this.jigsaw.imgIdx = (this.jigsaw.imgIdx + 1) % JIGSAW_IMGS.length;
            this.shuffleJigsaw();
          }, 700);
        }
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
    else if (code === 'ArrowUp' || code === 'KeyZ') this.tetrisAction('rotate');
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

      const drawCell = (gx, gy, color, alpha = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(ox + gx * cell + 1, oy + gy * cell + 1, cell - 2, cell - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(ox + gx * cell + 1, oy + gy * cell + 1, cell - 2, 3);
        ctx.restore();
      };

      for (let y = 0; y < T_ROWS; y++) {
        for (let x = 0; x < T_COLS; x++) {
          if (this.tetris.grid[y][x]) drawCell(x, y, T_COLORS[this.tetris.grid[y][x]]);
        }
      }

      const p = this.tetris.current;
      if (p) {
        let gy = p.y;
        while (!this.tetrisCollides(p.matrix, p.x, gy + 1)) gy++;
        for (let y = 0; y < p.matrix.length; y++) {
          for (let x = 0; x < p.matrix[y].length; x++) {
            if (!p.matrix[y][x]) continue;
            drawCell(p.x + x, gy + y, T_COLORS[p.type], 0.22);
            drawCell(p.x + x, p.y + y, T_COLORS[p.type], 1);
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
          ctx.fillStyle = '#ffbe0b';
          ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.font = `${Math.round(t.r)}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🐾', 0, 2);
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
    }
  }
}
