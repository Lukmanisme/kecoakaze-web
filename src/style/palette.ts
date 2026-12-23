import * as THREE from 'three';

export const Palette = {
  Ink: 0x2a2d32,
  ShadowCool: 0x9aa9c8,
  ShadowWarm: 0xb39a9a,

  SkyZenith: 0x5cbdbd,
  SkyHorizon: 0xa3e2d3,
  Cream: 0xede6d3,
  WarmGrey: 0xc9c2b2,
  Concrete: 0xa9ada5,
  Sage: 0x9db5a1,
  Mint: 0x86cdb5,
  Teal: 0x4fa7a3,
  Slate: 0x6c7e86,
  SlateDark: 0x4c5a61,

  Red: 0xb9463f,
  Brick: 0xc46f5c,
  Orange: 0xe89b3c,
  Mustard: 0xe2c25b,
  SkyBlue: 0x7fb6d9,
  Navy: 0x394a6b,
  Wood: 0xa9774f,
  WoodDark: 0x75513a,
  Rattan: 0xd1a867,
  Steel: 0xb9c3c6,
  White: 0xf4f1e8,
  Skin: 0xf2cdb0,
  Hair: 0x3a2f33,
  Roach: 0x4a2415,
  RoachDark: 0x2e150c,
  RoachTrim: 0xf2cf6b,
} as const;

let sharedGradientMap: THREE.DataTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  const colors = new Uint8Array([
    130, 130, 145, 255,
    210, 210, 215, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export function createToonMaterial(
  color: number,
  options: {
    map?: THREE.Texture;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: options.map ? 0xffffff : color,
    gradientMap: getToonGradientMap(),
    map: options.map,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 1,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
}

const inkLineMaterial = new THREE.LineBasicMaterial({
  color: Palette.Ink,
  transparent: true,
  opacity: 0.42,
});

export function attachInkEdges(mesh: THREE.Mesh, thresholdAngle = 28): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, inkLineMaterial);
  line.raycast = () => {};
  mesh.add(line);
}

export function createTileTexture(
  gridCount: number,
  colorA: string,
  colorB: string,
  groutColor: string,
  checker: boolean,
  repeatX = 1,
  repeatY = 1,
  groutWidth = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cell = size / gridCount;

  for (let y = 0; y < gridCount; y++) {
    for (let x = 0; x < gridCount; x++) {
      ctx.fillStyle = checker && (x + y) % 2 === 1 ? colorB : colorA;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  ctx.strokeStyle = groutColor;
  ctx.lineWidth = groutWidth;
  for (let i = 0; i <= gridCount; i++) {
    const p = i * cell;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#C08A5E';
  ctx.fillRect(0, 0, size, size);

  const planks = 4;
  const plankH = size / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#C08A5E' : '#B37D52';
    ctx.fillRect(0, i * plankH, size, plankH);

    ctx.strokeStyle = '#8E6142';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, i * plankH);
    ctx.lineTo(size, i * plankH);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(117, 81, 58, 0.35)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 3; g++) {
      const y = i * plankH + (g + 0.6) * (plankH / 3.5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y - 3, size * 0.7, y + 3, size, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPronotumTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Koko Indo (Periplaneta australasiae): pronotum mahoni gelap merah
  // kehitaman. Lis kuningnya dibuat sebagai geometri trim di kokoModel
  // supaya tepinya bersih mengikuti siluet perisai.
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#6b3520');
  grad.addColorStop(0.42, '#4a2415');
  grad.addColorStop(0.72, '#371a0f');
  grad.addColorStop(1, '#2a120a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Mottling chitin sangat halus, deterministik supaya tekstur stabil.
  for (let i = 0; i < 260; i++) {
    const x = ((i * 73) % size) + ((i * 19) % 13) * 0.35;
    const y = ((i * 111) % size) + ((i * 7) % 11) * 0.3;
    const r = 1 + ((i * 13) % 5) * 0.45;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 183, 112, 0.055)' : 'rgba(12, 5, 3, 0.09)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r, (i % 9) * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Sayap tegmina Koko Indo: kastanye gelap merah kehitaman dengan urat
  // memanjang halus. Garis kuning tepi luar dibuat sebagai geometri trim
  // di kokoModel supaya mengikuti lengkung sayap dan ikut membuka.
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#5d2d1a');
  grad.addColorStop(0.45, '#482214');
  grad.addColorStop(1, '#33170d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 1; i <= 9; i++) {
    const spread = i / 10;
    ctx.strokeStyle = 'rgba(18, 7, 4, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.quadraticCurveTo(size * (0.14 + spread * 0.72), size * 0.52, size * spread, size);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 190, 120, 0.07)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + 2, 0);
    ctx.quadraticCurveTo(size * (0.14 + spread * 0.72) + 2, size * 0.52, size * spread + 2, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createDasterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4FA7A3';
  ctx.fillRect(0, 0, size, size);

  // Motif kelopak sederhana khas daster rumah Indonesia
  const spots = [
    [45, 50],
    [135, 38],
    [215, 70],
    [85, 130],
    [185, 150],
    [40, 210],
    [130, 215],
    [220, 225],
  ];
  for (const [cx, cy] of spots) {
    ctx.fillStyle = '#EDE6D3';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#E89B3C';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
