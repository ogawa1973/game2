/**
 * ゆるふわ手描きイラスト調（太いこげ茶ライン・ぷっくり2頭身・複数ポーズのコマアニメ）
 * てとら（ポメラニアン♂）・らびぃ（パピヨン♂）・ふうか（ミニチュアダックス♀）
 *
 * 参考イラストのタッチ：
 * - 温かみのある太いこげ茶の線 (#5a3822)
 * - 顔・もこもこ胸毛・ぷっくり手足がひとつながりの可愛いシルエット
 * - つぶらな大きな瞳、小さな鼻、にっこり開いたピンクの口、ほわっとチーク
 * - コマ送りアニメーション（歩き1 / 歩き2 / おすわり / 寝転び・すやすや / お腹見せ）
 */

const INK = '#5a3822';

function svgToImage(svgBody) {
  const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${svgBody}</svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(full);
  return img;
}

/* ==================== 1. てとら（もこもこクリームポメラニアン♂） ==================== */
function makeTetoraSVG(pose) {
  const fur = '#fff2d6';
  const shade = '#f3d9a8';
  const cheek = '#ff9eb5';

  if (pose === 'belly') {
    return `
      <!-- しっぽ -->
      <path d="M18 76 C6 70, 6 56, 18 56 C24 56, 26 66, 22 74 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <!-- ごろーん仰向けもこもこボディ -->
      <path d="M22 76 C18 58, 34 50, 56 50 C76 50, 92 58, 92 74 C92 88, 76 94, 54 94 C34 94, 22 88, 22 76 Z" fill="${fur}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <!-- ふわふわお腹 -->
      <ellipse cx="54" cy="68" rx="22" ry="11" fill="#fffaf0"/>
      <!-- バタバタ4本足＋ピンク肉球 -->
      <g stroke="${INK}" stroke-width="3.4" fill="${fur}">
        <ellipse cx="36" cy="46" rx="6.5" ry="11" transform="rotate(-14 36 46)"/>
        <ellipse cx="50" cy="43" rx="6.5" ry="11" transform="rotate(-5 50 43)"/>
        <ellipse cx="66" cy="44" rx="6.5" ry="11" transform="rotate(8 66 44)"/>
        <ellipse cx="78" cy="49" rx="6" ry="10" transform="rotate(20 78 49)"/>
      </g>
      <circle cx="35" cy="41" r="2.6" fill="${cheek}"/><circle cx="50" cy="38" r="2.6" fill="${cheek}"/>
      <circle cx="67" cy="39" r="2.6" fill="${cheek}"/><circle cx="80" cy="44" r="2.4" fill="${cheek}"/>
      <!-- 上向きのニコニコ顔 -->
      <g transform="translate(88, 66) rotate(-58)">
        <path d="M-16 -12 L-22 -27 L-6 -19 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M8 -18 L20 -27 L18 -10 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M-20 0 C-22 -14, -10 -22, 2 -22 C16 -22, 23 -12, 21 2 C19 14, 10 19, -2 19 C-14 19, -20 11, -20 0 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6"/>
        <path d="M-10 -2 Q-6 -7 -2 -2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <path d="M5 -2 Q9 -7 13 -2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="2" cy="3" rx="3" ry="2.2" fill="${INK}"/>
        <path d="M-2 7 Q2 13 6 7 Z" fill="#ff758f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="-11" cy="4" rx="4" ry="2.2" fill="${cheek}" opacity="0.6"/>
        <ellipse cx="13" cy="4" rx="4" ry="2.2" fill="${cheek}" opacity="0.6"/>
      </g>
      <!-- うれしい動き線 -->
      <path d="M44 26 L42 18 M58 23 L58 15 M72 26 L75 19" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    `;
  }

  if (pose === 'sleep' || pose === 'lie') {
    const isSleep = pose === 'sleep';
    return `
      <!-- しっぽ -->
      <path d="M22 76 C10 72, 10 56, 24 56 C30 56, 32 66, 28 74 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6"/>
      <!-- ぺたんともこもこボディ -->
      <path d="M24 84 C20 68, 36 58, 58 58 C78 58, 92 68, 90 84 C88 94, 72 96, 54 96 C34 96, 24 92, 24 84 Z" fill="${fur}" stroke="${INK}" stroke-width="3.8"/>
      <!-- 前足ちょこん -->
      <ellipse cx="94" cy="90" rx="10" ry="6" fill="${fur}" stroke="${INK}" stroke-width="3.4"/>
      <!-- 頭 -->
      <g transform="translate(80, 68) rotate(${isSleep ? 10 : 0})">
        <path d="M-16 -12 L-22 -28 L-6 -19 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M6 -19 L18 -27 L17 -10 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M-21 0 C-23 -15, -10 -23, 3 -23 C17 -23, 24 -12, 22 2 C20 15, 10 20, -2 20 C-15 20, -21 11, -21 0 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6"/>
        ${isSleep
          ? `<path d="M-7 0 Q-3 4 1 0 M8 0 Q12 4 16 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`
          : `<circle cx="-3" cy="-2" r="3.6" fill="${INK}"/><circle cx="12" cy="-2" r="3.6" fill="${INK}"/><circle cx="-4.2" cy="-3.2" r="1.2" fill="#fff"/><circle cx="10.8" cy="-3.2" r="1.2" fill="#fff"/>`
        }
        <ellipse cx="5" cy="4" rx="2.8" ry="2" fill="${INK}"/>
        <ellipse cx="-10" cy="4" rx="3.8" ry="2.2" fill="${cheek}" opacity="0.5"/>
        <ellipse cx="16" cy="4" rx="3.8" ry="2.2" fill="${cheek}" opacity="0.5"/>
      </g>
    `;
  }

  // walk1 / walk2 / sit / happy
  const step = pose === 'walk2';
  const happy = pose === 'happy';
  const pawLift = happy ? -10 : (step ? -6 : 0);
  const backLift = step ? 0 : -5;
  return `
    <!-- ふわふわ巻きしっぽ -->
    <path d="M24 70 C10 66, 8 48, 22 46 C31 45, 36 55, 32 66 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <!-- ぷっくり後ろ足＆前足 -->
    <path d="M32 82 C30 92, 34 100, 41 99 C47 98, 47 90, 46 82" fill="${shade}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M48 ${84 + backLift} C46 ${94 + backLift}, 51 ${101 + backLift}, 58 ${100 + backLift} C63 ${99 + backLift}, 63 ${91 + backLift}, 62 ${84 + backLift}" fill="${fur}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- もこもこ胴体＋胸毛 -->
    <path d="M26 70 C24 54, 40 46, 60 48 C78 50, 88 60, 86 76 C84 88, 70 92, 52 91 C35 90, 26 84, 26 70 Z" fill="${fur}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
    <!-- ぴょこんと上がる前足 -->
    <path d="M74 ${78 + pawLift} C74 ${90 + pawLift}, 80 ${98 + pawLift}, 87 ${96 + pawLift} C93 ${94 + pawLift}, 92 ${84 + pawLift}, 86 ${76 + pawLift}" fill="${fur}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- もこもこ頭（見上げ可愛い角度） -->
    <g transform="translate(76, 44) rotate(${happy ? -8 : 0})">
      <path d="M-16 -12 L-22 -28 L-5 -19 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M6 -19 L20 -28 L18 -10 Z" fill="${shade}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M-22 2 C-24 -14, -12 -24, 3 -24 C18 -24, 26 -13, 24 2 C22 15, 12 22, -2 21 C-16 20, -22 12, -22 2 Z" fill="${fur}" stroke="${INK}" stroke-width="3.6"/>
      ${happy
        ? `<path d="M-6 -2 Q-2 -7 2 -2 M10 -2 Q14 -7 18 -2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
        : `<circle cx="-2" cy="-2" r="3.8" fill="${INK}"/><circle cx="13" cy="-2" r="3.8" fill="${INK}"/><circle cx="-3.3" cy="-3.4" r="1.3" fill="#fff"/><circle cx="11.7" cy="-3.4" r="1.3" fill="#fff"/>`
      }
      <ellipse cx="6" cy="3.5" rx="3" ry="2.2" fill="${INK}"/>
      <path d="M2 7 Q6 14 10 7 Z" fill="#ff758f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="-10" cy="4" rx="4" ry="2.3" fill="${cheek}" opacity="0.55"/>
      <ellipse cx="17" cy="4" rx="4" ry="2.3" fill="${cheek}" opacity="0.55"/>
    </g>
    ${happy ? `<path d="M96 66 L104 62 M99 74 L107 74" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : ''}
  `;
}

/* ==================== 2. らびぃ（参考イラストそっくりな茶白パピヨン♂） ==================== */
function makeRabiSVG(pose) {
  const white = '#fffaf2';
  const brown = '#b85a2a';
  const brownDark = '#8c3d18';
  const cheek = '#ff9eb5';

  if (pose === 'belly') {
    return `
      <!-- ふわふわ白しっぽ -->
      <path d="M22 78 C6 76, 4 56, 20 54 C28 53, 30 66, 24 76 Z" fill="${white}" stroke="${INK}" stroke-width="3.6"/>
      <!-- 仰向けボディ -->
      <path d="M24 76 C22 58, 38 50, 58 50 C78 50, 92 60, 90 76 C88 90, 74 94, 54 94 C34 94, 24 88, 24 76 Z" fill="${white}" stroke="${INK}" stroke-width="3.8"/>
      <!-- バタバタ足＋肉球 -->
      <g stroke="${INK}" stroke-width="3.4" fill="${white}">
        <ellipse cx="36" cy="46" rx="6" ry="11" transform="rotate(-14 36 46)"/>
        <ellipse cx="50" cy="42" rx="6" ry="11" transform="rotate(-4 50 42)"/>
        <ellipse cx="66" cy="43" rx="6" ry="11" transform="rotate(8 66 43)"/>
        <ellipse cx="78" cy="49" rx="5.5" ry="10" transform="rotate(20 78 49)"/>
      </g>
      <circle cx="35" cy="41" r="2.5" fill="${cheek}"/><circle cx="50" cy="37" r="2.5" fill="${cheek}"/>
      <circle cx="67" cy="38" r="2.5" fill="${cheek}"/><circle cx="80" cy="44" r="2.3" fill="${cheek}"/>
      <!-- 上向きパピヨン顔（大きな蝶々耳！） -->
      <g transform="translate(86, 66) rotate(-56)">
        <path d="M-12 -10 C-30 -24, -36 -4, -22 8 C-14 14, -8 6, -8 0 Z" fill="${brown}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M10 -10 C28 -24, 34 -4, 20 8 C12 14, 6 6, 6 0 Z" fill="${brown}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
        <ellipse cx="0" cy="0" rx="17" ry="16" fill="${white}" stroke="${INK}" stroke-width="3.6"/>
        <path d="M-16 -4 C-14 -14, -4 -16, -3 -4 C-3 4, -12 6, -16 -4 Z" fill="${brown}"/>
        <path d="M16 -4 C14 -14, 4 -16, 3 -4 C3 4, 12 6, 16 -4 Z" fill="${brown}"/>
        <path d="M-9 -1 Q-5 -6 -1 -1 M4 -1 Q8 -6 12 -1" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <ellipse cx="1.5" cy="3.5" rx="2.6" ry="2" fill="${INK}"/>
        <path d="M-2 7 Q1.5 13 5 7 Z" fill="#ff758f" stroke="${INK}" stroke-width="2"/>
      </g>
      <path d="M44 26 L42 18 M58 23 L58 15 M72 26 L75 19" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    `;
  }

  if (pose === 'sleep' || pose === 'lie') {
    const isSleep = pose === 'sleep';
    return `
      <path d="M24 80 C8 76, 8 54, 24 52 C32 52, 34 66, 28 76 Z" fill="${white}" stroke="${INK}" stroke-width="3.6"/>
      <path d="M26 84 C22 66, 38 56, 60 58 C80 60, 92 70, 90 84 C88 94, 72 96, 54 96 C34 96, 26 92, 26 84 Z" fill="${white}" stroke="${INK}" stroke-width="3.8"/>
      <ellipse cx="48" cy="70" rx="13" ry="8" fill="${brown}"/>
      <ellipse cx="94" cy="90" rx="9" ry="5.5" fill="${white}" stroke="${INK}" stroke-width="3.4"/>
      <g transform="translate(78, 66) rotate(${isSleep ? 10 : 0})">
        <path d="M-12 -10 C-32 -28, -38 -2, -20 12 C-12 16, -6 6, -6 0 Z" fill="${brown}" stroke="${INK}" stroke-width="3.4"/>
        <path d="M8 -10 C28 -28, 34 -4, 18 10 C10 14, 6 6, 6 0 Z" fill="${brown}" stroke="${INK}" stroke-width="3.4"/>
        <ellipse cx="0" cy="0" rx="17" ry="16" fill="${white}" stroke="${INK}" stroke-width="3.6"/>
        <path d="M-15 -3 C-13 -14, -4 -16, -2 -3 C-2 5, -11 7, -15 -3 Z" fill="${brown}"/>
        <path d="M16 -3 C14 -14, 5 -16, 4 -3 C4 5, 12 7, 16 -3 Z" fill="${brown}"/>
        ${isSleep
          ? `<path d="M-6 0 Q-2 4 2 0 M7 0 Q11 4 15 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`
          : `<circle cx="-2" cy="-1" r="3.6" fill="${INK}"/><circle cx="11" cy="-1" r="3.6" fill="${INK}"/><circle cx="-3.2" cy="-2.2" r="1.2" fill="#fff"/><circle cx="9.8" cy="-2.2" r="1.2" fill="#fff"/>`
        }
        <ellipse cx="5" cy="4" rx="2.6" ry="2" fill="${INK}"/>
      </g>
    `;
  }

  // walk1 / walk2 / sit / happy（参考画像のパピヨンそのものの可愛さ！）
  const step = pose === 'walk2';
  const happy = pose === 'happy';
  const pawLift = happy ? -14 : (step ? -7 : 0);
  const backLift = step ? 0 : -5;
  return `
    <!-- ふさふさ白しっぽ（毛先ギザギザ） -->
    <path d="M26 78 C8 76, 6 52, 22 46 C30 43, 38 50, 34 62 C38 68, 34 78, 26 78 Z" fill="${white}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- 後ろ足 -->
    <path d="M36 82 C34 93, 38 102, 46 101 C52 100, 52 92, 50 82" fill="${white}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M52 ${84 + backLift} C50 ${95 + backLift}, 55 ${102 + backLift}, 62 ${101 + backLift} C67 ${100 + backLift}, 67 ${91 + backLift}, 65 ${84 + backLift}" fill="${white}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <!-- すらっとふわふわ胴体＋背中の茶色模様 -->
    <path d="M30 74 C28 56, 46 46, 66 50 C82 54, 90 64, 84 78 C78 90, 62 92, 46 90 C34 89, 30 84, 30 74 Z" fill="${white}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
    <path d="M38 66 C40 54, 56 52, 60 64 C62 72, 50 78, 42 74 C38 72, 37 70, 38 66 Z" fill="${brown}"/>
    <!-- ちょこんと上げた前足（ピンク肉球チラ見え） -->
    <path d="M74 ${74 + pawLift} C78 ${84 + pawLift}, 88 ${86 + pawLift}, 94 ${78 + pawLift} C98 ${72 + pawLift}, 92 ${64 + pawLift}, 82 ${66 + pawLift}" fill="${white}" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${happy ? `<circle cx="91" cy="${75 + pawLift}" r="2.8" fill="${cheek}"/>` : ''}
    <!-- 大きな蝶々飾り耳のパピヨン頭 -->
    <g transform="translate(74, 44) rotate(${happy ? -10 : -3})">
      <!-- 奥の大きな蝶々耳 -->
      <path d="M4 -12 C12 -36, 36 -30, 32 -6 C30 6, 16 8, 8 0 Z" fill="${brownDark}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      <!-- 手前の大きなフサフサ蝶々耳 -->
      <path d="M-8 -8 C-28 -32, -46 -10, -28 14 C-18 24, -6 14, -4 2 Z" fill="${brown}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- 顔ベース（白ブレイズ） -->
      <ellipse cx="4" cy="2" rx="17.5" ry="16" fill="${white}" stroke="${INK}" stroke-width="3.6"/>
      <!-- 両頬の赤茶模様 -->
      <path d="M-13 -2 C-12 -14, -1 -16, 1 -4 C1 6, -9 9, -13 -2 Z" fill="${brown}"/>
      <path d="M20 -4 C18 -14, 10 -15, 9 -4 C9 4, 17 5, 20 -4 Z" fill="${brown}"/>
      <!-- つぶらな瞳 -->
      ${happy
        ? `<path d="M-2 0 Q2 -5 6 0 M11 -1 Q15 -6 18 -1" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`
        : `<circle cx="1" cy="0" r="3.8" fill="${INK}"/><circle cx="14" cy="-1" r="3.5" fill="${INK}"/><circle cx="0" cy="-1.2" r="1.2" fill="#fff"/><circle cx="13" cy="-2.2" r="1.1" fill="#fff"/>`
      }
      <!-- 小さな鼻＆ニコニコお口 -->
      <ellipse cx="9" cy="4" rx="2.7" ry="2" fill="${INK}"/>
      <path d="M5 8 Q9 14 13 8 Z" fill="#ff758f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="-6" cy="6" rx="3.8" ry="2.1" fill="${cheek}" opacity="0.5"/>
    </g>
    <!-- 楽しい動き線 -->
    <path d="M98 62 L106 58 M101 70 L109 70 M99 78 L106 82" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
  `;
}

/* ==================== 3. ふうか（つやつや黒ミニチュアダックス♀・胴長短足） ==================== */
function makeFukaSVG(pose) {
  const black = '#2d2b36';
  const soft = '#454152';
  const muzzle = '#9e8f85';
  const cheek = '#ff9eb5';
  const darkInk = '#17151c';

  const hibiscus = `
    <g transform="translate(-8, -15)">
      <circle cx="0" cy="-4" r="3.8" fill="#ff4d6d"/><circle cx="4" cy="-1" r="3.8" fill="#ff4d6d"/>
      <circle cx="2.5" cy="3.5" r="3.8" fill="#ff4d6d"/><circle cx="-2.5" cy="3.5" r="3.8" fill="#ff4d6d"/>
      <circle cx="-4" cy="-1" r="3.8" fill="#ff4d6d"/>
      <circle cx="0" cy="0" r="2.6" fill="#ffd166"/>
    </g>
  `;

  if (pose === 'belly') {
    return `
      <!-- しっぽ -->
      <path d="M12 78 Q2 72 4 62" fill="none" stroke="${darkInk}" stroke-width="5.5" stroke-linecap="round"/>
      <!-- 胴長仰向けボディ -->
      <path d="M14 78 C12 62, 28 54, 54 54 C78 54, 94 62, 92 78 C90 90, 74 94, 52 94 C28 94, 14 90, 14 78 Z" fill="${black}" stroke="${darkInk}" stroke-width="3.6"/>
      <ellipse cx="52" cy="70" rx="25" ry="9" fill="${soft}"/>
      <!-- 短い4本足バタバタ＋肉球 -->
      <g stroke="${darkInk}" stroke-width="3.2" fill="${black}">
        <ellipse cx="28" cy="49" rx="5.5" ry="8.5" transform="rotate(-15 28 49)"/>
        <ellipse cx="44" cy="46" rx="5.5" ry="8.5" transform="rotate(-4 44 46)"/>
        <ellipse cx="64" cy="47" rx="5.5" ry="8.5" transform="rotate(8 64 47)"/>
        <ellipse cx="78" cy="51" rx="5.2" ry="8" transform="rotate(18 78 51)"/>
      </g>
      <circle cx="27" cy="45" r="2.2" fill="${cheek}"/><circle cx="44" cy="42" r="2.2" fill="${cheek}"/>
      <circle cx="65" cy="43" r="2.2" fill="${cheek}"/><circle cx="80" cy="47" r="2.1" fill="${cheek}"/>
      <!-- 上向きニコニコ顔 -->
      <g transform="translate(92, 68) rotate(-55)">
        <ellipse cx="-10" cy="4" rx="7" ry="14" fill="${black}" stroke="${darkInk}" stroke-width="3.2"/>
        <ellipse cx="0" cy="0" rx="16" ry="14" fill="${black}" stroke="${darkInk}" stroke-width="3.4"/>
        <ellipse cx="10" cy="4" rx="9" ry="6.5" fill="${muzzle}" stroke="${darkInk}" stroke-width="2.6"/>
        <path d="M-4 -2 Q0 -7 4 -2 M8 -2 Q12 -7 16 -2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="16" cy="2" rx="2.8" ry="2.1" fill="#0d0c10"/>
        <path d="M8 7 Q12 12 15 7 Z" fill="#ff758f"/>
        ${hibiscus}
      </g>
      <path d="M40 30 L38 22 M54 27 L54 19 M68 30 L71 23" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    `;
  }

  if (pose === 'sleep' || pose === 'lie') {
    const isSleep = pose === 'sleep';
    return `
      <path d="M14 82 Q4 76 6 66" fill="none" stroke="${darkInk}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M14 84 C12 68, 30 60, 56 60 C80 60, 94 70, 92 84 C90 94, 74 96, 52 96 C26 96, 14 92, 14 84 Z" fill="${black}" stroke="${darkInk}" stroke-width="3.6"/>
      <ellipse cx="96" cy="91" rx="8" ry="4.5" fill="${black}" stroke="${darkInk}" stroke-width="3.2"/>
      <g transform="translate(84, 70) rotate(${isSleep ? 10 : 0})">
        <ellipse cx="0" cy="0" rx="16" ry="14" fill="${black}" stroke="${darkInk}" stroke-width="3.4"/>
        <ellipse cx="12" cy="4" rx="9" ry="6.5" fill="${muzzle}" stroke="${darkInk}" stroke-width="2.6"/>
        <ellipse cx="-8" cy="6" rx="7" ry="14" transform="rotate(14 -8 6)" fill="${black}" stroke="${darkInk}" stroke-width="3.2"/>
        ${isSleep
          ? `<path d="M0 0 Q4 4 8 0" fill="none" stroke="#e2dcf2" stroke-width="2.6" stroke-linecap="round"/>`
          : `<circle cx="4" cy="-2" r="3.6" fill="#0d0c10" stroke="#7c7692" stroke-width="1"/><circle cx="2.8" cy="-3.2" r="1.2" fill="#fff"/>`
        }
        <ellipse cx="19" cy="2.5" rx="2.8" ry="2.1" fill="#0d0c10"/>
        ${hibiscus}
      </g>
    `;
  }

  // walk1 / walk2 / sit / happy（可愛い胴長短足ミニチュアダックス！）
  const step = pose === 'walk2';
  const happy = pose === 'happy';
  const pawLift = happy ? -8 : (step ? -5 : 0);
  const backLift = step ? 0 : -4;
  return `
    <!-- しなやか黒しっぽ -->
    <path d="M14 74 Q2 66 6 54" fill="none" stroke="${darkInk}" stroke-width="5.5" stroke-linecap="round"/>
    <!-- 短い4本足 -->
    <path d="M22 84 C20 94, 24 100, 30 99 C35 98, 35 91, 34 84" fill="${black}" stroke="${darkInk}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M36 ${86 + backLift} C34 ${95 + backLift}, 39 ${101 + backLift}, 45 ${100 + backLift} C50 ${99 + backLift}, 50 ${92 + backLift}, 48 ${86 + backLift}" fill="${black}" stroke="${darkInk}" stroke-width="3.4" stroke-linecap="round"/>
    <!-- つやつや胴長ボディ -->
    <path d="M14 76 C12 60, 30 52, 56 54 C78 56, 90 64, 88 78 C86 89, 70 92, 50 92 C26 92, 14 88, 14 76 Z" fill="${black}" stroke="${darkInk}" stroke-width="3.6"/>
    <ellipse cx="48" cy="64" rx="22" ry="4.5" fill="${soft}" opacity="0.65"/>
    <!-- 短い前足ちょこん -->
    <path d="M74 ${82 + pawLift} C74 ${92 + pawLift}, 80 ${98 + pawLift}, 86 ${96 + pawLift} C91 ${94 + pawLift}, 90 ${86 + pawLift}, 84 ${80 + pawLift}" fill="${black}" stroke="${darkInk}" stroke-width="3.4" stroke-linecap="round"/>
    <!-- 優しい垂れ耳ダックス頭 -->
    <g transform="translate(84, 52) rotate(${happy ? -8 : 0})">
      <ellipse cx="0" cy="0" rx="16" ry="14.5" fill="${black}" stroke="${darkInk}" stroke-width="3.5"/>
      <!-- 優しいシルバー/タンのマズル -->
      <ellipse cx="12" cy="4" rx="9.5" ry="6.5" fill="${muzzle}" stroke="${darkInk}" stroke-width="2.6"/>
      <!-- ふわふわ長い垂れ耳 -->
      <ellipse cx="-8" cy="7" rx="7.2" ry="14.5" transform="rotate(14 -8 7)" fill="${black}" stroke="${darkInk}" stroke-width="3.2"/>
      ${happy
        ? `<path d="M0 -2 Q4 -7 8 -2" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`
        : `<circle cx="4" cy="-2" r="3.8" fill="#0d0c10" stroke="#8b85a0" stroke-width="1"/><circle cx="2.7" cy="-3.4" r="1.3" fill="#fff"/>`
      }
      <ellipse cx="20" cy="2.5" rx="2.9" ry="2.1" fill="#0d0c10"/>
      <path d="M10 7 Q14 12 17 7 Z" fill="#ff758f"/>
      <ellipse cx="-1" cy="4" rx="3.5" ry="2" fill="${cheek}" opacity="0.45"/>
      ${hibiscus}
    </g>
    ${happy ? `<path d="M102 68 L110 64 M105 76 L112 76" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>` : ''}
  `;
}

// 3匹 × 5ポーズのSVGスプライトをプリロード（滑らか60fps描画）
const POSES = ['walk1', 'walk2', 'lie', 'sleep', 'belly', 'happy'];
const SPRITES = [
  Object.fromEntries(POSES.map((p) => [p, svgToImage(makeTetoraSVG(p))])),
  Object.fromEntries(POSES.map((p) => [p, svgToImage(makeRabiSVG(p))])),
  Object.fromEntries(POSES.map((p) => [p, svgToImage(makeFukaSVG(p))])),
];

// 犬種ごとのサイズ比（てとら小柄・らびぃ中・ふうか胴長）
const BREED_SCALE = [0.92, 1.0, 1.08];

// 成長段階（Lv.1-2: 赤ちゃん / Lv.3-5: こども / Lv.6+: 成犬）
export function getGrowthStage(lv) {
  if (lv <= 2) return { key: 'baby', label: '赤ちゃん', icon: '🍼', scale: 0.68, speedMult: 0.78 };
  if (lv <= 5) return { key: 'child', label: 'こども', icon: '🐾', scale: 0.85, speedMult: 0.95 };
  return { key: 'adult', label: '成犬', icon: '✨', scale: 1.04, speedMult: 1.05 };
}

export function drawFullBodyDog(ctx, pet, x, y, scale = 1, time = 0, isSelected = false) {
  const stage = getGrowthStage(pet.lv || 1);
  const s = scale * (BREED_SCALE[pet.id] || 1) * stage.scale;
  const dir = pet.facing < 0 ? -1 : 1;
  const pose = pet.pose || 'walk';

  // ポーズに応じたコマ選択（歩行は滑らかに2コマ＋上下ぷにぷに伸縮）
  let frameKey = 'walk1';
  let bounceY = 0;
  let squash = 0;

  if (pose === 'belly') {
    frameKey = 'belly';
    squash = Math.sin(time * 10) * 0.03;
  } else if (pose === 'sleep') {
    frameKey = 'sleep';
    squash = Math.sin(time * 2.2 + pet.id) * 0.025;
  } else if (pose === 'lie') {
    frameKey = 'lie';
    squash = Math.sin(time * 3 + pet.id) * 0.02;
  } else if (pose === 'happy' || pose === 'eat') {
    frameKey = 'happy';
    bounceY = Math.abs(Math.sin(time * 8 + pet.id)) * -7;
    squash = Math.sin(time * 8 + pet.id) * 0.04;
  } else if (pose === 'walk') {
    const stepCycle = Math.sin(pet.bob * 2.4);
    frameKey = stepCycle >= 0 ? 'walk1' : 'walk2';
    bounceY = Math.abs(stepCycle) * -4.5;
    squash = stepCycle * 0.03;
  } else {
    // sit
    frameKey = 'walk1';
    squash = Math.sin(time * 3.2 + pet.id) * 0.02;
  }

  ctx.save();
  ctx.translate(x, y);

  // 選択中のやわらかいリング
  if (isSelected) {
    ctx.fillStyle = 'rgba(255, 93, 143, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 18 * s, 28 * s, 8.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 93, 143, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // やわらかい接地影
  const sh = ctx.createRadialGradient(0, 17 * s, 2, 0, 17 * s, 28 * s);
  sh.addColorStop(0, 'rgba(90, 56, 34, 0.25)');
  sh.addColorStop(1, 'rgba(90, 56, 34, 0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 17 * s, 25 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // スプライト描画（ぷにぷに伸縮＋向き反転）
  const img = SPRITES[pet.id]?.[frameKey];
  const drawSize = 68 * s;
  ctx.save();
  ctx.translate(0, bounceY);
  ctx.scale(dir * (1 - squash), 1 + squash);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -drawSize / 2, -drawSize * 0.68, drawSize, drawSize);
  }

  // 成長段階ごとの可愛いワンポイント（赤ちゃん＝よだれかけ、こども＝バンダナ）
  if (stage.key === 'baby' && pose !== 'belly') {
    ctx.fillStyle = pet.id === 2 ? '#ffd6e0' : '#d8f3ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(drawSize * 0.12, -drawSize * 0.14, drawSize * 0.12, drawSize * 0.08, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (stage.key === 'child' && pose !== 'belly') {
    ctx.fillStyle = pet.id === 0 ? '#ffd166' : pet.id === 1 ? '#ff7597' : '#a78bfa';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(drawSize * 0.04, -drawSize * 0.18);
    ctx.lineTo(drawSize * 0.21, -drawSize * 0.14);
    ctx.lineTo(drawSize * 0.12, -drawSize * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 成犬（Lv.6以上）でミニ王冠＆キラキラ！
  if (stage.key === 'adult') {
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', dir * 10 * s, -drawSize * 0.56 + bounceY);
  }

  ctx.restore();
}
