/**
 * てとらびふう ポケット - 本格ミニゲーム3種エンジン
 * 1. おやつキャッチ DX（コンボ・フィーバー・ライフ制・ゴールデンボーン）
 * 2. ちょうちょジャンプ（2段ジャンプ対応の横スクロールランアクション）
 * 3. クッションかくれんぼ（9穴反射神経タップゲーム・コンボ加速）
 */

import { tamaSound } from './sound.js';
import { drawFullBodyDog } from './dogSprites.js';

const MG_BEST_KEY = 'tetorabifu_mg_best_v1';

export const MINIGAME_LIST = [
  {
    id: 'catch',
    emoji: '🦴',
    name: 'おやつキャッチ DX',
    desc: 'コンボ＆フィーバーで大量コイン！🌶️は避けよう',
  },
  {
    id: 'jump',
    emoji: '🦋',
    name: 'ちょうちょジャンプ',
    desc: 'タップで2段ジャンプ！障害物を避けて🦋を集めよう',
  },
  {
    id: 'peek',
    emoji: '🐾',
    name: 'クッションかくれんぼ',
    desc: 'ひょっこり出た3匹を素早くタップ！スピード加速！',
  },
];

export class MinigameManager {
  constructor(callbacks) {
    this.cb = callbacks; // { getSelectedPet, getPets, spawnHearts, onFinish }
    this.active = false;
    this.gameId = null;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.timeLeft = 30;
    this.lives = 3;
    this.fever = 0;
    this.time = 0;
    this.bestScores = this.loadBest();

    // 各ゲーム固有ステート
    this.catchState = null;
    this.jumpState = null;
    this.peekState = null;
  }

  loadBest() {
    try {
      return JSON.parse(localStorage.getItem(MG_BEST_KEY) || '{}');
    } catch {
      return {};
    }
  }

  saveBest(id, score) {
    if ((this.bestScores[id] || 0) < score) {
      this.bestScores[id] = score;
      try {
        localStorage.setItem(MG_BEST_KEY, JSON.stringify(this.bestScores));
      } catch { /* ignore */ }
      return true;
    }
    return false;
  }

  start(gameId) {
    this.active = true;
    this.gameId = gameId;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lives = 3;
    this.fever = 0;
    this.time = 0;

    if (gameId === 'catch') {
      this.timeLeft = 30;
      this.catchState = { x: 0.5, tx: 0.5, facing: 1, items: [], spawnTimer: 0.35 };
    } else if (gameId === 'jump') {
      this.timeLeft = 35;
      this.jumpState = {
        y: 0, vy: 0, jumpsLeft: 2, speed: 0.42, scroll: 0,
        obstacles: [], collectibles: [], obsTimer: 1.4, colTimer: 0.6, invuln: 0,
      };
    } else if (gameId === 'peek') {
      this.timeLeft = 28;
      this.peekState = {
        holes: Array.from({ length: 9 }, () => ({ active: false, timer: 0, petId: 0, bad: false, pop: 0 })),
        spawnTimer: 0.4,
      };
    }
  }

  stop(aborted = false) {
    if (!this.active) return;
    this.active = false;
    const isNewBest = !aborted && this.saveBest(this.gameId, this.score);
    const result = {
      gameId: this.gameId,
      score: this.score,
      maxCombo: this.maxCombo,
      isNewBest,
      aborted,
    };
    this.gameId = null;
    this.cb.onFinish(result);
  }

  getHudText() {
    const livesStr = '❤️'.repeat(Math.max(0, this.lives));
    const comboStr = this.combo >= 2 ? ` 🔥${this.combo}連` : '';
    return {
      left: `${livesStr}${comboStr}`,
      score: this.score,
      time: Math.max(0, Math.ceil(this.timeLeft)),
    };
  }

  /* ==================== 更新 ==================== */
  update(dt, w, h) {
    if (!this.active) return;
    this.time += dt;
    this.timeLeft -= dt;
    if (this.fever > 0) this.fever = Math.max(0, this.fever - dt);

    if (this.timeLeft <= 0 || this.lives <= 0) {
      this.stop(false);
      return;
    }

    if (this.gameId === 'catch') this.updateCatch(dt, w, h);
    else if (this.gameId === 'jump') this.updateJump(dt, w, h);
    else if (this.gameId === 'peek') this.updatePeek(dt, w, h);
  }

  updateCatch(dt, w, h) {
    const st = this.catchState;
    const dx = st.tx - st.x;
    if (Math.abs(dx) > 0.005) {
      st.facing = dx > 0 ? 1 : -1;
      st.x += dx * Math.min(1, dt * 14);
    }

    st.spawnTimer -= dt;
    if (st.spawnTimer <= 0) {
      const r = Math.random();
      let kind = 'treat', emoji = '🦴', pts = 10, bad = false;
      if (this.fever <= 0 && r < 0.2) {
        kind = 'bad'; emoji = '🌶️'; pts = 0; bad = true;
      } else if (r > 0.9) {
        kind = 'gold'; emoji = '🌟'; pts = 40;
      } else if (r > 0.84) {
        kind = 'clock'; emoji = '⏱️'; pts = 15;
      } else if (r > 0.6) {
        kind = 'cake'; emoji = '🍰'; pts = 20;
      } else if (r > 0.35) {
        kind = 'berry'; emoji = '🍓'; pts = 15;
      }

      st.items.push({
        x: 0.1 + Math.random() * 0.8,
        y: -0.06,
        vy: (0.34 + Math.random() * 0.22) * (this.fever > 0 ? 1.2 : 1),
        kind, emoji, pts, bad,
      });
      st.spawnTimer = this.fever > 0 ? 0.24 : Math.max(0.32, 0.58 - (30 - this.timeLeft) * 0.008);
    }

    const px = st.x * w;
    const py = h * 0.82;
    for (let i = st.items.length - 1; i >= 0; i--) {
      const it = st.items[i];
      it.y += it.vy * dt;
      const ix = it.x * w;
      const iy = it.y * h;
      if (Math.hypot(ix - px, iy - py) < 42) {
        if (it.bad) {
          this.lives -= 1;
          this.combo = 0;
          tamaSound.catchBad();
          this.cb.spawnHearts(px, py - 24, 5, '💥');
        } else {
          this.combo += 1;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          const mult = 1 + Math.min(2, Math.floor(this.combo / 4) * 0.5);
          this.score += Math.round(it.pts * mult);
          if (it.kind === 'clock') this.timeLeft += 4;
          if (this.combo > 0 && this.combo % 8 === 0) {
            this.fever = 5.0;
            tamaSound.levelUp();
          } else {
            tamaSound.catchGood();
          }
          this.cb.spawnHearts(px, py - 24, 4, it.kind === 'gold' ? '🌟' : '✨');
        }
        st.items.splice(i, 1);
      } else if (it.y > 1.05) {
        if (!it.bad && it.kind !== 'clock') this.combo = 0;
        st.items.splice(i, 1);
      }
    }
  }

  updateJump(dt, w, h) {
    const st = this.jumpState;
    st.speed = Math.min(0.72, 0.42 + (35 - this.timeLeft) * 0.008);
    st.scroll += st.speed * dt * w;
    if (st.invuln > 0) st.invuln -= dt;

    // 重力＆着地
    st.vy += 2.35 * dt;
    st.y += st.vy * dt;
    if (st.y >= 0) {
      st.y = 0;
      st.vy = 0;
      st.jumpsLeft = 2;
    }

    // 障害物スポーン
    st.obsTimer -= dt;
    if (st.obsTimer <= 0) {
      st.obstacles.push({ x: 1.08, emoji: Math.random() < 0.5 ? '🪵' : '🪨' });
      st.obsTimer = Math.max(0.95, 1.85 - (35 - this.timeLeft) * 0.02) * (0.8 + Math.random() * 0.4);
    }

    // ちょうちょ＆ハイビスカススポーン
    st.colTimer -= dt;
    if (st.colTimer <= 0) {
      const high = Math.random() < 0.55;
      st.collectibles.push({
        x: 1.08,
        y: high ? 0.48 : 0.68,
        emoji: high ? '🦋' : (Math.random() < 0.5 ? '🌺' : '🦴'),
        pts: high ? 25 : 15,
      });
      st.colTimer = 0.65 + Math.random() * 0.45;
    }

    const px = w * 0.24;
    const py = h * 0.78 + st.y * h;

    for (let i = st.obstacles.length - 1; i >= 0; i--) {
      const ob = st.obstacles[i];
      ob.x -= st.speed * dt;
      if (st.invuln <= 0 && Math.hypot(ob.x * w - px, h * 0.8 - py) < 30) {
        this.lives -= 1;
        this.combo = 0;
        st.invuln = 1.2;
        tamaSound.catchBad();
        this.cb.spawnHearts(px, py - 18, 6, '💦');
        st.obstacles.splice(i, 1);
      } else if (ob.x < -0.1) {
        this.score += 5;
        st.obstacles.splice(i, 1);
      }
    }

    for (let i = st.collectibles.length - 1; i >= 0; i--) {
      const c = st.collectibles[i];
      c.x -= st.speed * dt;
      const cy = c.y * h + Math.sin(this.time * 6 + i) * 6;
      if (Math.hypot(c.x * w - px, cy - py) < 38) {
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += c.pts + Math.min(20, this.combo * 2);
        tamaSound.catchGood();
        this.cb.spawnHearts(c.x * w, cy, 4, '✨');
        st.collectibles.splice(i, 1);
      } else if (c.x < -0.1) {
        st.collectibles.splice(i, 1);
      }
    }
  }

  updatePeek(dt) {
    const st = this.peekState;
    st.spawnTimer -= dt;
    const activeCount = st.holes.filter((h) => h.active).length;
    if (st.spawnTimer <= 0 && activeCount < 3) {
      const empty = st.holes.map((h, i) => (h.active ? -1 : i)).filter((i) => i >= 0);
      if (empty.length > 0) {
        const idx = empty[Math.floor(Math.random() * empty.length)];
        const hole = st.holes[idx];
        hole.active = true;
        hole.bad = Math.random() < 0.2;
        hole.petId = Math.floor(Math.random() * 3);
        hole.timer = Math.max(0.75, 1.55 - (28 - this.timeLeft) * 0.025);
        hole.pop = 0;
      }
      st.spawnTimer = Math.max(0.32, 0.72 - (28 - this.timeLeft) * 0.012);
    }

    st.holes.forEach((h) => {
      if (!h.active) return;
      h.pop = Math.min(1, h.pop + dt * 8);
      h.timer -= dt;
      if (h.timer <= 0) {
        if (!h.bad) this.combo = 0;
        h.active = false;
      }
    });
  }

  /* ==================== 入力 ==================== */
  onPointerDown(rx, ry, w, h) {
    if (!this.active) return;
    if (this.gameId === 'catch') {
      this.catchState.tx = Math.max(0.1, Math.min(0.9, rx));
    } else if (this.gameId === 'jump') {
      const st = this.jumpState;
      if (st.jumpsLeft > 0) {
        st.vy = st.jumpsLeft === 2 ? -0.92 : -0.78;
        st.jumpsLeft--;
        tamaSound.beep();
        this.cb.spawnHearts(w * 0.24, h * 0.78 + st.y * h, 3, '💨');
      }
    } else if (this.gameId === 'peek') {
      const st = this.peekState;
      for (let i = 0; i < 9; i++) {
        const hole = st.holes[i];
        if (!hole.active) continue;
        const col = i % 3;
        const row = Math.floor(i / 3);
        const hx = w * (0.22 + col * 0.28);
        const hy = h * (0.3 + row * 0.25);
        if (Math.hypot(rx * w - hx, ry * h - hy) < 42) {
          hole.active = false;
          if (hole.bad) {
            this.lives -= 1;
            this.combo = 0;
            tamaSound.catchBad();
            this.cb.spawnHearts(hx, hy, 5, '💥');
          } else {
            this.combo += 1;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            this.score += 15 + Math.min(25, this.combo * 3);
            tamaSound.catchGood();
            this.cb.spawnHearts(hx, hy - 14, 5, '❤️');
          }
          break;
        }
      }
    }
  }

  onPointerMove(rx) {
    if (!this.active || this.gameId !== 'catch') return;
    this.catchState.tx = Math.max(0.1, Math.min(0.9, rx));
  }

  onKeyDown(code) {
    if (!this.active) return;
    if (this.gameId === 'catch') {
      if (code === 'ArrowLeft') this.catchState.tx = Math.max(0.1, this.catchState.tx - 0.14);
      if (code === 'ArrowRight') this.catchState.tx = Math.min(0.9, this.catchState.tx + 0.14);
    } else if (this.gameId === 'jump' && (code === 'Space' || code === 'ArrowUp')) {
      this.onPointerDown(0.5, 0.5, 320, 320);
    }
  }

  /* ==================== 描画 ==================== */
  draw(ctx, w, h) {
    if (!this.active) return;

    if (this.gameId === 'catch') {
      if (this.fever > 0) {
        ctx.fillStyle = 'rgba(255, 214, 102, 0.18)';
        ctx.fillRect(0, 0, w, h);
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ff5d8f';
        ctx.textAlign = 'center';
        ctx.fillText('✨ FEVER TIME!! ✨', w / 2, h * 0.2);
      }

      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.catchState.items.forEach((it) => ctx.fillText(it.emoji, it.x * w, it.y * h));

      const pet = { ...this.cb.getSelectedPet(), pose: 'walk', facing: this.catchState.facing, bob: this.time * 4.5 };
      drawFullBodyDog(ctx, pet, this.catchState.x * w, h * 0.82, 1.45, this.time, true);
    } else if (this.gameId === 'jump') {
      // 芝生の爽やかランコース
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.82);
      sky.addColorStop(0, '#90e0ef');
      sky.addColorStop(1, '#fff3d6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.82);

      ctx.fillStyle = '#74c69d';
      ctx.fillRect(0, h * 0.8, w, h * 0.2);
      // スクロールする芝の模様
      ctx.fillStyle = '#52b788';
      const off = this.jumpState.scroll % 40;
      for (let x = -off; x < w + 40; x += 40) {
        ctx.fillRect(x, h * 0.82, 18, 5);
      }

      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.jumpState.obstacles.forEach((ob) => ctx.fillText(ob.emoji, ob.x * w, h * 0.79));
      this.jumpState.collectibles.forEach((c, i) => {
        ctx.fillText(c.emoji, c.x * w, c.y * h + Math.sin(this.time * 6 + i) * 6);
      });

      const pet = {
        ...this.cb.getSelectedPet(),
        pose: this.jumpState.y < -0.02 ? 'happy' : 'walk',
        facing: 1,
        bob: this.time * 5.5,
      };
      ctx.save();
      if (this.jumpState.invuln > 0 && Math.floor(this.time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
      drawFullBodyDog(ctx, pet, w * 0.24, h * 0.78 + this.jumpState.y * h, 1.35, this.time, false);
      ctx.restore();
    } else if (this.gameId === 'peek') {
      const pets = this.cb.getPets();
      for (let i = 0; i < 9; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const hx = w * (0.22 + col * 0.28);
        const hy = h * (0.32 + row * 0.25);

        // 白いクッション穴
        ctx.fillStyle = '#fff9f0';
        ctx.strokeStyle = '#d6bfa8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(hx, hy + 14, 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const hole = this.peekState.holes[i];
        if (hole.active) {
          const lift = hole.pop * 22;
          if (hole.bad) {
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🌶️', hx, hy + 14 - lift);
          } else {
            const p = { ...pets[hole.petId], pose: 'happy', facing: 1, bob: this.time * 3 };
            drawFullBodyDog(ctx, p, hx, hy + 16 - lift, 1.05, this.time, false);
          }
        }
      }
    }
  }
}
