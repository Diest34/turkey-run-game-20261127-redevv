// Canvas drawing for Gobble Dash: everything is drawn in code — the turkey, the farmer, the
// oven, the knives, the farm and the forest — no image files. The playfield is a fixed
// 1280x720 logical area scaled to the window.

import { FARMER, FIELD, PALETTE, PLAYER } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.clearRect(-ox / scale, -oy / scale, canvas.width / scale, canvas.height / scale);
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  function heart(x, y, size, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(8, 14);
    ctx.bezierCurveTo(0, 8, 0, 2, 4, 2);
    ctx.bezierCurveTo(6.5, 2, 8, 4.5, 8, 6);
    ctx.bezierCurveTo(8, 4.5, 9.5, 2, 12, 2);
    ctx.bezierCurveTo(16, 2, 16, 8, 8, 14);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  // ---- scenery ----

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(1050, 130, 54, 54);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
    ellipse(1050, 130, 78, 78);
    ctx.fill();
    // Clouds drift slowly with the world.
    ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = (((i * 331 + 120 - state.distancePx * 0.06) % (FIELD.width + 320)) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      const cy = 70 + i * 46;
      ellipse(cx, cy, 70, 20);
      ctx.fill();
      ellipse(cx + 34, cy + 8, 46, 15);
      ctx.fill();
    }
    // Distant hills and the farmhouse, slower than the ground.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((x + state.distancePx * 0.15) * 0.004) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    drawFarmhouse(state);
    // Near hill line.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 34 - Math.sin((x + state.distancePx * 0.3) * 0.006) * 18);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawFarmhouse(state) {
    const bx = 900 - ((state.distancePx * 0.15) % (FIELD.width + 500));
    const by = FIELD.groundY - 118;
    ctx.fillStyle = '#a83232';
    ctx.fillRect(bx, by, 120, 78);
    ctx.fillStyle = '#7a2424';
    ctx.beginPath();
    ctx.moveTo(bx - 10, by);
    ctx.lineTo(bx + 60, by - 42);
    ctx.lineTo(bx + 130, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(bx + 18, by + 22, 22, 22);
    ctx.fillRect(bx + 80, by + 22, 22, 22);
    ctx.fillStyle = '#5a2a1a';
    ctx.fillRect(bx + 50, by + 44, 20, 34);
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    ctx.fillStyle = PALETTE.grassDark;
    // Grass tufts and dirt patches scroll with the world.
    for (let i = 0; i < 40; i += 1) {
      const gx = (((i * 173 - state.distancePx) % (FIELD.width + 80)) + FIELD.width + 80) % (FIELD.width + 80) - 40;
      ctx.fillRect(gx, FIELD.groundY + 2, 3, 9);
      ctx.fillRect(gx + 5, FIELD.groundY + 4, 3, 7);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let i = 0; i < 12; i += 1) {
      const px = (((i * 311 - state.distancePx * 0.9) % (FIELD.width + 120)) + FIELD.width + 120) % (FIELD.width + 120) - 60;
      ellipse(px, FIELD.groundY + 52, 34, 7);
      ctx.fill();
    }
    // Fence posts whipping past at the back of the field.
    ctx.fillStyle = PALETTE.fence;
    for (let i = 0; i < 9; i += 1) {
      const fx = (((i * 160 - state.distancePx) % (FIELD.width + 160)) + FIELD.width + 160) % (FIELD.width + 160) - 80;
      ctx.fillRect(fx, FIELD.groundY - 46, 8, 46);
    }
    ctx.fillRect(0, FIELD.groundY - 38, FIELD.width, 5);
  }

  // ---- characters ----

  function drawTurkey(state, x, feetY, scale, sliding, jumping, phase, blink) {
    if (blink && Math.floor(state.time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(scale, scale);
    const run = Math.sin(phase);
    const run2 = Math.sin(phase + Math.PI);
    if (sliding) {
      // Low and long: body flattened, tail up, legs tucked.
      ctx.fillStyle = PALETTE.tail[0];
      ctx.save();
      ctx.translate(-26, -26);
      ctx.rotate(-0.7);
      ellipse(0, 0, 16, 7);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(4, -17, 34, 15);
      ctx.fill();
      ctx.fillStyle = PALETTE.head;
      ctx.beginPath();
      ctx.arc(34, -26, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(43, -28);
      ctx.lineTo(56, -24);
      ctx.lineTo(43, -21);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.wattle;
      ellipse(40, -17, 3, 6);
      ctx.fill();
      ctx.restore();
      return;
    }
    // Tail fan.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-24, -34);
      ctx.rotate(i * 0.42 + (jumping ? -0.3 : 0));
      ctx.fillStyle = PALETTE.tail[i + 2];
      ellipse(-16, 0, 20, 8);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legSwing = jumping ? 0 : run * 10;
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(8, -12);
    ctx.lineTo(8 + legSwing * -1 + (jumping ? 8 : 0), jumping ? -4 : 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(0, -32, 30, 24);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(4, -28, 20, 14);
    ctx.fill();
    // Wing, flapping harder in the air.
    const flap = jumping ? -0.9 + Math.sin(state.time * 22) * 0.35 : run2 * 0.12;
    ctx.save();
    ctx.translate(-2, -34);
    ctx.rotate(flap);
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(-6, 0, 18, 10);
    ctx.fill();
    ctx.restore();
    // Neck and head.
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(24, -56, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(16, -48, 12, 16);
    // Beak, wattle, eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(34, -60);
    ctx.lineTo(50, -55);
    ctx.lineTo(34, -50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ellipse(38, -44, 4, 8);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(28, -59, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Farmer's hat? No — the turkey wears a tiny red bandana, its escape disguise.
    ctx.fillStyle = '#c1440e';
    ctx.fillRect(12, -66, 26, 6);
    ctx.restore();
  }

  function drawFarmer(state, x, feetY, phase) {
    ctx.save();
    ctx.translate(x, feetY);
    const run = Math.sin(phase);
    const run2 = Math.sin(phase + Math.PI);
    // Legs in blue overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.lineTo(-4 + run * 12, 0);
    ctx.moveTo(8, -44);
    ctx.lineTo(8 + run2 * 12, 0);
    ctx.stroke();
    // Body: green shirt, overalls bib.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(-16, -78, 36, 38, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-12, -62, 28, 22);
    // Pitchfork arm, pumping as he runs.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -70);
    ctx.lineTo(30, -58 + run * 5);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -58 + run * 5);
    ctx.lineTo(44, -108);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (const dx of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(44 + dx, -108);
      ctx.lineTo(44 + dx, -120);
      ctx.stroke();
    }
    // Head with straw hat and angry moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(4, -88, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(4, -96, 20, 6);
    ctx.fill();
    ctx.fillRect(-6, -110, 20, 10);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-4, -86, 16, 4);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(9, -90, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- obstacles and pickups ----

  function drawOven(state, ent) {
    const x = ent.x;
    const top = FIELD.groundY - ent.h;
    ctx.fillStyle = PALETTE.oven;
    rr(x, top, ent.w, ent.h, 8);
    ctx.fill();
    // Door with a fire glow.
    ctx.fillStyle = PALETTE.ovenDoor;
    rr(x + 14, top + 34, ent.w - 28, 52, 6);
    ctx.fill();
    const flicker = 0.7 + Math.sin(state.time * 9 + ent.bobPhase) * 0.3;
    ctx.fillStyle = `rgba(255, 123, 36, ${flicker})`;
    rr(x + 22, top + 44, ent.w - 44, 32, 4);
    ctx.fill();
    // Knobs, chimney and smoke.
    ctx.fillStyle = '#c9ced6';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 24 + i * 24, top + 16, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(x + ent.w - 26, top - 26, 16, 26);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const sy = top - 34 - i * 16 - ((state.time * 22 + i * 30) % 48);
      ellipse(x + ent.w - 18, sy, 7 - i, 6 - i);
      ctx.fill();
    }
    // Little wheels: this oven rolls after the turkey.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x + 18, FIELD.groundY - 4, 8, 0, Math.PI * 2);
    ctx.arc(x + ent.w - 18, FIELD.groundY - 4, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawKnife(state, ent) {
    const x = ent.x;
    const top = FIELD.groundY - ent.y - ent.h;
    ctx.save();
    ctx.translate(x + ent.w / 2, top + ent.h / 2);
    ctx.rotate(Math.sin(state.time * 5 + ent.bobPhase) * 0.22);
    // Motion streaks.
    ctx.strokeStyle = 'rgba(223, 230, 238, 0.4)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-ent.w / 2 - i * 14, -6 + i * 5);
      ctx.lineTo(-ent.w / 2 - i * 4, -6 + i * 5);
      ctx.stroke();
    }
    // Blade, point first.
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-ent.w / 2 + 18, -14);
    ctx.lineTo(ent.w / 2 - 8, -14);
    ctx.lineTo(ent.w / 2 + 10, 0);
    ctx.lineTo(ent.w / 2 - 8, 14);
    ctx.lineTo(-ent.w / 2 + 18, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(-ent.w / 2 + 24, -10, 26, 4);
    // Handle.
    ctx.fillStyle = PALETTE.knifeHandle;
    rr(-ent.w / 2 - 2, -11, 22, 22, 6);
    ctx.fill();
    ctx.restore();
  }

  function drawFence(ent) {
    const top = FIELD.groundY - ent.h;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(ent.x, top, 7, ent.h);
    ctx.fillRect(ent.x + ent.w - 7, top, 7, ent.h);
    ctx.fillRect(ent.x, top + 8, ent.w, 7);
    ctx.fillRect(ent.x, top + 26, ent.w, 7);
  }

  function drawHay(ent) {
    const top = FIELD.groundY - ent.h;
    ctx.fillStyle = PALETTE.hay;
    rr(ent.x, top, ent.w, ent.h, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(ent.x + ent.w / 2, top + ent.h / 2, 10 + i * 9, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }

  function drawCorn(state, ent) {
    const cx = ent.x + ent.w / 2;
    const cy = FIELD.groundY - ent.y - ent.h / 2;
    const bob = Math.sin(state.time * 4 + ent.bobPhase) * 3;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(Math.sin(state.time * 2 + ent.bobPhase) * 0.15);
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(-16, -8);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(16, -8);
    ctx.lineTo(8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ellipse(0, 0, 9, 13);
    ctx.fill();
    ctx.fillStyle = '#d9a92e';
    for (let r = -1; r <= 1; r += 1) {
      for (let c = -1; c <= 1; c += 1) {
        ctx.beginPath();
        ctx.arc(c * 4, r * 6, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFeather(state, ent) {
    const cx = ent.x + ent.w / 2;
    const cy = FIELD.groundY - ent.y - ent.h / 2;
    const bob = Math.sin(state.time * 3 + ent.bobPhase) * 12;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ellipse(0, 0, 30, 30);
    ctx.fill();
    ctx.rotate(-0.5);
    ctx.fillStyle = PALETTE.feather;
    ellipse(0, 0, 7, 16);
    ctx.fill();
    ctx.strokeStyle = '#b98a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.restore();
  }

  // ---- HUD and screens ----

  function text(str, x, y, size, color, align = 'left', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    rr(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawHud(state, best) {
    // Score and distance, top left.
    text(`SCORE ${state.score}`, 28, 52, 30, PALETTE.text);
    text(`${Math.floor(state.distanceM)} m  ·  LEVEL ${state.level}`, 28, 84, 20, PALETTE.muted);
    // Lives, top right.
    for (let i = 0; i < 3; i += 1) {
      heart(FIELD.width - 40 - i * 40, 44, 30, i < state.lives ? '#ff5a4b' : 'rgba(255, 246, 232, 0.25)');
    }
    text(`BEST ${Math.max(best, state.score)}`, FIELD.width - 28, 84, 20, PALETTE.muted, 'right');
    // Farmer meter, top centre: how close the farmer is behind the turkey.
    const closeness = 1 - state.farmerGap / FARMER.startGap;
    const barW = 260;
    const barX = FIELD.width / 2 - barW / 2;
    text('FARMER', barX - 8, 46, 16, PALETTE.muted, 'right');
    ctx.fillStyle = 'rgba(43, 26, 18, 0.6)';
    rr(barX, 30, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = closeness > 0.66 ? PALETTE.danger : closeness > 0.33 ? '#f2a33c' : PALETTE.good;
    rr(barX, 30, Math.max(8, barW * closeness), 16, 8);
    ctx.fill();
    text('TURKEY', barX + barW + 8, 46, 16, PALETTE.muted);
    if (state.shieldTimer > 0) {
      text(`FEATHER SHIELD ${state.shieldTimer.toFixed(1)}s`, FIELD.width / 2, 84, 18, PALETTE.feather, 'center');
    }
    // Escape progress: a thin forest line at the bottom.
    const progress = Math.min(1, state.distanceM / 2000);
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(28, FIELD.height - 26, FIELD.width - 56, 8);
    ctx.fillStyle = PALETTE.good;
    ctx.fillRect(28, FIELD.height - 26, (FIELD.width - 56) * progress, 8);
    text('FOREST', FIELD.width - 28, FIELD.height - 32, 14, PALETTE.muted, 'right');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 96, 700, 470);
    text('GOBBLE DASH', 640, 178, 64, PALETTE.text, 'center', 800);
    text("Turkey's Great Escape", 640, 218, 28, PALETTE.feather, 'center');
    text('Thanksgiving is coming. The farmer is coming faster.', 640, 262, 20, PALETTE.muted, 'center');
    text('Outrun him 2000 m to the forest — jump the fences, hay bales', 640, 296, 20, PALETTE.text, 'center');
    text('and the oven, slide under his thrown carving knives,', 640, 324, 20, PALETTE.text, 'center');
    text('and grab corn and golden feathers on the way.', 640, 352, 20, PALETTE.text, 'center');
    text('SPACE / CLICK — jump      DOWN / RIGHT-CLICK — slide', 640, 408, 20, PALETTE.text, 'center');
    text('P — pause      M — mute', 640, 438, 18, PALETTE.muted, 'center');
    text('PRESS ENTER OR CLICK TO RUN', 640, 496, 24, PALETTE.feather, 'center', 800);
    if (best > 0) text(`BEST SCORE ${best}`, 640, 532, 18, PALETTE.muted, 'center');
  }

  function drawEnd(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.55)' : 'rgba(43, 26, 18, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 380);
    text(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 232, 64, escaped ? PALETTE.good : PALETTE.danger, 'center', 800);
    text(
      escaped
        ? 'You reached the forest. The turkey lives to gobble another day.'
        : `The farmer got you ${Math.max(0, 2000 - Math.floor(state.distanceM))} m from the forest.`,
      640, 278, 20, PALETTE.text, 'center',
    );
    text(`SCORE ${state.score}`, 640, 342, 30, PALETTE.text, 'center');
    text(`DISTANCE ${Math.floor(state.distanceM)} m   ·   LEVEL ${state.level}`, 640, 382, 20, PALETTE.muted, 'center');
    text(`BEST ${Math.max(best, state.score)}`, 640, 414, 20, PALETTE.muted, 'center');
    text('PRESS ENTER OR CLICK TO RUN AGAIN', 640, 474, 22, PALETTE.feather, 'center', 800);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 260, 400, 140);
    text('PAUSED', 640, 322, 44, PALETTE.text, 'center', 800);
    text('P or CLICK to keep running', 640, 362, 18, PALETTE.muted, 'center');
  }

  function draw(state, screen, best, muted) {
    fit();
    drawSky(state);
    drawGround(state);
    // Autumn leaves behind the action.
    for (const leaf of state.leaves) {
      ctx.fillStyle = leaf.hue < 0.5 ? '#e07b39' : '#c1440e';
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(state.time * leaf.sway + leaf.phase);
      ellipse(0, 0, leaf.size, leaf.size * 0.5);
      ctx.fill();
      ctx.restore();
    }
    for (const ent of state.entities) {
      if (ent.kind === KIND_OVEN) drawOven(state, ent);
      else if (ent.kind === KIND_KNIFE) drawKnife(state, ent);
      else if (ent.kind === KIND_FENCE) drawFence(ent);
      else if (ent.kind === KIND_HAY) drawHay(ent);
      else if (ent.kind === KIND_CORN) drawCorn(state, ent);
      else if (ent.kind === KIND_FEATHER) drawFeather(state, ent);
    }
    // The farmer chases from behind; the turkey runs ahead of him.
    const farmerX = PLAYER.x - state.farmerGap - FARMER.width;
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_TITLE) {
      drawFarmer(state, farmerX, FIELD.groundY, state.player.runPhase * 0.9);
    }
    const player = state.player;
    const blink = state.invulnerableTimer > 0 && state.mode === 'play';
    const feetY = FIELD.groundY - player.y;
    if (screen !== SCREEN_CAUGHT) {
      drawTurkey(state, PLAYER.x + 32, feetY, 1, player.sliding, !player.onGround, player.runPhase, blink);
      if (state.shieldTimer > 0) {
        ctx.strokeStyle = 'rgba(255, 217, 77, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(PLAYER.x + 32, feetY - 32, 52, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Caught: the farmer holds the turkey upside down by its legs.
      drawFarmer(state, PLAYER.x + 10, FIELD.groundY, 0);
      ctx.save();
      ctx.translate(PLAYER.x + 58, FIELD.groundY - 96);
      ctx.rotate(Math.PI);
      drawTurkey(state, 0, 0, 0.9, false, false, 0, false);
      ctx.restore();
    }
    if (screen === SCREEN_ESCAPED) {
      // The escaped turkey celebrates in front of a pine.
      ctx.fillStyle = '#2e5a2e';
      ctx.beginPath();
      ctx.moveTo(PLAYER.x + 130, FIELD.groundY);
      ctx.lineTo(PLAYER.x + 130, FIELD.groundY - 150);
      ctx.lineTo(PLAYER.x + 190, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
    // Dust and feather bursts.
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ellipse(p.x, FIELD.groundY - p.y, p.size, p.size);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_CAUGHT) drawEnd(state, best, false);
    else if (screen === SCREEN_ESCAPED) drawEnd(state, best, true);
    else if (screen === SCREEN_PAUSED) drawPaused();
    if (muted) text('MUTED (M)', FIELD.width - 28, FIELD.height - 40, 16, PALETTE.muted, 'right');
  }

  return { draw };
}
