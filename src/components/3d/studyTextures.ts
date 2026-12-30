import * as THREE from "three";

export interface StudyTextures {
  oakWood: THREE.CanvasTexture;
  laptopScreen: THREE.CanvasTexture;
  laptopKeyboard: THREE.CanvasTexture;
  rug: THREE.CanvasTexture;
  notebookPage: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function toTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Lightweight procedural CanvasTextures for the cozy modern study desk scene. */
export function createStudyTextures(): StudyTextures {
  // 1. Warm oak wood grain
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = "#c89f72";
  wctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shift = Math.sin(y * 0.08) * 8 + ((y * 13) % 9) - 4;
    wctx.fillStyle = `rgb(${Math.floor(194 + shift)}, ${Math.floor(152 + shift * 0.8)}, ${Math.floor(108 + shift * 0.6)})`;
    wctx.fillRect(0, y, 256, 3);
  }
  const oakWood = toTex(wc, 2, 1);

  // 2. Crisp glowing CampusCure UI on the 3D laptop display
  const [sc, sctx] = makeCanvas(512, 320);
  const bg = sctx.createLinearGradient(0, 0, 512, 320);
  bg.addColorStop(0, "#07182b");
  bg.addColorStop(1, "#0d2b4e");
  sctx.fillStyle = bg;
  sctx.fillRect(0, 0, 512, 320);

  // Sidebar
  sctx.fillStyle = "rgba(255,255,255,0.06)";
  sctx.fillRect(0, 0, 108, 320);
  sctx.fillStyle = "#22d3ee";
  sctx.beginPath();
  sctx.arc(24, 28, 10, 0, Math.PI * 2);
  sctx.fill();
  sctx.fillStyle = "#ffffff";
  sctx.font = "bold 13px sans-serif";
  sctx.fillText("CampusCure", 40, 32);

  // Sidebar nav bars
  for (let i = 0; i < 5; i++) {
    sctx.fillStyle = i === 0 ? "rgba(34,211,238,0.28)" : "rgba(255,255,255,0.12)";
    sctx.fillRect(14, 62 + i * 32, 80, 18);
  }

  // Main stat cards
  const cards = [
    { x: 128, c: "#22d3ee", val: "94%" },
    { x: 256, c: "#3b82f6", val: "12" },
    { x: 384, c: "#14b8a6", val: "3" },
  ];
  cards.forEach((card) => {
    sctx.fillStyle = "rgba(255,255,255,0.08)";
    sctx.fillRect(card.x, 24, 108, 68);
    sctx.fillStyle = card.c;
    sctx.fillRect(card.x, 24, 108, 4);
    sctx.fillStyle = "#e2e8f0";
    sctx.font = "bold 24px sans-serif";
    sctx.fillText(card.val, card.x + 14, 66);
  });

  // Main content chart panel
  sctx.fillStyle = "rgba(255,255,255,0.06)";
  sctx.fillRect(128, 110, 364, 116);
  const bars = [48, 66, 52, 82, 74, 92, 68];
  bars.forEach((bh, i) => {
    const barGrad = sctx.createLinearGradient(0, 210 - bh, 0, 210);
    barGrad.addColorStop(0, "#22d3ee");
    barGrad.addColorStop(1, "#2563eb");
    sctx.fillStyle = barGrad;
    sctx.fillRect(152 + i * 46, 210 - bh, 26, bh);
  });

  // Bottom activity rows
  for (let i = 0; i < 2; i++) {
    sctx.fillStyle = "rgba(255,255,255,0.06)";
    sctx.fillRect(128, 242 + i * 32, 364, 24);
    sctx.fillStyle = i === 0 ? "#34d399" : "#38bdf8";
    sctx.beginPath();
    sctx.arc(144, 254 + i * 32, 4, 0, Math.PI * 2);
    sctx.fill();
  }
  const laptopScreen = toTex(sc, 1, 1);

  // 3. Laptop keyboard deck
  const [kc, kctx] = makeCanvas(256, 128);
  kctx.fillStyle = "#cbd5e1";
  kctx.fillRect(0, 0, 256, 128);
  kctx.fillStyle = "#334155";
  kctx.fillRect(14, 10, 228, 70);
  kctx.fillStyle = "#475569";
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 13; col++) {
      kctx.fillRect(18 + col * 17, 14 + r * 13, 13, 10);
    }
  }
  // Trackpad
  kctx.fillStyle = "#94a3b8";
  kctx.fillRect(88, 88, 80, 32);
  const laptopKeyboard = toTex(kc, 1, 1);

  // 4. Subtle geometric study rug
  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = "#dbe4ee";
  rctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = "#b8cadc";
  rctx.beginPath();
  rctx.moveTo(0, 0);
  rctx.lineTo(128, 0);
  rctx.lineTo(0, 128);
  rctx.closePath();
  rctx.fill();
  rctx.fillStyle = "#c9d6e3";
  rctx.beginPath();
  rctx.moveTo(256, 256);
  rctx.lineTo(128, 256);
  rctx.lineTo(256, 128);
  rctx.closePath();
  rctx.fill();
  rctx.strokeStyle = "#94a3b8";
  rctx.lineWidth = 3;
  rctx.strokeRect(10, 10, 236, 236);
  const rug = toTex(rc, 1, 1);

  // 5. Lined open notebook page
  const [nc, nctx] = makeCanvas(128, 128);
  nctx.fillStyle = "#faf8f4";
  nctx.fillRect(0, 0, 128, 128);
  nctx.strokeStyle = "#cbd5e1";
  nctx.lineWidth = 1;
  for (let y = 16; y < 120; y += 12) {
    nctx.beginPath();
    nctx.moveTo(10, y);
    nctx.lineTo(118, y);
    nctx.stroke();
  }
  nctx.fillStyle = "#64748b";
  for (let i = 0; i < 5; i++) {
    nctx.fillRect(14, 19 + i * 12, 48 + ((i * 19) % 36), 3);
  }
  const notebookPage = toTex(nc, 1, 1);

  return {
    oakWood,
    laptopScreen,
    laptopKeyboard,
    rug,
    notebookPage,
    dispose: () => {
      oakWood.dispose();
      laptopScreen.dispose();
      laptopKeyboard.dispose();
      rug.dispose();
      notebookPage.dispose();
    },
  };
}
