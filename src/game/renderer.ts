import { GameData, PLANT_DEFS, LANE_COUNT, COLS, CELL_W, CELL_H, GRID_LEFT } from './types';
import { colToX, laneToY, GAME_WIDTH } from './engine';

export interface RenderOverlay {
  hoverCol: number;
  hoverLane: number;
  hoverVisible: boolean;
  selectedPlantType: string | null;
  shovelMode?: boolean;
}

// ---- drawing helpers ----

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number) {
  const grad = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius);
  grad.addColorStop(0, color.replace('1)', `${alpha})`).replace('rgb', 'rgba'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  circle(ctx, x, y, radius); ctx.fill();
}

let cloudOffsets: { x: number; y: number; w: number; s: number }[] | null = null;
function ensureClouds() {
  if (!cloudOffsets) {
    cloudOffsets = [];
    for (let i = 0; i < 6; i++) {
      cloudOffsets.push({
        x: Math.random() * GAME_WIDTH,
        y: 20 + Math.random() * 80,
        w: 60 + Math.random() * 90,
        s: 0.2 + Math.random() * 0.5,
      });
    }
  }
}

// ---- plant body drawing ----

function plantBody(ctx: CanvasRenderingContext2D, g: GameData, type: string, hpRatio: number) {
  switch (type) {
    case 'peashooter': {
      // shiny head
      const headGrad = ctx.createLinearGradient(-16, -20, 16, 20);
      headGrad.addColorStop(0, '#86efac'); headGrad.addColorStop(0.4, '#4ade80'); headGrad.addColorStop(1, '#22c55e');
      ctx.fillStyle = headGrad; rr(ctx, -16, -20, 32, 32, 15); ctx.fill();
      ctx.strokeStyle = '#166534'; ctx.lineWidth = 1.5;
      rr(ctx, -16, -20, 32, 32, 15); ctx.stroke();
      // stem
      const stemGrad = ctx.createLinearGradient(-4, 5, 4, 35);
      stemGrad.addColorStop(0, '#4ade80'); stemGrad.addColorStop(1, '#166534');
      ctx.fillStyle = stemGrad; ctx.fillRect(-4, 5, 8, 32);
      // barrel
      ctx.fillStyle = '#14532d'; ctx.fillRect(8, -8, 15, 9);
      ctx.fillStyle = '#1f2937'; circle(ctx, 8, -3, 5); ctx.fill();
      // eyes
      ctx.fillStyle = '#fff'; circle(ctx, -3, -9, 7); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, 0, -8, 3.5); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -1, -9, 1.2); ctx.fill();
      break;
    }
    case 'snowpea': {
      const hg = ctx.createLinearGradient(-16, -20, 16, 20);
      hg.addColorStop(0, '#bae6fd'); hg.addColorStop(0.4, '#67e8f9'); hg.addColorStop(1, '#06b6d4');
      ctx.fillStyle = hg; rr(ctx, -16, -20, 32, 32, 15); ctx.fill();
      ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1.5; rr(ctx, -16, -20, 32, 32, 15); ctx.stroke();
      const sg = ctx.createLinearGradient(-4, 5, 4, 35);
      sg.addColorStop(0, '#67e8f9'); sg.addColorStop(1, '#0891b2');
      ctx.fillStyle = sg; ctx.fillRect(-4, 5, 8, 32);
      ctx.fillStyle = '#0e7490'; ctx.fillRect(8, -8, 15, 9);
      ctx.fillStyle = '#1f2937'; circle(ctx, 8, -3, 5); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -3, -9, 7); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, 0, -8, 3.5); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -1, -9, 1.2); ctx.fill();
      // icicle sparkles
      ctx.fillStyle = '#ecfeff';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + g.gameTime * 2;
        circle(ctx, Math.cos(a) * 17, Math.sin(a) * 17 - 3, 2.5); ctx.fill();
      }
      break;
    }
    case 'sunflower': {
      const sg = ctx.createLinearGradient(-5, 5, 5, 33);
      sg.addColorStop(0, '#4ade80'); sg.addColorStop(1, '#166534');
      ctx.fillStyle = sg; ctx.fillRect(-5, 5, 10, 32);
      // leaves
      ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.ellipse(-13, 14, 10, 5, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(13, 14, 10, 5, 0.3, 0, Math.PI * 2); ctx.fill();
      // petals glowing
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + g.gameTime * 0.3;
        const px = Math.cos(a) * 16, py = Math.sin(a) * 16 - 6;
        const pg = ctx.createRadialGradient(px, py, 1, px, py, 8);
        pg.addColorStop(0, '#fef08a'); pg.addColorStop(1, '#eab308');
        ctx.fillStyle = pg; circle(ctx, px, py, 8); ctx.fill();
      }
      // center
      const cg = ctx.createRadialGradient(0, -8, 2, 0, -8, 10);
      cg.addColorStop(0, '#a16207'); cg.addColorStop(1, '#713f12');
      ctx.fillStyle = cg; circle(ctx, 0, -8, 9); ctx.fill();
      // cute eyes
      ctx.fillStyle = '#fff'; circle(ctx, -3, -10, 4); ctx.fill(); circle(ctx, 3, -10, 4); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, -2, -9, 2); ctx.fill(); circle(ctx, 4, -9, 2); ctx.fill();
      break;
    }
    case 'wallnut': {
      const ng = ctx.createLinearGradient(-18, -20, 18, 22);
      ng.addColorStop(0, '#f5d0a9'); ng.addColorStop(0.5, '#ca8a04'); ng.addColorStop(1, '#854d0e');
      ctx.fillStyle = ng; rr(ctx, -19, -19, 38, 42, 17); ctx.fill();
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 2; rr(ctx, -19, -19, 38, 42, 17); ctx.stroke();
      ctx.fillStyle = '#1f2937'; circle(ctx, -6, -3, 5); ctx.fill(); circle(ctx, 6, -3, 5); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 9, 6, 0, Math.PI); ctx.fill();
      if (hpRatio < 0.5) { ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-3, 5); ctx.lineTo(-7, 14); ctx.stroke(); }
      if (hpRatio < 0.25) { ctx.beginPath(); ctx.moveTo(7, -12); ctx.lineTo(2, 3); ctx.lineTo(9, 12); ctx.stroke(); }
      break;
    }
    case 'tallnut': {
      const ng = ctx.createLinearGradient(-18, -30, 18, 28);
      ng.addColorStop(0, '#f5d0a9'); ng.addColorStop(0.5, '#ca8a04'); ng.addColorStop(1, '#854d0e');
      ctx.fillStyle = ng; rr(ctx, -19, -30, 38, 56, 17); ctx.fill();
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 2; rr(ctx, -19, -30, 38, 56, 17); ctx.stroke();
      ctx.fillStyle = '#1f2937'; circle(ctx, -6, -10, 5); ctx.fill(); circle(ctx, 6, -10, 5); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 3, 6, 0, Math.PI); ctx.fill();
      if (hpRatio < 0.5) { ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(-3, -2); ctx.lineTo(-7, 10); ctx.stroke(); }
      if (hpRatio < 0.25) { ctx.beginPath(); ctx.moveTo(7, -20); ctx.lineTo(2, -4); ctx.lineTo(9, 10); ctx.stroke(); }
      break;
    }
    case 'repeater': {
      const hg = ctx.createLinearGradient(-16, -20, 16, 20);
      hg.addColorStop(0, '#34d399'); hg.addColorStop(0.4, '#059669'); hg.addColorStop(1, '#047857');
      ctx.fillStyle = hg; rr(ctx, -16, -20, 34, 34, 15); ctx.fill();
      ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 1.5; rr(ctx, -16, -20, 34, 34, 15); ctx.stroke();
      const sg = ctx.createLinearGradient(-4, 5, 4, 35);
      sg.addColorStop(0, '#059669'); sg.addColorStop(1, '#064e3b');
      ctx.fillStyle = sg; ctx.fillRect(-4, 5, 8, 32);
      ctx.fillStyle = '#022c22'; ctx.fillRect(8, -13, 16, 7); ctx.fillRect(8, 0, 16, 7);
      ctx.fillStyle = '#1f2937'; circle(ctx, 8, -9, 4); ctx.fill(); circle(ctx, 8, 4, 4); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -3, -9, 6); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, 0, -8, 3); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -1, -9, 1.2); ctx.fill();
      // angry brow
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -17); ctx.lineTo(-2, -14); ctx.stroke();
      break;
    }
    case 'potatomine': {
      ctx.fillStyle = '#d4a574'; ctx.beginPath(); ctx.ellipse(0, 2, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c4956a'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -6, -4, 5); ctx.fill(); circle(ctx, 6, -4, 5); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, -5, -5, 2.5); ctx.fill(); circle(ctx, 5, -5, 2.5); ctx.fill();
      ctx.fillStyle = '#78716c'; ctx.fillRect(-2, -16, 4, 7);
      const blink = Math.sin(g.gameTime * 6) > 0 ? '#ef4444' : '#fca5a5';
      ctx.fillStyle = blink; circle(ctx, 0, -17, 4); ctx.fill();
      ctx.fillStyle = '#fef08a'; circle(ctx, 0, -17, 2); ctx.fill();
      break;
    }
    case 'spikeweed': {
      for (let i = -4; i <= 4; i++) {
        const grad = ctx.createLinearGradient(i * 6, 16, i * 6, -12);
        grad.addColorStop(0, '#4d7c0f'); grad.addColorStop(1, '#84cc16');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(i * 7, 18);
        ctx.lineTo(i * 5.5 - 3, -10);
        ctx.lineTo(i * 5.5 + 3, -10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#365314'; ctx.fillRect(-24, 16, 48, 6);
      break;
    }
    case 'firepea': {
      const hg = ctx.createLinearGradient(-16, -20, 16, 20);
      hg.addColorStop(0, '#fdba74'); hg.addColorStop(0.4, '#f97316'); hg.addColorStop(1, '#c2410c');
      ctx.fillStyle = hg; rr(ctx, -16, -20, 32, 32, 15); ctx.fill();
      ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 1.5; rr(ctx, -16, -20, 32, 32, 15); ctx.stroke();
      const sg = ctx.createLinearGradient(-4, 5, 4, 35);
      sg.addColorStop(0, '#f97316'); sg.addColorStop(1, '#7c2d12');
      ctx.fillStyle = sg; ctx.fillRect(-4, 5, 8, 32);
      ctx.fillStyle = '#431407'; ctx.fillRect(8, -8, 15, 9);
      // animated flame on head
      for (let f = 0; f < 4; f++) {
        const fx = -8 + f * 8 + Math.sin(g.gameTime * 12 + f) * 3;
        const fy = -24 + Math.sin(g.gameTime * 10 + f) * 4;
        ctx.fillStyle = f % 2 === 0 ? '#fde68a' : '#fb923c';
        circle(ctx, fx, fy, 3 + f * 1.5); ctx.fill();
      }
      ctx.fillStyle = '#fff'; circle(ctx, -2, -8, 6); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, 1, -7, 3); ctx.fill();
      break;
    }
    case 'cabbage': {
      const sg = ctx.createLinearGradient(-4, 10, 4, 34);
      sg.addColorStop(0, '#84cc16'); sg.addColorStop(1, '#3f6212');
      ctx.fillStyle = sg; ctx.fillRect(-4, 12, 8, 26);
      const cg = ctx.createRadialGradient(0, -6, 3, 0, -4, 18);
      cg.addColorStop(0, '#bef264'); cg.addColorStop(0.6, '#84cc16'); cg.addColorStop(1, '#4d7c0f');
      ctx.fillStyle = cg; circle(ctx, 0, -4, 17); ctx.fill();
      ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 1.5; circle(ctx, 0, -4, 17); ctx.stroke();
      ctx.fillStyle = '#65a30d'; circle(ctx, -5, -10, 9); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -3, -8, 3.5); ctx.fill(); circle(ctx, 3, -8, 3.5); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, -2, -7, 2); ctx.fill(); circle(ctx, 4, -7, 2); ctx.fill();
      break;
    }
    case 'magnetshroom': {
      const capGrad = ctx.createRadialGradient(0, -8, 4, 0, -6, 18);
      capGrad.addColorStop(0, '#c084fc'); capGrad.addColorStop(0.7, '#7e22ce'); capGrad.addColorStop(1, '#4c1d95');
      ctx.fillStyle = capGrad;
      ctx.beginPath(); ctx.arc(0, -4, 17, Math.PI, Math.PI * 2); ctx.fill();
      const stemGrad = ctx.createLinearGradient(-6, -2, 6, 24);
      stemGrad.addColorStop(0, '#a855f7'); stemGrad.addColorStop(1, '#4c1d95');
      ctx.fillStyle = stemGrad; ctx.fillRect(-7, -2, 14, 26);
      // magnetic waves
      const waveAlpha = 0.3 + Math.sin(g.gameTime * 4) * 0.15;
      ctx.strokeStyle = `rgba(192,132,252,${waveAlpha})`; ctx.lineWidth = 2;
      for (let w = 0; w < 3; w++) {
        const r = 20 + w * 8 + Math.sin(g.gameTime * 5 + w) * 4;
        ctx.beginPath(); ctx.arc(0, -4, r, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; circle(ctx, -4, -10, 3.5); ctx.fill(); circle(ctx, 4, -10, 3.5); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, -3, -9, 1.8); ctx.fill(); circle(ctx, 5, -9, 1.8); ctx.fill();
      break;
    }
    case 'cherrybomb': {
      const bob = Math.sin(g.gameTime * 7) * 2;
      // left cherry
      const lg = ctx.createRadialGradient(-11, bob - 10, 3, -10, bob - 8, 15);
      lg.addColorStop(0, '#fca5a5'); lg.addColorStop(0.6, '#dc2626'); lg.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = lg; circle(ctx, -11, bob - 8, 15); ctx.fill();
      ctx.fillStyle = '#fecaca'; circle(ctx, -14, bob - 14, 5); ctx.fill();
      // right cherry
      const rg = ctx.createRadialGradient(11, bob - 10, 3, 10, bob - 8, 15);
      rg.addColorStop(0, '#fca5a5'); rg.addColorStop(0.6, '#dc2626'); rg.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = rg; circle(ctx, 11, bob - 8, 15); ctx.fill();
      ctx.fillStyle = '#fecaca'; circle(ctx, 8, bob - 14, 5); ctx.fill();
      // stem
      ctx.strokeStyle = '#166534'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(-11, bob - 22); ctx.quadraticCurveTo(0, bob - 32, 11, bob - 22); ctx.stroke();
      // angry eyes
      ctx.fillStyle = '#fff'; circle(ctx, -6, bob - 10, 4.5); ctx.fill(); circle(ctx, 6, bob - 10, 4.5); ctx.fill();
      ctx.fillStyle = '#1f2937'; circle(ctx, -5, bob - 9, 2.2); ctx.fill(); circle(ctx, 7, bob - 9, 2.2); ctx.fill();
      // angry brows
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, bob - 16); ctx.lineTo(-3, bob - 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, bob - 16); ctx.lineTo(3, bob - 13); ctx.stroke();
      break;
    }
  }
}

// ---- main render ----

export function renderGame(ctx: CanvasRenderingContext2D, g: GameData, overlay?: RenderOverlay): void {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);

  // screen shake
  let sx = 0, sy = 0;
  if (g.shake.elapsed < g.shake.duration && g.shake.intensity > 0) {
    const d = 1 - g.shake.elapsed / g.shake.duration;
    sx = (Math.random() - 0.5) * g.shake.intensity * d * 2;
    sy = (Math.random() - 0.5) * g.shake.intensity * d * 2;
  }

  ctx.save();
  ctx.translate(sx, sy);

  // ---- sky ----
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1e3a5f');
  sky.addColorStop(0.25, '#3b82f6');
  sky.addColorStop(0.5, '#60a5fa');
  sky.addColorStop(0.85, '#93c5fd');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // ---- sun in corner ----
  const sunX = W - 80, sunY = 60;
  ctx.fillStyle = 'rgba(253,224,71,0.25)';
  circle(ctx, sunX, sunY, 55); ctx.fill();
  ctx.fillStyle = 'rgba(253,224,71,0.4)';
  circle(ctx, sunX, sunY, 38); ctx.fill();
  ctx.fillStyle = '#fde047';
  circle(ctx, sunX, sunY, 26); ctx.fill();

  // ---- clouds ----
  ensureClouds();
  for (const c of cloudOffsets!) {
    const cx = (c.x + g.gameTime * c.s * 8) % (W + 200) - 100;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    circle(ctx, cx, c.y, c.w * 0.5); ctx.fill();
    circle(ctx, cx - c.w * 0.35, c.y + 8, c.w * 0.35); ctx.fill();
    circle(ctx, cx + c.w * 0.35, c.y + 6, c.w * 0.4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    circle(ctx, cx - c.w * 0.15, c.y - 10, c.w * 0.3); ctx.fill();
  }

  // ---- distant hills ----
  ctx.fillStyle = '#22c55e';
  ctx.beginPath(); ctx.moveTo(0, H - 20);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H - 50 + Math.sin(x * 0.008) * 20);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath(); ctx.moveTo(0, H - 10);
  for (let x = 0; x <= W; x += 50) ctx.lineTo(x, H - 35 + Math.sin(x * 0.012 + 2) * 15);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();

  // ---- lawn lanes ----
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const y = lane * CELL_H;
    const grass = ctx.createLinearGradient(0, y, 0, y + CELL_H);
    if (lane % 2 === 0) {
      grass.addColorStop(0, '#4ade80'); grass.addColorStop(0.5, '#22c55e'); grass.addColorStop(1, '#16a34a');
    } else {
      grass.addColorStop(0, '#86efac'); grass.addColorStop(0.5, '#4ade80'); grass.addColorStop(1, '#22c55e');
    }
    ctx.fillStyle = grass;
    ctx.fillRect(0, y, W, CELL_H);

    // grass texture dots
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let dot = 0; dot < 25; dot++) {
      const dx = (dot * 137 + lane * 83) % W;
      const dy = y + (dot * 61 + lane * 43) % CELL_H;
      circle(ctx, dx, dy, 1.5); ctx.fill();
    }
  }

  // lane separators
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
  for (let lane = 0; lane <= LANE_COUNT; lane++) {
    ctx.beginPath(); ctx.moveTo(0, lane * CELL_H); ctx.lineTo(W, lane * CELL_H); ctx.stroke();
  }

  // column hints
  ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
  for (let col = 0; col <= COLS; col++) {
    const x = GRID_LEFT + col * CELL_W;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, LANE_COUNT * CELL_H); ctx.stroke();
  }

  // ---- house (left edge) ----
  const hw = GRID_LEFT;
  const hh = LANE_COUNT * CELL_H;

  // house body
  const houseBody = ctx.createLinearGradient(0, 0, hw, 0);
  houseBody.addColorStop(0, '#78350f'); houseBody.addColorStop(0.4, '#b45309'); houseBody.addColorStop(1, '#92400e');
  ctx.fillStyle = houseBody; ctx.fillRect(0, 0, hw, hh);

  // brick pattern
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
  for (let row = 0; row < 8; row++) {
    const by = row * (hh / 8);
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(hw, by); ctx.stroke();
    for (let brick = 0; brick < 5; brick++) {
      const bx = (brick * (hw / 5)) + (row % 2) * (hw / 10);
      if (bx < hw) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + hh / 8); ctx.stroke(); }
    }
  }

  // roof
  const roof = ctx.createLinearGradient(0, -30, 0, 0);
  roof.addColorStop(0, '#991b1b'); roof.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(hw + 5, 0); ctx.lineTo(hw / 2, -35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2; ctx.stroke();

  // windows
  for (let w = 0; w < 5; w++) {
    const wy = w * CELL_H + CELL_H / 2 - 16;
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(10, wy, hw - 24, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(10, wy, hw - 24, 1);
    // window glow
    ctx.fillStyle = 'rgba(254,240,138,0.3)';
    circle(ctx, hw - 16, wy + 6, 3); ctx.fill();
  }

  // ---- lawnmowers ----
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (!g.lawnMowers[lane]) continue;
    const ly = lane * CELL_H + 4;
    const mowerGrad = ctx.createLinearGradient(0, ly, 0, ly + CELL_H - 8);
    mowerGrad.addColorStop(0, '#ef4444'); mowerGrad.addColorStop(0.5, '#dc2626'); mowerGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = mowerGrad; ctx.fillRect(GRID_LEFT - 6, ly, 6, CELL_H - 8);
    ctx.fillStyle = '#b91c1c'; ctx.fillRect(GRID_LEFT - 12, ly + 6, 18, CELL_H - 20);
    // chrome handle
    ctx.fillStyle = '#d4d4d8'; ctx.fillRect(GRID_LEFT - 3, ly - 2, 2, 8);
    // wheels
    ctx.fillStyle = '#1f2937'; circle(ctx, GRID_LEFT + 3, ly + 7, 5); ctx.fill();
    ctx.fillStyle = '#374151'; circle(ctx, GRID_LEFT + 3, ly + 7, 3); ctx.fill();
    ctx.fillStyle = '#1f2937'; circle(ctx, GRID_LEFT + 3, ly + CELL_H - 18, 5); ctx.fill();
    ctx.fillStyle = '#374151'; circle(ctx, GRID_LEFT + 3, ly + CELL_H - 18, 3); ctx.fill();
  }

  // ---- PLANTS ----
  for (const plant of g.plants) {
    if (plant.hp <= 0) continue;
    const px = colToX(plant.col);
    const py = laneToY(plant.lane);

    // explosion rendering
    if ((plant.type === 'cherrybomb' || plant.type === 'potatomine') && plant.isExploding) {
      const t = 1 - plant.explodeTimer / (plant.type === 'cherrybomb' ? 0.6 : 0.4);
      const maxR = plant.type === 'cherrybomb' ? CELL_W * 2.4 : CELL_W * 1.0;
      const r = t * maxR;
      const alpha = 1 - t;
      ctx.fillStyle = `rgba(255,80,20,${alpha * 0.55})`;
      circle(ctx, px, py, r); ctx.fill();
      ctx.fillStyle = `rgba(255,180,40,${alpha * 0.4})`;
      circle(ctx, px, py, r * 0.65); ctx.fill();
      ctx.fillStyle = `rgba(255,255,200,${alpha * 0.3})`;
      circle(ctx, px, py, r * 0.3); ctx.fill();
      continue;
    }

    ctx.save();
    ctx.translate(px, py);

    // soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(0, 28, 22, 7, 0, 0, Math.PI * 2); ctx.fill();

    // green glow underneath
    glow(ctx, 0, 8, 30, 'rgb(74,222,128,1)', 0.12);

    const hpRatio = plant.hp / plant.maxHp;
    plantBody(ctx, g, plant.type, hpRatio);

    // HP bar
    if (hpRatio < 1 && hpRatio > 0) {
      const bw = 34, bh = 5, by = -36;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-bw / 2, by, bw, bh);
      const col = hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
      ctx.fillStyle = col; ctx.fillRect(-bw / 2, by, bw * hpRatio, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(-bw / 2, by, bw, bh);
    }

    ctx.restore();
  }

  // ---- ZOMBIES ----
  for (const z of g.zombies) {
    if (z.dying) continue;
    const zy = laneToY(z.lane);
    const bob = Math.sin(g.gameTime * 3.5 + z.id.charCodeAt(0)) * 2.5;
    ctx.save();
    ctx.translate(z.x, zy + bob);

    const scale = z.type === 'tiny' ? 0.7 : z.type === 'brute' ? 1.25 : 1;
    ctx.scale(scale, scale);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, 28, 17, 6, 0, 0, Math.PI * 2); ctx.fill();

    const slowed = z.slowed;
    const bodyCol = slowed ? '#93c5fd' : '#9ca3af';
    const skinCol = slowed ? '#bfdbfe' : '#d1d5db';

    // legs
    ctx.fillStyle = '#374151';
    ctx.fillRect(-9, 12, 7, 20); ctx.fillRect(2, 12, 7, 20);
    // boots
    ctx.fillStyle = '#1f2937'; ctx.fillRect(-10, 28, 9, 6); ctx.fillRect(1, 28, 9, 6);

    // arms
    const armSwing = Math.sin(g.gameTime * 5 + z.id.charCodeAt(1)) * 10;
    ctx.fillStyle = skinCol;
    ctx.fillRect(-20, -2, 7, 16); ctx.fillRect(13, armSwing, 7, 16);
    // hands
    ctx.fillStyle = skinCol; circle(ctx, -16, 16, 4); ctx.fill(); circle(ctx, 16, armSwing + 16, 4); ctx.fill();

    // body
    const bodyGrad = ctx.createLinearGradient(-10, -12, 10, 16);
    bodyGrad.addColorStop(0, '#d1d5db'); bodyGrad.addColorStop(1, bodyCol);
    ctx.fillStyle = bodyGrad; rr(ctx, -11, -11, 22, 28, 6); ctx.fill();
    ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 1.2; rr(ctx, -11, -11, 22, 28, 6); ctx.stroke();

    // torn shirt / tie
    if (['bucket', 'flag', 'shield'].includes(z.type)) {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-5, 13); ctx.lineTo(0, 15); ctx.lineTo(5, 13); ctx.closePath(); ctx.fill();
    }

    // head
    const headGrad = ctx.createRadialGradient(-2, -18, 3, 0, -14, 13);
    headGrad.addColorStop(0, '#e5e7eb'); headGrad.addColorStop(1, skinCol);
    ctx.fillStyle = headGrad; circle(ctx, 0, -14, 13); ctx.fill();
    ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 1; circle(ctx, 0, -14, 13); ctx.stroke();

    // eyes
    ctx.fillStyle = '#fff'; circle(ctx, -5, -17, 5); ctx.fill(); circle(ctx, 5, -17, 5); ctx.fill();
    ctx.fillStyle = slowed ? '#3b82f6' : '#dc2626'; circle(ctx, -4, -16, 2.5); ctx.fill(); circle(ctx, 6, -16, 2.5); ctx.fill();
    // eye glow
    ctx.fillStyle = slowed ? 'rgba(59,130,246,0.3)' : 'rgba(220,38,38,0.25)';
    circle(ctx, -4, -16, 5); ctx.fill(); circle(ctx, 6, -16, 5); ctx.fill();

    // mouth
    ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(0, -7, 6, 0, Math.PI); ctx.fill();
    // teeth
    ctx.fillStyle = '#fff';
    ctx.fillRect(-3, -9, 2, 3); ctx.fillRect(1, -9, 2, 3);

    // headgear
    if (z.type === 'cone') {
      const coneGrad = ctx.createLinearGradient(-14, -14, 14, -30);
      coneGrad.addColorStop(0, '#fb923c'); coneGrad.addColorStop(1, '#c2410c');
      ctx.fillStyle = coneGrad;
      ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(-15, -14); ctx.lineTo(15, -14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 2; ctx.stroke();
      // stripes
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(10, -22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(6, -18); ctx.stroke();
    } else if (z.type === 'bucket') {
      const bucketGrad = ctx.createLinearGradient(-13, -31, 13, -14);
      bucketGrad.addColorStop(0, '#a8a29e'); bucketGrad.addColorStop(1, '#78716c');
      ctx.fillStyle = bucketGrad; ctx.fillRect(-13, -32, 26, 20);
      ctx.strokeStyle = '#44403c'; ctx.lineWidth = 2; ctx.strokeRect(-13, -32, 26, 20);
      // rim
      ctx.fillStyle = '#d6d3d1'; ctx.fillRect(-15, -14, 30, 3);
      // handle
      ctx.strokeStyle = '#78716c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -24, 10, -0.6, Math.PI + 0.6); ctx.stroke();
    } else if (z.type === 'flag') {
      ctx.fillStyle = '#78716c'; ctx.fillRect(9, -34, 3, 24);
      const flagWave = Math.sin(g.gameTime * 8 + z.id.charCodeAt(2)) * 2;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(12, -34 + flagWave); ctx.lineTo(30, -30 + flagWave); ctx.lineTo(12, -22 + flagWave); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 1; ctx.stroke();
    } else if (z.type === 'runner') {
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -26, 11, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -26, 11, Math.PI * 0.6, Math.PI * 0.9); ctx.stroke();
    } else if (z.type === 'shield') {
      const shieldGrad = ctx.createLinearGradient(-20, -4, -10, 4);
      shieldGrad.addColorStop(0, '#cbd5e1'); shieldGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = shieldGrad;
      ctx.beginPath(); ctx.arc(-18, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fbbf24'; circle(ctx, -18, 0, 5); ctx.fill();
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.5; circle(ctx, -18, 0, 5); ctx.stroke();
    } else if (z.type === 'brute') {
      ctx.fillStyle = '#7c2d12'; ctx.fillRect(-20, -32, 40, 10);
      ctx.fillStyle = '#f97316'; ctx.fillRect(-18, -32, 6, 10); ctx.fillRect(12, -32, 6, 10);
    }

    // HP bar
    const hpR = z.hp / z.maxHp;
    if (hpR < 1) {
      const bw = 28, bh = 4, byY = -40;
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-bw / 2, byY, bw, bh);
      ctx.fillStyle = hpR > 0.5 ? '#4ade80' : hpR > 0.25 ? '#facc15' : '#ef4444';
      ctx.fillRect(-bw / 2, byY, bw * hpR, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.strokeRect(-bw / 2, byY, bw, bh);
    }

    ctx.restore();
  }

  // ---- PROJECTILES ----
  for (const p of g.projectiles) {
    const py = laneToY(p.lane);
    if (p.kind === 'fire') {
      const fg = ctx.createRadialGradient(p.x, py, 2, p.x, py, 9);
      fg.addColorStop(0, '#fef08a'); fg.addColorStop(0.5, '#fb923c'); fg.addColorStop(1, '#c2410c');
      ctx.fillStyle = fg; circle(ctx, p.x, py, 9); ctx.fill();
      // trailing sparks
      ctx.fillStyle = '#fde68a'; circle(ctx, p.x - 6, py - 3, 2.5); ctx.fill();
      circle(ctx, p.x - 9, py + 1, 2); ctx.fill();
    } else if (p.kind === 'cabbage') {
      const cg = ctx.createRadialGradient(p.x - 1, py - 9, 2, p.x, py - 7, 10);
      cg.addColorStop(0, '#bef264'); cg.addColorStop(1, '#4d7c0f');
      ctx.fillStyle = cg; circle(ctx, p.x, py - 7, 10); ctx.fill();
      ctx.fillStyle = '#65a30d'; circle(ctx, p.x - 2, py - 10, 6); ctx.fill();
    } else if (p.slow) {
      const ig = ctx.createRadialGradient(p.x, py, 1, p.x, py, 8);
      ig.addColorStop(0, '#ecfeff'); ig.addColorStop(0.5, '#67e8f9'); ig.addColorStop(1, '#06b6d4');
      ctx.fillStyle = ig; circle(ctx, p.x, py, 8); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, p.x - 2, py - 2, 3); ctx.fill();
    } else {
      const pg = ctx.createRadialGradient(p.x, py, 1, p.x, py, 8);
      pg.addColorStop(0, '#bbf7d0'); pg.addColorStop(0.5, '#4ade80'); pg.addColorStop(1, '#15803d');
      ctx.fillStyle = pg; circle(ctx, p.x, py, 8); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, p.x - 2, py - 2, 3); ctx.fill();
    }
  }

  // ---- SUNS ----
  for (const s of g.suns) {
    if (s.collected) continue;
    ctx.save();
    ctx.globalAlpha = s.opacity;
    const pulse = 1 + Math.sin(g.gameTime * 4 + s.id.charCodeAt(0)) * 0.08;
    // outer glow
    ctx.fillStyle = 'rgba(253,224,71,0.18)';
    circle(ctx, s.x, s.y, 26 * pulse); ctx.fill();
    // rays
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + g.gameTime * 1.5;
      circle(ctx, s.x + Math.cos(a) * 18, s.y + Math.sin(a) * 18, 5.5); ctx.fill();
    }
    // body
    const sg = ctx.createRadialGradient(s.x, s.y, 3, s.x, s.y, 14);
    sg.addColorStop(0, '#fef08a'); sg.addColorStop(0.6, '#fde047'); sg.addColorStop(1, '#eab308');
    ctx.fillStyle = sg; circle(ctx, s.x, s.y, 14 * pulse); ctx.fill();
    // face
    ctx.fillStyle = '#a16207'; circle(ctx, s.x - 3, s.y - 3, 2); ctx.fill();
    circle(ctx, s.x + 3, s.y - 3, 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x, s.y + 2, 3, 0, Math.PI); ctx.strokeStyle = '#a16207'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }

  // ---- PARTICLES ----
  for (const p of g.particles) {
    const alpha = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size * alpha); ctx.fill();
    ctx.restore();
  }

  // ---- HOVER OVERLAY ----
  if (overlay && overlay.hoverVisible && g.state === 'playing') {
    const hx = GRID_LEFT + overlay.hoverCol * CELL_W;
    const hy = overlay.hoverLane * CELL_H;

    if (overlay.shovelMode) {
      ctx.fillStyle = 'rgba(239,68,68,0.2)';
      ctx.fillRect(hx + 2, hy + 2, CELL_W - 4, CELL_H - 4);
      ctx.strokeStyle = 'rgba(239,68,68,0.7)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]); ctx.strokeRect(hx + 2, hy + 2, CELL_W - 4, CELL_H - 4); ctx.setLineDash([]);
      ctx.save(); ctx.globalAlpha = 0.75; ctx.font = '38px serif';
      ctx.fillText('🪓', hx + CELL_W / 2 - 12, hy + CELL_H / 2 + 12); ctx.restore();
    } else if (overlay.selectedPlantType) {
      const def = PLANT_DEFS[overlay.selectedPlantType as keyof typeof PLANT_DEFS];
      if (def) {
        const ok = !g.plants.some(p => p.lane === overlay.hoverLane && p.col === overlay.hoverCol) && g.sunCount >= def.cost;
        ctx.fillStyle = ok ? 'rgba(74,222,128,0.22)' : 'rgba(239,68,68,0.22)';
        ctx.fillRect(hx + 2, hy + 2, CELL_W - 4, CELL_H - 4);
        ctx.strokeStyle = ok ? 'rgba(74,222,128,0.65)' : 'rgba(239,68,68,0.65)'; ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]); ctx.strokeRect(hx + 2, hy + 2, CELL_W - 4, CELL_H - 4); ctx.setLineDash([]);
        ctx.save(); ctx.globalAlpha = 0.55; ctx.font = '36px serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(def.emoji, hx + CELL_W / 2, hy + CELL_H / 2); ctx.restore();
      }
    }
  }

  ctx.restore();
}
