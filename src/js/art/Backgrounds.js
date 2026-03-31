import COLORS from './Colors.js';

class Backgrounds {

  // ── Village ──────────────────────────────────────────────────────────
  static drawVillage(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.village;

    // Sky gradient (upper 60%)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.6);
    skyGrad.addColorStop(0, c.skyTop);
    skyGrad.addColorStop(1, c.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.6);

    // Sun
    ctx.save();
    ctx.shadowColor = c.sun;
    ctx.shadowBlur = 30;
    ctx.fillStyle = c.sun;
    ctx.beginPath();
    ctx.arc(650, 90, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clouds (3-4 drifting)
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#FFFFFF';
    const clouds = [
      { baseX: 100, y: 70, w: 60 },
      { baseX: 350, y: 50, w: 50 },
      { baseX: 550, y: 90, w: 55 },
      { baseX: 750, y: 65, w: 45 }
    ];
    for (const cl of clouds) {
      const x = (cl.baseX + time * 12) % (W + 80) - 40;
      ctx.beginPath();
      ctx.arc(x, cl.y, cl.w * 0.35, 0, Math.PI * 2);
      ctx.arc(x + cl.w * 0.3, cl.y - 8, cl.w * 0.3, 0, Math.PI * 2);
      ctx.arc(x + cl.w * 0.6, cl.y, cl.w * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hills (back then front)
    ctx.fillStyle = '#66BB6A';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    ctx.bezierCurveTo(200, H * 0.38, 500, H * 0.42, W, H * 0.52);
    ctx.lineTo(W, H * 0.65);
    ctx.lineTo(0, H * 0.65);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c.grass;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.58);
    ctx.bezierCurveTo(300, H * 0.45, 600, H * 0.50, W, H * 0.55);
    ctx.lineTo(W, H * 0.65);
    ctx.lineTo(0, H * 0.65);
    ctx.closePath();
    ctx.fill();

    // Grass (bottom 35%)
    const grassY = H * 0.65;
    ctx.fillStyle = c.grass;
    ctx.fillRect(0, grassY, W, H - grassY);

    // Grass blades along top edge
    ctx.strokeStyle = c.grassDark;
    ctx.lineWidth = 1;
    for (let i = 0; i < 120; i++) {
      const bx = (i * 6.7 + Math.sin(i * 3.7) * 3) % W;
      const bh = 3 + Math.abs(Math.sin(i * 2.3)) * 5;
      ctx.beginPath();
      ctx.moveTo(bx, grassY);
      ctx.lineTo(bx + Math.sin(i * 1.1) * 2, grassY - bh);
      ctx.stroke();
    }

    // Dirt path
    ctx.save();
    ctx.lineWidth = 30;
    ctx.strokeStyle = c.dirt;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(400, H);
    ctx.bezierCurveTo(380, H * 0.82, 320, H * 0.75, 280, H * 0.68);
    ctx.stroke();
    ctx.lineWidth = 32;
    ctx.strokeStyle = c.pathOutline;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.stroke();
    ctx.restore();

    // Huts along path
    const huts = [
      { x: 240, y: grassY + 20 },
      { x: 340, y: grassY + 40 },
      { x: 160, y: grassY + 10 }
    ];
    for (const h of huts) {
      // Body
      ctx.fillStyle = c.hutWood;
      ctx.fillRect(h.x, h.y - 25, 30, 25);
      // Roof triangle
      ctx.fillStyle = c.hutRoof;
      ctx.beginPath();
      ctx.moveTo(h.x - 5, h.y - 25);
      ctx.lineTo(h.x + 15, h.y - 45);
      ctx.lineTo(h.x + 35, h.y - 25);
      ctx.closePath();
      ctx.fill();
      // Door
      ctx.fillStyle = c.door;
      ctx.fillRect(h.x + 11, h.y - 14, 8, 14);
      // Window
      ctx.fillStyle = c.lantern;
      ctx.fillRect(h.x + 3, h.y - 20, 6, 6);
    }

    // Lanterns near huts
    ctx.save();
    ctx.shadowColor = c.lantern;
    ctx.shadowBlur = 10;
    ctx.fillStyle = c.lantern;
    for (const h of huts) {
      ctx.beginPath();
      ctx.arc(h.x + 35, h.y - 30, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ── Tutorial Area ────────────────────────────────────────────────────
  static drawTutorialArea(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.tutorial;

    // Full gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, c.bgTop);
    grad.addColorStop(1, c.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Neural pattern: nodes at seeded positions
    const nodes = [];
    for (let i = 0; i < 18; i++) {
      nodes.push({
        x: (Math.sin(i * 7.3 + 1.2) * 0.5 + 0.5) * W,
        y: (Math.cos(i * 5.1 + 3.4) * 0.5 + 0.5) * H * 0.78,
        r: 3 + Math.abs(Math.sin(i * 2.7)) * 2
      });
    }

    // Connections between nearby nodes
    ctx.strokeStyle = c.neural;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.2;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        if (dx * dx + dy * dy < 40000) {
          const mx = (nodes[i].x + nodes[j].x) / 2 + Math.sin(i + j) * 30;
          const my = (nodes[i].y + nodes[j].y) / 2 + Math.cos(i + j) * 30;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.quadraticCurveTo(mx, my, nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    // Nodes with pulsing opacity
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const pulse = 0.2 + 0.1 * Math.sin(time * 1.5 + i * 1.8);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = c.neural;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floor with wavy top edge
    const floorY = H * 0.8;
    ctx.fillStyle = c.floor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, floorY);
    for (let x = 0; x <= W; x += 4) {
      ctx.lineTo(x, floorY + Math.sin(x * 0.03 + time * 0.8) * 6);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Floating particles drifting upward
    ctx.fillStyle = c.glow;
    for (let i = 0; i < 28; i++) {
      const px = (Math.sin(i * 4.7 + 2.1) * 0.5 + 0.5) * W;
      const speed = 15 + Math.abs(Math.sin(i * 3.3)) * 20;
      const py = ((H + 20) - ((time * speed + i * 37) % (H + 40)));
      const r = 1 + Math.abs(Math.sin(i * 1.9)) * 1;
      ctx.globalAlpha = 0.2 + Math.abs(Math.sin(i * 2.4)) * 0.4;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ── Goblin Lair ──────────────────────────────────────────────────────
  static drawGoblinLair(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.goblinLair;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, c.bg);
    grad.addColorStop(1, c.bgDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Cave walls – irregular polygons on left and right
    ctx.fillStyle = c.rock;
    ctx.strokeStyle = c.bg;
    ctx.lineWidth = 2;
    for (let side = 0; side < 2; side++) {
      const baseX = side === 0 ? 0 : W;
      const dir = side === 0 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        const cy = i * (H / 4) + 60;
        ctx.beginPath();
        const pts = [];
        for (let p = 0; p < 6; p++) {
          const angle = (p / 6) * Math.PI * 2;
          const r = 40 + Math.abs(Math.sin(i * 3.7 + p * 2.1)) * 50;
          pts.push({
            x: baseX + dir * (20 + Math.abs(Math.sin(i * 5.1 + p)) * 40) + Math.cos(angle) * r * 0.5,
            y: cy + Math.sin(angle) * r
          });
        }
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p].x, pts[p].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Stalactites from top
    ctx.fillStyle = c.stalactite;
    for (let i = 0; i < 12; i++) {
      const sx = (Math.sin(i * 4.3 + 0.5) * 0.5 + 0.5) * W;
      const sh = 10 + Math.abs(Math.sin(i * 2.9)) * 20;
      ctx.beginPath();
      ctx.moveTo(sx - 5, 0);
      ctx.lineTo(sx, sh);
      ctx.lineTo(sx + 5, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Ground
    ctx.fillStyle = c.ground;
    ctx.fillRect(0, H * 0.85, W, H * 0.15);
    // Small rock ellipses
    ctx.fillStyle = c.rockDetail;
    for (let i = 0; i < 20; i++) {
      const rx = (Math.sin(i * 6.1 + 1.3) * 0.5 + 0.5) * W;
      const ry = H * 0.87 + Math.abs(Math.sin(i * 3.2)) * (H * 0.1);
      const rw = 4 + Math.abs(Math.sin(i * 2.5)) * 4;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rw * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing mushrooms
    const mushrooms = [
      { x: 120, y: H * 0.84 }, { x: 350, y: H * 0.86 },
      { x: 600, y: H * 0.83 }, { x: 720, y: H * 0.85 }
    ];
    for (const m of mushrooms) {
      // Stem
      ctx.fillStyle = '#E8E8E8';
      ctx.fillRect(m.x - 1.5, m.y - 6, 3, 6);
      // Cap with glow
      ctx.save();
      ctx.shadowColor = c.mushroom;
      ctx.shadowBlur = 6;
      ctx.fillStyle = c.mushroom;
      ctx.beginPath();
      ctx.arc(m.x, m.y - 6, 8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Torches on walls
    const torches = [
      { x: 80, y: H * 0.35 }, { x: W - 80, y: H * 0.4 }, { x: 100, y: H * 0.6 }
    ];
    for (const t of torches) {
      // Stick
      ctx.fillStyle = '#8D6E43';
      ctx.fillRect(t.x - 1.5, t.y, 3, 15);
      // Flame jitter
      const jx = Math.sin(time * 8 + t.x) * 1.5;
      const jy = Math.cos(time * 10 + t.y) * 1;
      // Outer flame (inverted teardrop)
      ctx.fillStyle = c.torchOuter;
      ctx.beginPath();
      ctx.moveTo(t.x + jx, t.y - 10 + jy);
      ctx.bezierCurveTo(t.x - 5 + jx, t.y - 3, t.x - 4, t.y + 1, t.x, t.y);
      ctx.bezierCurveTo(t.x + 4, t.y + 1, t.x + 5 + jx, t.y - 3, t.x + jx, t.y - 10 + jy);
      ctx.fill();
      // Inner flame
      ctx.fillStyle = c.torchInner;
      ctx.beginPath();
      ctx.moveTo(t.x + jx, t.y - 8 + jy);
      ctx.bezierCurveTo(t.x - 3 + jx, t.y - 3, t.x - 2, t.y, t.x, t.y - 1);
      ctx.bezierCurveTo(t.x + 2, t.y, t.x + 3 + jx, t.y - 3, t.x + jx, t.y - 8 + jy);
      ctx.fill();
      // Light radius
      ctx.save();
      const lightGrad = ctx.createRadialGradient(t.x, t.y - 4, 0, t.x, t.y - 4, 60);
      lightGrad.addColorStop(0, '#FF9F4320');
      lightGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = lightGrad;
      ctx.beginPath();
      ctx.arc(t.x, t.y - 4, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ── Cowboy Desert ────────────────────────────────────────────────────
  static drawCowboyDesert(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.cowboyDesert;

    // Sky gradient (perpetual sunset)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    skyGrad.addColorStop(0, c.skyTop);
    skyGrad.addColorStop(0.5, c.skyMid);
    skyGrad.addColorStop(1, c.skyLow);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.75);

    // Sun low on horizon
    ctx.save();
    ctx.shadowColor = c.sun;
    ctx.shadowBlur = 50;
    ctx.fillStyle = c.sun;
    ctx.beginPath();
    ctx.arc(580, H * 0.65, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ground
    const groundY = H * 0.75;
    ctx.fillStyle = c.sand;
    ctx.fillRect(0, groundY, W, H - groundY);
    // Dune shadow line
    ctx.fillStyle = c.sandShadow;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W; x += 4) {
      ctx.lineTo(x, groundY + Math.sin(x * 0.01 + 1.5) * 8 + 4);
    }
    ctx.lineTo(W, groundY + 20);
    ctx.lineTo(0, groundY + 20);
    ctx.closePath();
    ctx.fill();

    // Mesas (flat-topped trapezoids)
    const mesas = [
      { x: 100, w: 120, h: 80 },
      { x: 400, w: 90, h: 50 },
      { x: 650, w: 70, h: 60 }
    ];
    for (const m of mesas) {
      ctx.fillStyle = c.mesa;
      ctx.strokeStyle = c.mesaOutline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m.x, groundY);
      ctx.lineTo(m.x + 15, groundY - m.h);
      ctx.lineTo(m.x + m.w - 15, groundY - m.h);
      ctx.lineTo(m.x + m.w, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Cacti
    const cacti = [
      { x: 260, y: groundY },
      { x: 550, y: groundY },
      { x: 730, y: groundY }
    ];
    for (const ca of cacti) {
      ctx.fillStyle = c.cactus;
      ctx.strokeStyle = c.cactusOutline;
      ctx.lineWidth = 1;
      // Trunk
      ctx.fillRect(ca.x - 5, ca.y - 30, 10, 30);
      ctx.strokeRect(ca.x - 5, ca.y - 30, 10, 30);
      // Left arm
      ctx.fillRect(ca.x - 15, ca.y - 22, 10, 5);
      ctx.fillRect(ca.x - 15, ca.y - 32, 5, 15);
      ctx.strokeRect(ca.x - 15, ca.y - 22, 10, 5);
      ctx.strokeRect(ca.x - 15, ca.y - 32, 5, 15);
      // Right arm
      ctx.fillRect(ca.x + 5, ca.y - 18, 10, 5);
      ctx.fillRect(ca.x + 10, ca.y - 26, 5, 13);
      ctx.strokeRect(ca.x + 5, ca.y - 18, 10, 5);
      ctx.strokeRect(ca.x + 10, ca.y - 26, 5, 13);
    }

    // Tumbleweeds rolling
    ctx.strokeStyle = c.tumbleweed;
    ctx.lineWidth = 1.5;
    const tumbleweeds = [
      { baseX: 200, y: groundY - 8 },
      { baseX: 500, y: groundY - 10 }
    ];
    for (const tw of tumbleweeds) {
      const tx = (tw.baseX + time * 30) % (W + 40) - 20;
      const rot = time * 2;
      ctx.save();
      ctx.translate(tx, tw.y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      // Tangled inner lines
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
        ctx.lineTo(Math.cos(a + 2) * 10, Math.sin(a + 2) * 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Dust particles near ground
    ctx.fillStyle = c.sand;
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 15; i++) {
      const dx = (Math.sin(i * 5.3 + time * 0.5) * 0.5 + 0.5) * W;
      const dy = groundY + Math.abs(Math.sin(i * 3.1)) * (H - groundY) * 0.5;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ── Storm Zone ───────────────────────────────────────────────────────
  static drawStormZone(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.stormZone;

    // Sky
    ctx.fillStyle = c.sky;
    ctx.fillRect(0, 0, W, H);

    // Cloud layers drifting at different speeds
    const cloudLayers = [
      { color: c.cloudBack, y: 40, speed: 8, count: 5, h: 50 },
      { color: c.cloudMid, y: 80, speed: 15, count: 4, h: 40 },
      { color: c.cloudFront, y: 110, speed: 22, count: 4, h: 35 }
    ];
    for (const layer of cloudLayers) {
      ctx.fillStyle = layer.color;
      for (let i = 0; i < layer.count; i++) {
        const bx = (i * (W / layer.count) + time * layer.speed) % (W + 160) - 80;
        const w = 100 + Math.abs(Math.sin(i * 3.7)) * 80;
        ctx.beginPath();
        ctx.ellipse(bx, layer.y, w * 0.5, layer.h * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(bx + 30, layer.y - 10, w * 0.35, layer.h * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ground
    ctx.fillStyle = c.ground;
    ctx.fillRect(0, H * 0.82, W, H * 0.18);

    // Puddles
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = c.puddle;
    const puddles = [
      { x: 120, y: H * 0.88, w: 40, h: 8 },
      { x: 300, y: H * 0.90, w: 50, h: 10 },
      { x: 500, y: H * 0.86, w: 35, h: 7 },
      { x: 650, y: H * 0.91, w: 45, h: 9 },
      { x: 780, y: H * 0.87, w: 30, h: 6 }
    ];
    for (const p of puddles) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.w, p.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Rain
    ctx.strokeStyle = c.rain;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 45; i++) {
      const rx = (Math.sin(i * 7.1 + 0.3) * 0.5 + 0.5) * W;
      const speed = 200 + Math.abs(Math.sin(i * 3.9)) * 150;
      const len = 6 + Math.abs(Math.sin(i * 2.6)) * 6;
      const ry = (time * speed + i * 47) % (H + 20) - 10;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 1, ry + len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Ambient lightning (every 4-8 seconds, brief flash)
    const period = 4 + Math.abs(Math.sin(time * 0.17)) * 4;
    const phase = time % period;
    if (phase < 0.08) {
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = c.lightningCore;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  // ── Tech Lab ─────────────────────────────────────────────────────────
  static drawTechLab(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.techLab;

    // Solid background
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);

    // Perspective floor grid converging to vanishing point at center-top
    const vpX = W / 2, vpY = 50;
    ctx.strokeStyle = c.gridLines;
    ctx.lineWidth = 1;
    // Horizontal lines
    for (let i = 1; i <= 15; i++) {
      const t = i / 15;
      const y = vpY + t * t * (H - vpY);
      const spread = t * W * 0.6;
      ctx.beginPath();
      ctx.moveTo(vpX - spread, y);
      ctx.lineTo(vpX + spread, y);
      ctx.stroke();
    }
    // Vertical (converging) lines
    for (let i = -8; i <= 8; i++) {
      const bx = vpX + i * 50;
      ctx.beginPath();
      ctx.moveTo(vpX + (bx - vpX) * 0.05, vpY + 20);
      ctx.lineTo(bx, H);
      ctx.stroke();
    }

    // Floating screens
    const screens = [
      { x: 100, y: 120, w: 80, h: 50 },
      { x: 550, y: 80, w: 90, h: 55 },
      { x: 300, y: 200, w: 70, h: 45 },
      { x: 680, y: 250, w: 65, h: 40 }
    ];
    const chars = '01アイウエオカキクケコ{}[]<>=/';
    for (const s of screens) {
      ctx.fillStyle = c.bg;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = c.screenGlow;
      ctx.lineWidth = 1;
      ctx.strokeRect(s.x, s.y, s.w, s.h);

      // Scrolling characters
      ctx.save();
      ctx.beginPath();
      ctx.rect(s.x + 2, s.y + 2, s.w - 4, s.h - 4);
      ctx.clip();
      ctx.fillStyle = c.terminalGreen;
      ctx.font = '8px monospace';
      for (let row = 0; row < 8; row++) {
        const scrollY = s.y + 8 + row * 8 - (time * 20 % 8);
        for (let col = 0; col < Math.floor(s.w / 7); col++) {
          const ci = Math.floor(Math.abs(Math.sin(row * 7.3 + col * 3.1 + Math.floor(time * 3) * 0.7)) * chars.length);
          ctx.fillText(chars[ci], s.x + 4 + col * 7, scrollY);
        }
      }
      ctx.restore();
    }

    // Circuit traces with pulse
    ctx.strokeStyle = c.circuit;
    ctx.lineWidth = 2;
    const circuits = [
      [{ x: 0, y: 400 }, { x: 120, y: 400 }, { x: 120, y: 320 }, { x: 280, y: 320 }, { x: 280, y: 380 }],
      [{ x: W, y: 350 }, { x: 620, y: 350 }, { x: 620, y: 450 }, { x: 500, y: 450 }],
      [{ x: 350, y: H }, { x: 350, y: 480 }, { x: 450, y: 480 }, { x: 450, y: 420 }]
    ];
    for (const path of circuits) {
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.stroke();

      // Brightness pulse traveling along the trace
      const totalLen = Backgrounds._pathLength(path);
      const pulsePos = ((time * 80) % totalLen);
      const pt = Backgrounds._pointAlongPath(path, pulsePos);
      ctx.save();
      const pulseGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 15);
      pulseGrad.addColorStop(0, '#FF6B00CC');
      pulseGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = pulseGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Scan line scrolling down
    const scanY = (time * 40) % H;
    ctx.fillStyle = '#00FF4120';
    ctx.fillRect(0, scanY, W, 2);

    // Data particles floating up
    for (let i = 0; i < 20; i++) {
      const px = (Math.sin(i * 5.9 + 0.7) * 0.5 + 0.5) * W;
      const speed = 20 + Math.abs(Math.sin(i * 2.8)) * 25;
      const py = H - ((time * speed + i * 31) % (H + 20));
      ctx.fillStyle = i % 2 === 0 ? c.screenGlow : c.terminalGreen;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  // ── Brain Fortress ───────────────────────────────────────────────────
  static drawBrainFortress(ctx, time) {
    const W = 800, H = 600;
    const c = COLORS.brainFortress;

    // Solid background
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);

    // Central glow
    const centralGrad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 200);
    centralGrad.addColorStop(0, '#FF149310');
    centralGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = centralGrad;
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, 200, 0, Math.PI * 2);
    ctx.fill();

    // Flesh walls – left side
    const pulseScale = 1 + Math.sin(time * 1.2) * 0.03;
    ctx.save();
    ctx.fillStyle = c.fleshWall;
    for (let i = 0; i < 5; i++) {
      const waveX = 60 + Math.sin(i * 1.7 + 0.5) * 30;
      const y0 = i * (H / 5);
      const y1 = (i + 1) * (H / 5);
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(waveX * pulseScale, y0 + 30, (waveX + 20) * pulseScale, y1 - 30, 0, y1);
      ctx.closePath();
      ctx.fill();
      // Vein
      ctx.strokeStyle = c.vein;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(5, y0 + 20);
      ctx.bezierCurveTo(waveX * 0.6 * pulseScale, y0 + 50, waveX * 0.5 * pulseScale, y1 - 40, 8, y1 - 10);
      ctx.stroke();
    }
    // Right side
    for (let i = 0; i < 5; i++) {
      const waveX = 60 + Math.sin(i * 2.3 + 1.1) * 30;
      const y0 = i * (H / 5);
      const y1 = (i + 1) * (H / 5);
      ctx.beginPath();
      ctx.moveTo(W, y0);
      ctx.bezierCurveTo(W - waveX * pulseScale, y0 + 30, W - (waveX + 20) * pulseScale, y1 - 30, W, y1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.vein;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W - 5, y0 + 20);
      ctx.bezierCurveTo(W - waveX * 0.6 * pulseScale, y0 + 50, W - waveX * 0.5 * pulseScale, y1 - 40, W - 8, y1 - 10);
      ctx.stroke();
    }
    ctx.restore();

    // Floor with small arc bumps
    ctx.fillStyle = c.floor;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.88);
    for (let x = 0; x < W; x += 30) {
      ctx.arc(x + 15, H * 0.88, 15, Math.PI, 0);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Neurons – floating shapes with branches
    const neurons = [
      { x: 200, y: 200 }, { x: 450, y: 150 }, { x: 600, y: 280 },
      { x: 300, y: 400 }, { x: 550, y: 380 }, { x: 180, y: 350 }
    ];
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < neurons.length; i++) {
      const n = neurons[i];
      const glow = 0.2 + Math.sin(time * 2 + i * 1.4) * 0.1;
      ctx.globalAlpha = glow;
      ctx.save();
      ctx.shadowColor = c.neuronPulse;
      ctx.shadowBlur = 8;
      ctx.fillStyle = c.neuronPulse;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Branches
      ctx.strokeStyle = c.neuronPulse;
      ctx.lineWidth = 1;
      for (let b = 0; b < 4; b++) {
        const angle = (b / 4) * Math.PI * 2 + i * 0.8;
        const len = 20 + Math.abs(Math.sin(i * 3 + b * 2)) * 20;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        const ex = n.x + Math.cos(angle) * len;
        const ey = n.y + Math.sin(angle) * len;
        ctx.lineTo(ex, ey);
        ctx.stroke();
        // Dot at end
        ctx.beginPath();
        ctx.arc(ex, ey, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Synapse fires – bright dots traveling between neurons
    ctx.fillStyle = c.synapseFire;
    for (let i = 0; i < neurons.length - 1; i++) {
      const a = neurons[i], b = neurons[i + 1];
      const t2 = (time * 0.8 + i * 0.5) % 1;
      const sx = a.x + (b.x - a.x) * t2;
      const sy = a.y + (b.y - a.y) * t2;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ambient particles
    ctx.fillStyle = c.brainPink;
    for (let i = 0; i < 35; i++) {
      const px = (Math.sin(i * 4.3 + 1.7) * 0.5 + 0.5) * W;
      const py = (Math.cos(i * 3.1 + 0.9) * 0.5 + 0.5) * H;
      const drift = Math.sin(time * 0.5 + i * 1.3) * 10;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(px + drift, py + Math.cos(time * 0.3 + i) * 8, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ── Utility helpers ──────────────────────────────────────────────────
  static _pathLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return len;
  }

  static _pointAlongPath(pts, dist) {
    let remaining = dist;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const segLen = Math.sqrt(dx * dx + dy * dy);
      if (remaining <= segLen) {
        const t = remaining / segLen;
        return { x: pts[i - 1].x + dx * t, y: pts[i - 1].y + dy * t };
      }
      remaining -= segLen;
    }
    return pts[pts.length - 1];
  }
}

export default Backgrounds;
