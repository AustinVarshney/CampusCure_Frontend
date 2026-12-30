import * as THREE from "three";

export interface CampusTextures {
  facadeGlassLight: THREE.CanvasTexture;
  facadeGlassDark: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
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
 * Generates lightweight procedural PBR CanvasTextures (zero network fetches,
 * crisp architectural facades, mullions, warm interiors, travertine paving,
 * cedar slats, and natural multi-tone lawn).
 */
export function createCampusTextures(): CampusTextures {
  // 1. Curtain-wall glass facade (light day + dark dusk variants)
  const buildFacade = (isDark: boolean) => {
    const [c, ctx] = makeCanvas(256, 256);
    const floors = 4;
    const cols = 6;
    const fh = c.height / floors;
    const cw = c.width / cols;

    // Base glass tint
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    if (isDark) {
      grad.addColorStop(0, "#102136");
      grad.addColorStop(1, "#091320");
    } else {
      grad.addColorStop(0, "#b8cfe0");
      grad.addColorStop(1, "#7c9ab4");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle interior rooms / warm lit panes
    for (let r = 0; r < floors; r++) {
      for (let col = 0; col < cols; col++) {
        const seed = (r * 13 + col * 7) % 11;
        const lit = isDark ? seed < 6 : seed < 3;
        if (lit) {
          const x = col * cw + 3;
          const y = r * fh + 6;
          const w = cw - 6;
          const h = fh - 12;
          const warm = ctx.createLinearGradient(x, y, x, y + h);
          if (isDark) {
            warm.addColorStop(0, seed % 2 === 0 ? "rgba(255, 224, 178, 0.85)" : "rgba(186, 230, 253, 0.42)");
            warm.addColorStop(1, seed % 2 === 0 ? "rgba(217, 165, 102, 0.5)" : "rgba(56, 189, 248, 0.2)");
          } else {
            warm.addColorStop(0, "rgba(255, 248, 235, 0.55)");
            warm.addColorStop(1, "rgba(220, 232, 245, 0.22)");
          }
          ctx.fillStyle = warm;
          ctx.fillRect(x, y, w, h);

          // Tiny interior desk/bookshelf silhouette line for depth
          ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.35)" : "rgba(71, 85, 105, 0.16)";
          ctx.fillRect(x + 2, y + h - 9, w - 4, 4);
        }
      }

      // Floor slab spandrel band
      ctx.fillStyle = isDark ? "#232e3d" : "#dde3ea";
      ctx.fillRect(0, r * fh, c.width, 7);
      ctx.fillStyle = isDark ? "#121a24" : "#b9c4d0";
      ctx.fillRect(0, r * fh + 7, c.width, 2);
    }

    // Fine vertical aluminum mullions
    ctx.fillStyle = isDark ? "rgba(30, 41, 59, 0.9)" : "rgba(148, 163, 184, 0.72)";
    for (let col = 0; col <= cols; col++) {
      ctx.fillRect(col * cw - 1, 0, 2.5, c.height);
    }

    return finishTexture(c, 1, 1, true);
  };

  // 2. Architectural limestone / poured concrete
  const [concC, concCtx] = makeCanvas(256, 256);
  concCtx.fillStyle = "#e8e4dc";
  concCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const alpha = 0.025 + ((i * 19) % 5) * 0.008;
    concCtx.fillStyle = i % 2 === 0 ? `rgba(120,113,108,${alpha})` : `rgba(255,255,255,${alpha})`;
    concCtx.fillRect(x, y, 2, 2);
  }
  concCtx.strokeStyle = "rgba(120,113,108,0.16)";
  concCtx.lineWidth = 1;
  for (let y = 0; y <= 256; y += 64) {
    concCtx.beginPath();
    concCtx.moveTo(0, y);
    concCtx.lineTo(256, y);
    concCtx.stroke();
  }
  for (let x = 0; x <= 256; x += 64) {
    concCtx.beginPath();
    concCtx.moveTo(x, 0);
    concCtx.lineTo(x, 256);
    concCtx.stroke();
  }
  const concrete = finishTexture(concC, 2, 2, true);

  // 3. Travertine courtyard paving stones
  const [pavC, pavCtx] = makeCanvas(256, 256);
  pavCtx.fillStyle = "#d5cfc4";
  pavCtx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  const pw = 64;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : pw / 2;
    for (let x = -pw; x < 256 + pw; x += pw) {
      const shade = 206 + (((r * 7 + x * 3) % 5) - 2) * 5;
      pavCtx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 7})`;
      pavCtx.fillRect(x + offset + 1.5, r * rh + 1.5, pw - 3, rh - 3);
    }
  }
  const paving = finishTexture(pavC, 4, 4, true);

  // 4. Warm cedar architectural timber slats
  const [timC, timCtx] = makeCanvas(128, 128);
  timCtx.fillStyle = "#8c5f3c";
  timCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    const tone = 132 + ((y * 5) % 24);
    timCtx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.68)}, ${Math.floor(tone * 0.42)})`;
    timCtx.fillRect(0, y, 128, 6.5);
    timCtx.fillStyle = "rgba(42, 24, 12, 0.42)";
    timCtx.fillRect(0, y + 6.5, 128, 1.5);
  }
  const timber = finishTexture(timC, 2, 2, true);

  // 5. Natural multi-tone lawn turf
  const [grC, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = "#627d58";
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 59) % 256;
    const y = (i * 101) % 256;
    const pick = i % 3;
    grCtx.fillStyle =
      pick === 0
        ? "rgba(80, 108, 70, 0.35)"
        : pick === 1
          ? "rgba(118, 142, 98, 0.25)"
          : "rgba(62, 84, 56, 0.28)";
    grCtx.fillRect(x, y, 2.5, 2.5);
  }
  const grass = finishTexture(grC, 3, 3, true);

  const facadeGlassLight = buildFacade(false);
  const facadeGlassDark = buildFacade(true);

  return {
    facadeGlassLight,
    facadeGlassDark,
    concrete,
    paving,
    timber,
    grass,
    dispose: () => {
      facadeGlassLight.dispose();
      facadeGlassDark.dispose();
      concrete.dispose();
      paving.dispose();
      timber.dispose();
      grass.dispose();
    },
  };
}
