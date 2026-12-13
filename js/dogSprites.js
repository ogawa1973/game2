/**
 * てとら（ポメラニアン♂）・らびぃ（パピヨン♂）・ふうか（ミニチュアダックス♀）
 * AI生成オリジナル 2x2 アニメスプライトシート描画エンジン
 * - 各シートを 2x2（歩き1 / 歩き2 / すやすや / お腹見せ）に自動分割
 * - 外周フラッドフィルでミントグリーン背景 (#C8FFD4) を完全透過＆境界アンチエイリアス
 * - 各コマの余白を自動トリミングして足元位置をピッタリ揃え、60fpsぷにぷに補間で滑らか表示
 */

const SHEET_SRCS = [
  'assets/sheets/tetora_sheet.jpg',
  'assets/sheets/rabi_sheet.jpg',
  'assets/sheets/fuka_sheet.jpg',
];

// 犬種ごとのサイズ比（てとら小柄・らびぃ中・ふうか胴長）
const BREED_SCALE = [0.9, 1.0, 1.1];

// 成長段階（Lv.1-2: 赤ちゃん / Lv.3-5: こども / Lv.6+: 成犬）
export function getGrowthStage(lv) {
  if (lv <= 2) return { key: 'baby', label: '赤ちゃん', icon: '🍼', scale: 0.72, speedMult: 0.78 };
  if (lv <= 5) return { key: 'child', label: 'こども', icon: '🐾', scale: 0.88, speedMult: 0.95 };
  return { key: 'adult', label: '成犬', icon: '✨', scale: 1.06, speedMult: 1.05 };
}

// 処理済みフレームキャッシュ: frames[dogId] = { walk1, walk2, sleep, belly }
const frames = [null, null, null];

/**
 * 2x2シートの1象限を切り出し、外周フラッドフィルで背景透過＋自動トリミングする
 */
function extractCutoutFrame(img, col, row) {
  const halfW = Math.floor(img.naturalWidth / 2);
  const halfH = Math.floor(img.naturalHeight / 2);
  const size = 240;

  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d', { willReadFrequently: true });
  octx.drawImage(img, col * halfW, row * halfH, halfW, halfH, 0, 0, size, size);

  const imgData = octx.getImageData(0, 0, size, size);
  const d = imgData.data;

  // 四隅からミントグリーン背景色を自動サンプリング
  const sampleIdxs = [
    (2 * size + 2) * 4,
    (2 * size + (size - 3)) * 4,
    ((size - 3) * size + 2) * 4,
    ((size - 3) * size + (size - 3)) * 4,
  ];
  let br = 0, bg = 0, bb = 0;
  sampleIdxs.forEach((idx) => {
    br += d[idx]; bg += d[idx + 1]; bb += d[idx + 2];
  });
  br /= 4; bg /= 4; bb /= 4;

  const tol = 58;
  const visited = new Uint8Array(size * size);
  const isBg = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0, tail = 0;

  const isGreenBg = (pos) => {
    const i = pos * 4;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const dist = Math.hypot(r - br, g - bg, b - bb);
    if (dist < tol) return true;
    // JPEG圧縮でわずかに色が揺れたミントグリーンも拾う（緑が赤より十分強い明色）
    if (dist < tol + 24 && g > r + 14 && g > 175) return true;
    return false;
  };

  const enqueue = (x, y) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const pos = y * size + x;
    if (visited[pos]) return;
    visited[pos] = 1;
    if (isGreenBg(pos)) {
      isBg[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < size; x++) { enqueue(x, 0); enqueue(x, size - 1); }
  for (let y = 0; y < size; y++) { enqueue(0, y); enqueue(size - 1, y); }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % size;
    const y = (pos - x) / size;
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  // 透過適用＋境界の緑にじみ軽減＋バウンディングボックス算出
  let minX = size, minY = size, maxX = 0, maxY = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pos = y * size + x;
      const i = pos * 4;
      if (isBg[pos]) {
        d[i + 3] = 0;
      } else {
        const adjBg =
          (x > 0 && isBg[pos - 1]) ||
          (x < size - 1 && isBg[pos + 1]) ||
          (y > 0 && isBg[pos - size]) ||
          (y < size - 1 && isBg[pos + size]);
        if (adjBg) {
          // 縁のミント色にじみを抑えて滑らかにする
          if (d[i + 1] > d[i] + 10) d[i + 1] = Math.round((d[i] + d[i + 2]) / 2);
          d[i + 3] = 200;
        }
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  octx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) return off;

  // 余白をトリミングして綺麗な正方形に収める（足元を揃える）
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const pad = 4;
  const out = document.createElement('canvas');
  out.width = bw + pad * 2;
  out.height = bh + pad * 2;
  out.getContext('2d').drawImage(off, minX, minY, bw, bh, pad, pad, bw, bh);
  return out;
}

SHEET_SRCS.forEach((src, idx) => {
  const img = new Image();
  img.onload = () => {
    frames[idx] = {
      walk1: extractCutoutFrame(img, 0, 0),
      walk2: extractCutoutFrame(img, 1, 0),
      sleep: extractCutoutFrame(img, 0, 1),
      belly: extractCutoutFrame(img, 1, 1),
    };
  };
  img.src = src;
});

export function drawFullBodyDog(ctx, pet, x, y, scale = 1, time = 0, isSelected = false) {
  const stage = getGrowthStage(pet.lv || 1);
  const s = scale * (BREED_SCALE[pet.id] || 1) * stage.scale;
  const dir = pet.facing < 0 ? -1 : 1;
  const pose = pet.pose || 'walk';

  let frameKey = 'walk1';
  let bounceY = 0;
  let squash = 0;
  let tilt = 0;

  if (pose === 'belly') {
    frameKey = 'belly';
    squash = Math.sin(time * 9) * 0.035;
    tilt = Math.sin(time * 7) * 0.04;
  } else if (pose === 'sleep') {
    frameKey = 'sleep';
    squash = Math.sin(time * 2.2 + pet.id) * 0.025;
  } else if (pose === 'lie') {
    frameKey = 'sleep';
    squash = Math.sin(time * 3 + pet.id) * 0.02;
  } else if (pose === 'happy' || pose === 'eat') {
    const hop = Math.sin(time * 8.5 + pet.id);
    frameKey = hop >= 0 ? 'walk2' : 'walk1';
    bounceY = Math.abs(hop) * -8;
    squash = hop * 0.045;
  } else if (pose === 'walk') {
    const stepCycle = Math.sin(pet.bob * 2.5);
    frameKey = stepCycle >= 0 ? 'walk1' : 'walk2';
    bounceY = Math.abs(stepCycle) * -5;
    squash = stepCycle * 0.032;
    tilt = stepCycle * 0.03;
  } else {
    // sit
    frameKey = 'walk1';
    squash = Math.sin(time * 3.0 + pet.id) * 0.02;
  }

  ctx.save();
  ctx.translate(x, y);

  // 選択中のやわらかいリング
  if (isSelected) {
    ctx.fillStyle = 'rgba(255, 93, 143, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 18 * s, 30 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 93, 143, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // やわらかい接地影
  const sh = ctx.createRadialGradient(0, 17 * s, 2, 0, 17 * s, 29 * s);
  sh.addColorStop(0, 'rgba(90, 56, 34, 0.26)');
  sh.addColorStop(1, 'rgba(90, 56, 34, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 17 * s, 26 * s, 7.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const sprite = frames[pet.id]?.[frameKey];
  if (sprite) {
    const targetH = (pose === 'sleep' || pose === 'lie' || pose === 'belly' ? 58 : 74) * s;
    const aspect = sprite.width / sprite.height;
    const drawH = targetH;
    const drawW = targetH * aspect;

    ctx.save();
    // 足元 (y = 17*s) を基準にぷにぷに伸縮＆バウンド！
    ctx.translate(0, 17 * s + bounceY);
    ctx.rotate(dir * tilt);
    ctx.scale(dir * (1 - squash), 1 + squash);
    ctx.drawImage(sprite, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();

    // 成犬（Lv.6以上）でミニ王冠👑
    if (stage.key === 'adult') {
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑', 0, 17 * s - drawH - 4 + bounceY);
    }
  }

  ctx.restore();
}
