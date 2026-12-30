import * as THREE from "three";

export interface CampusTextures {
  redSandstone: THREE.CanvasTexture;
  creamPlaster: THREE.CanvasTexture;
  archedFacadeLight: THREE.CanvasTexture;
  archedFacadeDark: THREE.CanvasTexture;
  facadeGlassLight: THREE.CanvasTexture;
  facadeGlassDark: THREE.CanvasTexture;
  paving: THREE.CanvasTexture;
  timber: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural PBR CanvasTextures inspired by Aligarh Muslim University's
 * iconic Indo-Saracenic architecture: red sandstone ashlar, cream lime plaster,
 * pointed arch colonnades, Mughal sandstone pathways, and modern glass facades.
 */
export function createCampusTextures(): CampusTextures {
  // 1. AMU Red Sandstone ashlar masonry
  const [rsC, rsCtx] = makeCanvas(256, 256);
  rsCtx.fillStyle = "#9c4d3e";
  rsCtx.fillRect(0, 0, 256, 256);
  const rsRows = 8;
  const rsH = 256 / rsRows;
  for (let r = 0; r < rsRows; r++) {
    const off = r % 2 === 0 ? 0 : 32;
    for (let x = -64; x < 320; x += 64) {
      const v = (((r * 11 + x * 5) % 7) - 3) * 4;
      rsCtx.fillStyle = `rgb(${156 + v}, ${77 + Math.floor(v * 0.55)}, ${62 + Math.floor(v * 0.45)})`;
      rsCtx.fillRect(x + off + 1, r * rsH + 1, 62, rsH - 2);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const x = (i * 83) % 256;
    const y = (i * 127) % 256;
    rsCtx.fillStyle = i % 2 === 0 ? "rgba(255,235,220,0.045)" : "rgba(65,24,18,0.08)";
    rsCtx.fillRect(x, y, 2, 2);
  }
  const redSandstone = finishTexture(rsC, 2, 2, true);

  // 2. Heritage Cream Plaster / Marble
  const [crC, crCtx] = makeCanvas(256, 256);
  crCtx.fillStyle = "#f2ebdc";
  crCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = (i * 71) % 256;
    const y = (i * 139) % 256;
    crCtx.fillStyle = i % 2 === 0 ? "rgba(180,165,140,0.05)" : "rgba(255,255,255,0.08)";
    crCtx.fillRect(x, y, 2, 2);
  }
  crCtx.strokeStyle = "rgba(160,145,120,0.14)";
  for (let y = 0; y <= 256; y += 64) {
    crCtx.beginPath();
    crCtx.moveTo(0, y);
    crCtx.lineTo(256, y);
    crCtx.stroke();
  }
  const creamPlaster = finishTexture(crC, 2, 2, true);

  // 3. Indo-Saracenic Arched Colonnade Facade (Strachey Hall / Academic wings)
  const buildArchedFacade = (isDark: boolean) => {
    const [c, ctx] = makeCanvas(256, 192);
    // Warm sandstone wall
    ctx.fillStyle = isDark ? "#7e3d32" : "#a15141";
    ctx.fillRect(0, 0, 256, 192);

    // Cream stringcourses / cornices
    ctx.fillStyle = isDark ? "#d9cfb9" : "#f4ede0";
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillRect(0, 90, 256, 10);
    ctx.fillRect(0, 178, 256, 14);

    // Two tiers of pointed arches
    const bays = 4;
    const bw = 256 / bays;
    for (let row = 0; row < 2; row++) {
      const topY = row === 0 ? 22 : 108;
      const baseY = row === 0 ? 88 : 176;
      for (let b = 0; b < bays; b++) {
        const cx = b * bw + bw / 2;
        const hw = bw * 0.31;

        // Cream arch surround
        ctx.fillStyle = isDark ? "#d5cab2" : "#f2eada";
        ctx.beginPath();
        ctx.moveTo(cx - hw - 4, baseY);
        ctx.lineTo(cx - hw - 4, topY + 20);
        ctx.quadraticCurveTo(cx - hw - 2, topY + 2, cx, topY - 3);
        ctx.quadraticCurveTo(cx + hw + 2, topY + 2, cx + hw + 4, topY + 20);
        ctx.lineTo(cx + hw + 4, baseY);
        ctx.closePath();
        ctx.fill();

        // Recessed window / shadow interior
        const lit = isDark ? (b + row) % 2 === 0 : false;
        ctx.fillStyle = lit ? "rgba(255, 221, 165, 0.85)" : isDark ? "#132030" : "#263344";
        ctx.beginPath();
        ctx.moveTo(cx - hw, baseY);
        ctx.lineTo(cx - hw, topY + 22);
        ctx.quadraticCurveTo(cx - hw + 1, topY + 6, cx, topY + 2);
        ctx.quadraticCurveTo(cx + hw - 1, topY + 6, cx + hw, topY + 22);
        ctx.lineTo(cx + hw, baseY);
        ctx.closePath();
        ctx.fill();
      }
    }
    return finishTexture(c, 2, 1, true);
  };

  // 4. Contemporary glass curtain wall (Research Center wing)
  const buildGlassFacade = (isDark: boolean) => {
    const [c, ctx] = makeCanvas(256, 256);
    const floors = 4;
    const cols = 6;
    const fh = c.height / floors;
    const cw = c.width / cols;

    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    if (isDark) {
      grad.addColorStop(0, "#11253d");
      grad.addColorStop(1, "#091624");
    } else {
      grad.addColorStop(0, "#b8d2e6");
      grad.addColorStop(1, "#7b9cb8");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    for (let r = 0; r < floors; r++) {
      for (let col = 0; col < cols; col++) {
        const seed = (r * 13 + col * 7) % 11;
        const lit = isDark ? seed < 6 : seed < 3;
        if (lit) {
          ctx.fillStyle = isDark
            ? seed % 2 === 0
              ? "rgba(255, 224, 178, 0.78)"
              : "rgba(56, 189, 248, 0.35)"
            : "rgba(255, 248, 235, 0.5)";
          ctx.fillRect(col * cw + 3, r * fh + 6, cw - 6, fh - 12);
        }
      }
      ctx.fillStyle = isDark ? "#2c3645" : "#e6dfd1";
      ctx.fillRect(0, r * fh, c.width, 7);
    }

    ctx.fillStyle = isDark ? "rgba(30,41,59,0.85)" : "rgba(148,163,184,0.65)";
    for (let col = 0; col <= cols; col++) {
      ctx.fillRect(col * cw - 1, 0, 2.5, c.height);
    }
    return finishTexture(c, 1, 1, true);
  };

  // 5. Mughal sandstone & cream geometric garden paving
  const [pavC, pavCtx] = makeCanvas(256, 256);
  pavCtx.fillStyle = "#dfd2bc";
  pavCtx.fillRect(0, 0, 256, 256);
  const pw = 64;
  for (let y = 0; y < 256; y += pw) {
    for (let x = 0; x < 256; x += pw) {
      pavCtx.fillStyle = (x + y) % 128 === 0 ? "#c8b297" : "#b86b58";
      pavCtx.fillRect(x + 2, y + 2, pw - 4, pw - 4);
      pavCtx.fillStyle = "rgba(245, 238, 222, 0.45)";
      pavCtx.fillRect(x + 12, y + 12, pw - 24, pw - 24);
    }
  }
  const paving = finishTexture(pavC, 5, 5, true);

  // 6. Heritage teak / cedar timber
  const [timC, timCtx] = makeCanvas(128, 128);
  timCtx.fillStyle = "#6f4a2e";
  timCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    const tone = 112 + ((y * 5) % 20);
    timCtx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.65)}, ${Math.floor(tone * 0.38)})`;
    timCtx.fillRect(0, y, 128, 6.5);
    timCtx.fillStyle = "rgba(38,20,10,0.45)";
    timCtx.fillRect(0, y + 6.5, 128, 1.5);
  }
  const timber = finishTexture(timC, 2, 2, true);

  // 7. Rich garden lawn turf
  const [grC, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = "#537048";
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 59) % 256;
    const y = (i * 101) % 256;
    const pick = i % 3;
    grCtx.fillStyle =
      pick === 0
        ? "rgba(70, 96, 58, 0.35)"
        : pick === 1
          ? "rgba(108, 134, 88, 0.28)"
          : "rgba(52, 74, 44, 0.3)";
    grCtx.fillRect(x, y, 2.5, 2.5);
  }
  const grass = finishTexture(grC, 4, 4, true);

  const archedFacadeLight = buildArchedFacade(false);
  const archedFacadeDark = buildArchedFacade(true);
  const facadeGlassLight = buildGlassFacade(false);
  const facadeGlassDark = buildGlassFacade(true);

  return {
    redSandstone,
    creamPlaster,
    archedFacadeLight,
    archedFacadeDark,
    facadeGlassLight,
    facadeGlassDark,
    paving,
    timber,
    grass,
    dispose: () => {
      redSandstone.dispose();
      creamPlaster.dispose();
      archedFacadeLight.dispose();
      archedFacadeDark.dispose();
      facadeGlassLight.dispose();
      facadeGlassDark.dispose();
      paving.dispose();
      timber.dispose();
      grass.dispose();
    },
  };
}
