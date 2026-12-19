import * as THREE from 'three';
import { WORLD_SCALE as S } from '../types';
import { addBox, addCyl, addSph } from './kitchenProps';
import { ProceduralTextures } from '../graphics/ProceduralTextures';

// ---------------------------------------------------------------------------
// Detail pack Bab 02 (visual-only): clutter storytelling kamar gamer.
// Semua collider:false / tanpa ctx, tidak mengubah gameplay, target sabotase,
// hiding spots, spawn, atau AI. Koordinat absolut ruangan dalam meter
// (x: -4..4, z: -3.25..3.25, meja gaming di dinding +Z z~=2.65, top y=0.76,
// kasur di kiri x~=-2.75, lantai y=0). Props ditempel dinding/meja/pinggir
// lantai supaya tidak menghalangi jalur gerak utama.
// ---------------------------------------------------------------------------

function canvasTexture(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function posterTexture(
  title: string,
  sub: string,
  bg: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  return canvasTexture(512, 640, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#0b0e1c');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // garis diagonal dekoratif
    g.globalAlpha = 0.16;
    g.strokeStyle = accent;
    g.lineWidth = 10;
    for (let i = -4; i < 10; i++) {
      g.beginPath();
      g.moveTo(i * 90, h);
      g.lineTo(i * 90 + 220, 0);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = accent;
    g.lineWidth = 8;
    g.strokeRect(22, 22, w - 44, h - 44);
    // ikon petir
    g.fillStyle = accent;
    g.beginPath();
    g.moveTo(w / 2 + 34, 92);
    g.lineTo(w / 2 - 52, 252);
    g.lineTo(w / 2 - 4, 252);
    g.lineTo(w / 2 - 40, 372);
    g.lineTo(w / 2 + 62, 216);
    g.lineTo(w / 2 + 10, 216);
    g.closePath();
    g.fill();
    g.textAlign = 'center';
    g.fillStyle = fg;
    const words = title.split(' ');
    g.font = '900 82px system-ui, sans-serif';
    if (words.length > 1) {
      g.fillText(words[0], w / 2, 478);
      g.fillText(words.slice(1).join(' '), w / 2, 562);
    } else {
      g.fillText(title, w / 2, 520);
    }
    g.font = '700 34px system-ui, sans-serif';
    g.fillStyle = accent;
    g.fillText(sub, w / 2, h - 52);
  });
}

function jadwalTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 640, (g, w, h) => {
    g.fillStyle = '#171b2e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff3b6b';
    g.fillRect(0, 0, w, 104);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '900 56px system-ui, sans-serif';
    g.fillText('● LIVE STREAM', w / 2, 70);
    g.font = '800 40px system-ui, sans-serif';
    const rows: Array<[string, string]> = [
      ['SENIN', 'PUSH RANK'],
      ['RABU', 'MABAR SUBS'],
      ['JUMAT', 'HORROR NIGHT'],
      ['SABTU', 'TURNAMEN RT'],
      ['MINGGU', 'TIDUR (BOHONG)'],
    ];
    rows.forEach(([hari, acara], i) => {
      const y = 188 + i * 88;
      g.fillStyle = i % 2 ? '#1f2440' : '#1a1f38';
      g.fillRect(28, y - 46, w - 56, 72);
      g.textAlign = 'left';
      g.fillStyle = '#59e0ba';
      g.fillText(hari, 48, y + 4);
      g.textAlign = 'right';
      g.fillStyle = '#f4f1e6';
      g.fillText(acara, w - 48, y + 4);
    });
    g.textAlign = 'center';
    g.fillStyle = '#ffbf52';
    g.font = '700 32px system-ui, sans-serif';
    g.fillText('MULAI 20.00 WIB · JANGAN TELAT!', w / 2, h - 34);
  });
}

function labelTexture(
  title: string,
  sub: string,
  bg: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  return canvasTexture(512, 320, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 36);
    g.fillRect(0, h - 36, w, 36);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(14, 52, w - 28, h - 104);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.font = '900 72px system-ui, sans-serif';
    g.fillText(title, w / 2, 178);
    g.font = '700 36px system-ui, sans-serif';
    g.fillStyle = accent;
    g.fillText(sub, w / 2, 244);
  });
}

function kardusTexture(title: string, sub: string, stripe: string): THREE.CanvasTexture {
  return canvasTexture(512, 384, (g, w, h) => {
    g.fillStyle = '#bd9663';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.16;
    g.fillStyle = '#8a6a3e';
    for (let i = 0; i < 40; i++) g.fillRect((i * 71) % w, (i * 113) % h, 46, 5);
    g.globalAlpha = 1;
    // lakban tengah
    g.fillStyle = 'rgba(230,220,190,0.55)';
    g.fillRect(w / 2 - 34, 0, 68, h);
    g.fillStyle = stripe;
    g.fillRect(0, 44, w, 96);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '900 58px system-ui, sans-serif';
    g.fillText(title, w / 2, 110);
    g.fillStyle = '#5a3d1e';
    g.font = '800 40px system-ui, sans-serif';
    g.fillText(sub, w / 2, 216);
    g.font = '700 32px system-ui, sans-serif';
    g.fillText('FRAGILE · JANGAN DIBANTING ↑↑', w / 2, 320);
  });
}

function karpetTexture(): THREE.CanvasTexture {
  return canvasTexture(640, 480, (g, w, h) => {
    g.fillStyle = '#1b1f33';
    g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#ff3b6b');
    grad.addColorStop(0.5, '#7c4dff');
    grad.addColorStop(1, '#22d3ee');
    g.strokeStyle = grad;
    g.lineWidth = 16;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.lineWidth = 5;
    g.strokeRect(52, 52, w - 104, h - 104);
    // pola segitiga sudut
    g.fillStyle = '#2a3050';
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 6; j++) {
        if ((i + j) % 2) continue;
        const x = 84 + i * 62;
        const y = 84 + j * 56;
        g.beginPath();
        g.moveTo(x, y + 22);
        g.lineTo(x + 22, y - 14);
        g.lineTo(x + 44, y + 22);
        g.closePath();
        g.fill();
      }
    }
    g.fillStyle = 'rgba(244,241,230,0.92)';
    g.textAlign = 'center';
    g.font = '900 92px system-ui, sans-serif';
    g.fillText('GGWP', w / 2, h / 2 + 32);
  });
}

const softShadowTex = (): THREE.CanvasTexture =>
  canvasTexture(256, 256, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(5,6,14,0.9)');
    grad.addColorStop(0.65, 'rgba(5,6,14,0.45)');
    grad.addColorStop(1, 'rgba(5,6,14,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });

function contactShadow(
  root: THREE.Group,
  name: string,
  x: number,
  z: number,
  wM: number,
  dM: number,
  opacity: number,
  tex: THREE.Texture
): void {
  const geo = new THREE.PlaneGeometry(wM * S, dM * S);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false })
  );
  mesh.name = name;
  mesh.position.set(x * S, 0.004 * S, z * S);
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  root.add(mesh);
}

/** Plane dekoratif di dinding; yawDeg: 180 = menghadap -Z (dinding +Z), -90 = menghadap -X (dinding +X). */
function wallPlane(
  root: THREE.Group,
  name: string,
  centerM: [number, number, number],
  wM: number,
  hM: number,
  mat: THREE.Material,
  yawDeg: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM * S, hM * S), mat);
  mesh.name = name;
  mesh.position.set(centerM[0] * S, centerM[1] * S, centerM[2] * S);
  mesh.rotation.y = THREE.MathUtils.degToRad(yawDeg);
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  root.add(mesh);
  return mesh;
}

function floorPlane(
  root: THREE.Group,
  name: string,
  x: number,
  z: number,
  wM: number,
  dM: number,
  mat: THREE.Material,
  yM = 0.006
): void {
  const geo = new THREE.PlaneGeometry(wM * S, dM * S);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x * S, yM * S, z * S);
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  root.add(mesh);
}

function cable(
  root: THREE.Group,
  name: string,
  pointsM: Array<[number, number, number]>,
  radiusM: number,
  mat: THREE.Material
): void {
  const pts = pointsM.map(([x, y, z]) => new THREE.Vector3(x * S, y * S, z * S));
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 40, radiusM * S, 6, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  root.add(mesh);
}

export function buildGamerDetailPack(textures: ProceduralTextures): THREE.Group {
  const root = new THREE.Group();
  root.name = 'DetailPack_Bab02';
  const shadowTex = softShadowTex();
  const noCol = { collider: false, castShadow: false } as const;

  const darkMat = textures.createPlasticMaterial({ colorHex: 0x1a1d26, roughness: 0.5 });
  const metalMat = textures.createMetalMaterial({ variant: 'stainless', colorHex: 0x8690a3 });
  const woodMat = textures.createWoodMaterial({
    key: 'gamer_walnut',
    baseHex: '#5A3E2E',
    altHex: '#4E3527',
    grainHex: '#2E1D14',
    planks: 3,
    roughness: 0.74,
  });
  const cableMat = textures.createMatteMaterial(0x11131c, { roughness: 0.7 });
  const cableYellowMat = textures.createMatteMaterial(0xd9a441, { roughness: 0.65 });
  const whiteMat = textures.createMatteMaterial(0xf2efe4, { roughness: 0.85 });

  // --- Contact shadow / AO palsu tipis di kaki furnitur -------------------
  contactShadow(root, 'AO_MejaGaming', 1.0, 2.72, 3.0, 1.15, 0.4, shadowTex);
  contactShadow(root, 'AO_Kasur', -2.75, 1.35, 1.95, 2.45, 0.38, shadowTex);
  contactShadow(root, 'AO_KardusKiri', -3.3, -0.78, 1.0, 0.9, 0.36, shadowTex);
  contactShadow(root, 'AO_KardusKanan', 3.42, 2.68, 1.0, 0.95, 0.38, shadowTex);

  // --- Karpet gaming di bawah kursi + keset depan pintu -------------------
  floorPlane(root, 'Karpet_GGWP', 1.0, 1.5, 2.7, 2.0,
    new THREE.MeshStandardMaterial({ map: karpetTexture(), roughness: 0.95 }));
  floorPlane(root, 'Keset_Pintu', -1.15, -2.88, 0.95, 0.5,
    new THREE.MeshStandardMaterial({
      map: labelTexture('AWAS KECOA!', 'LEPAS SANDAL DULU', '#24304d', '#f4f1e6', '#ffbf52'),
      roughness: 0.95,
    }));

  // --- Poster dinding belakang (di atas meja & kasur) ---------------------
  const posterMat = (tex: THREE.Texture) =>
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  wallPlane(root, 'Poster_PushRank', [-0.55, 1.92, 3.235], 0.72, 0.9,
    posterMat(posterTexture('PUSH RANK!', 'DARI BRONZE KE MYTHIC', '#2b1055', '#ffffff', '#ffbf52')), 180);
  wallPlane(root, 'Poster_GGWP', [2.95, 1.82, 3.235], 0.72, 0.9,
    posterMat(posterTexture('GGWP', 'GOOD GAME WELL PLAYED', '#062b3a', '#ffffff', '#22d3ee')), 180);
  wallPlane(root, 'Poster_NoLag', [-2.75, 1.95, 3.235], 0.78, 0.98,
    posterMat(posterTexture('NO LAG', 'NO LIFE · PING 12MS', '#3a0a24', '#ffffff', '#ff3b6b')), 180);
  // Jadwal stream di dinding kanan
  wallPlane(root, 'Poster_JadwalStream', [3.985, 1.78, 0.7], 0.78, 0.98,
    posterMat(jadwalTexture()), -90);
  wallPlane(root, 'Poster_Speedrun', [3.985, 1.72, -1.15], 0.66, 0.84,
    posterMat(posterTexture('SPEEDRUN', 'PB 12:47 · GAS TERUS', '#0d2b16', '#ffffff', '#52ff9b')), -90);

  // Sticky notes kecil di dinding belakang dekat monitor
  const stickyColors = [0xffd93b, 0xff8fab, 0x7bf1d3, 0xffb35c];
  stickyColors.forEach((c, i) => {
    wallPlane(root, `StickyNote_${i}`, [0.12 + (i % 2) * 0.17, 1.62 - Math.floor(i / 2) * 0.18, 3.24],
      0.14, 0.14, textures.createMatteMaterial(c, { roughness: 0.9 }), 180);
  });

  // Jam dinding
  addCyl(root, 'JamDinding', [1.55, 2.32, 3.2], 0.34, 0.04, whiteMat, undefined,
    { ...noCol, eulerDeg: [90, 0, 0], segments: 24 });
  addBox(root, 'JamJarumJam', [1.55, 2.36, 3.17], [0.02, 0.09, 0.01], darkMat, undefined, noCol);
  addBox(root, 'JamJarumMenit', [1.6, 2.32, 3.17], [0.11, 0.015, 0.01], darkMat, undefined, noCol);

  // --- LED strip emissive (tanpa lampu dinamis) ---------------------------
  const ledStrip = (name: string, center: [number, number, number], size: [number, number, number], color: number) => {
    const mat = textures.createMatteMaterial(color, {
      emissive: color,
      emissiveIntensity: 1.6,
      roughness: 0.3,
    });
    addBox(root, name, center, size, mat, undefined, noCol);
  };
  ledStrip('LED_DindingBelakang', [0, 2.66, 3.22], [7.7, 0.035, 0.035], 0x7c4dff);
  ledStrip('LED_DindingKanan', [3.96, 2.66, 0], [0.035, 0.035, 6.2], 0x22d3ee);
  ledStrip('LED_DindingKiri', [-3.96, 2.66, 0], [0.035, 0.035, 6.2], 0xff3b6b);
  ledStrip('LED_KolongMeja', [1.0, 0.68, 3.06], [2.5, 0.025, 0.025], 0x5b6cff);

  // --- Rak dinding kanan: game case, buku, trofi --------------------------
  addBox(root, 'RakKanan', [3.8, 1.28, 0.7], [0.34, 0.04, 1.5], woodMat, undefined, noCol);
  const caseColors = [0xc93b4b, 0x2c6fd6, 0x2fbf71, 0xf2c94c, 0x7c4dff, 0xff8c42, 0x22b8cf];
  caseColors.forEach((c, i) => {
    addBox(root, `GameCase_${i}`, [3.8, 1.44, 0.18 + i * 0.085], [0.2, 0.28, 0.035],
      textures.createPlasticMaterial({ colorHex: c, roughness: 0.45 }), undefined,
      { ...noCol, eulerDeg: [0, 0, i === 6 ? -10 : 0] });
  });
  // Trofi turnamen RT
  const goldMat = textures.createMetalMaterial({ variant: 'powder', colorHex: 0xd9a441, roughness: 0.35 });
  addCyl(root, 'Trofi_Kaki', [3.8, 1.33, 1.18], 0.13, 0.04, goldMat, undefined, noCol);
  addCyl(root, 'Trofi_Batang', [3.8, 1.42, 1.18], 0.045, 0.14, goldMat, undefined, noCol);
  addCyl(root, 'Trofi_Piala', [3.8, 1.58, 1.18], 0.17, 0.18, goldMat, undefined,
    { ...noCol, topDiameterM: 0.2, segments: 18 });

  // --- Kardus berlabel sudut kanan ----------------------------------------
  const kardus = (
    name: string,
    center: [number, number, number],
    size: [number, number, number],
    tex: THREE.Texture,
    yawDeg = 0
  ) => {
    const side = textures.createMatteMaterial(0xa88255, { roughness: 0.9 });
    const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size[0] * S, size[1] * S, size[2] * S),
      [side, side, side, side, side, front] // muka -Z berlabel (menghadap ruangan)
    );
    mesh.name = name;
    mesh.position.set(center[0] * S, center[1] * S, center[2] * S);
    mesh.rotation.y = THREE.MathUtils.degToRad(yawDeg);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    root.add(mesh);
  };
  kardus('Kardus_Keyboard', [3.42, 0.26, 2.72], [0.72, 0.52, 0.62],
    kardusTexture('KEYBOARD RGB', 'MECHANICAL · HOT SWAP', '#7c4dff'));
  kardus('Kardus_Monitor', [3.48, 0.72, 2.78], [0.58, 0.4, 0.5],
    kardusTexture('MONITOR 24"', '144HZ · 1MS', '#0e7c86'), -8);
  kardus('Kardus_Mie', [3.5, 0.22, -2.68], [0.66, 0.44, 0.56],
    kardusTexture('MIE INSTAN', 'STOK BEGADANG 40 PCS', '#c93b4b'), 12);
  kardus('Kardus_Kerupuk', [2.78, 0.18, -2.82], [0.52, 0.36, 0.46],
    kardusTexture('KERUPUK', 'TEMAN PUSH RANK', '#e07b2a'), -6);

  // --- Kabel berantakan (TubeGeometry) ------------------------------------
  cable(root, 'Kabel_PC_Ke_Strip',
    [[1.98, 0.92, 2.9], [2.15, 0.55, 3.02], [1.95, 0.18, 3.05], [1.62, 0.05, 2.97], [1.45, 0.05, 2.95]],
    0.016, cableMat);
  cable(root, 'Kabel_Lantai_Melingkar',
    [[2.45, 0.03, 2.35], [2.78, 0.03, 2.05], [2.6, 0.03, 1.72], [2.28, 0.03, 1.85], [2.42, 0.03, 2.18]],
    0.014, cableYellowMat);
  cable(root, 'Kabel_Charger_Kasur',
    [[-1.85, 0.06, 2.6], [-2.05, 0.04, 2.2], [-1.9, 0.04, 1.85], [-2.15, 0.35, 1.6], [-2.35, 0.55, 1.5]],
    0.011, cableMat);
  cable(root, 'Kabel_Headset_Meja',
    [[0.42, 1.02, 2.82], [0.55, 0.82, 2.68], [0.72, 0.78, 2.6], [0.9, 0.78, 2.66]],
    0.009, cableMat);

  // --- Detail meja: kaleng, botol, mie cup, figurine, headset -------------
  const deskTopY = 0.76;
  const kaleng = (name: string, x: number, z: number, tex: THREE.Texture, baseY = deskTopY) => {
    const side = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.35 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * S, 0.042 * S, 0.15 * S, 20), side);
    mesh.name = name;
    mesh.position.set(x * S, (baseY + 0.075) * S, z * S);
    mesh.rotation.y = Math.PI;
    mesh.castShadow = true;
    mesh.raycast = () => {};
    root.add(mesh);
    addCyl(root, `${name}_Rim`, [x, baseY + 0.152, z], 0.078, 0.01, metalMat, undefined,
      { ...noCol, segments: 20 });
  };
  kaleng('Kaleng_Energi_2', 0.16, 2.8,
    labelTexture('VOLTZ!', 'ENERGI 200%', '#0d3b2e', '#ffffff', '#52ff9b'));
  kaleng('Kaleng_Kopi', 1.66, 2.82,
    labelTexture('KOPI GG', 'KOPI SUSU BEGADANG', '#3a2415', '#ffffff', '#ffbf52'));
  // kaleng jatuh di lantai dekat meja
  const fallen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042 * S, 0.042 * S, 0.15 * S, 16),
    new THREE.MeshStandardMaterial({
      map: labelTexture('VOLTZ!', 'ENERGI 200%', '#0d3b2e', '#ffffff', '#52ff9b'),
      roughness: 0.4,
      metalness: 0.3,
    })
  );
  fallen.name = 'Kaleng_Jatuh';
  fallen.position.set(2.62 * S, 0.045 * S, 1.35 * S);
  fallen.rotation.set(Math.PI / 2, 0, 0.7);
  fallen.castShadow = true;
  fallen.raycast = () => {};
  root.add(fallen);

  // Botol air mineral di meja
  addCyl(root, 'BotolAir', [1.82, deskTopY + 0.11, 2.9], 0.075, 0.22,
    textures.createMatteMaterial(0x9fd8ef, { transparent: true, opacity: 0.55, roughness: 0.15 }),
    undefined, { ...noCol, segments: 16 });
  wallPlane(root, 'BotolAir_Label', [1.82, deskTopY + 0.11, 2.86], 0.07, 0.09,
    posterMat(labelTexture('AIR', 'MINERAL', '#e8f6ff', '#14507a', '#22b8cf')), 180);
  addCyl(root, 'BotolAir_Tutup', [1.82, deskTopY + 0.235, 2.9], 0.035, 0.03,
    textures.createPlasticMaterial({ colorHex: 0x2c6fd6, roughness: 0.4 }), undefined, noCol);

  // Mie cup di meja kiri
  addCyl(root, 'MieCup', [-0.3, deskTopY + 0.055, 2.42], 0.11, 0.11, whiteMat, undefined,
    { ...noCol, topDiameterM: 0.13, segments: 18 });
  wallPlane(root, 'MieCup_Label', [-0.3, deskTopY + 0.055, 2.355], 0.1, 0.07,
    posterMat(labelTexture('MIE CUP', 'RASA AYAM BAWANG', '#fff3d6', '#8a4b12', '#e07b2a')), 180);

  // Figurine robot kecil di meja
  const figMat = textures.createPlasticMaterial({ colorHex: 0x7c4dff, roughness: 0.4 });
  addBox(root, 'Figurine_Badan', [0.34, deskTopY + 0.07, 2.84], [0.09, 0.11, 0.07], figMat, undefined, noCol);
  addBox(root, 'Figurine_Kepala', [0.34, deskTopY + 0.16, 2.84], [0.1, 0.08, 0.08], figMat, undefined, noCol);
  const eyeMat = textures.createMatteMaterial(0x52ff9b, {
    emissive: 0x52ff9b, emissiveIntensity: 1.8, roughness: 0.3,
  });
  addBox(root, 'Figurine_Mata', [0.34, deskTopY + 0.165, 2.795], [0.06, 0.018, 0.01], eyeMat, undefined, noCol);
  addCyl(root, 'Figurine_Antena', [0.34, deskTopY + 0.23, 2.84], 0.012, 0.07, metalMat, undefined, noCol);
  addSph(root, 'Figurine_AntenaBola', [0.34, deskTopY + 0.275, 2.84], [0.035, 0.035, 0.035],
    textures.createPlasticMaterial({ colorHex: 0xff3b6b, roughness: 0.4 }));

  // Stand headset + headset di meja
  addCyl(root, 'HeadsetStand_Tiang', [0.5, deskTopY + 0.14, 2.86], 0.025, 0.28, darkMat, undefined, noCol);
  addCyl(root, 'HeadsetStand_Alas', [0.5, deskTopY + 0.012, 2.86], 0.13, 0.02, darkMat, undefined, noCol);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.085 * S, 0.014 * S, 8, 20, Math.PI),
    textures.createPlasticMaterial({ colorHex: 0x23283d, roughness: 0.45 })
  );
  band.name = 'Headset_Bando';
  band.position.set(0.5 * S, (deskTopY + 0.27) * S, 2.86 * S);
  band.castShadow = true;
  band.raycast = () => {};
  root.add(band);
  for (const dx of [-0.085, 0.085]) {
    addCyl(root, 'Headset_Earcup', [0.5 + dx, deskTopY + 0.25, 2.86], 0.075, 0.04, darkMat, undefined,
      { ...noCol, eulerDeg: [0, 0, 90], segments: 16 });
  }

  // Stiker di kaca PC + bezel monitor
  wallPlane(root, 'StikerPC_RGB', [1.832, deskTopY + 0.42, 2.5], 0.16, 0.1,
    posterMat(labelTexture('RGB ON', 'FPS +100', '#171b2e', '#ffffff', '#ff3b6b')), -90);
  wallPlane(root, 'StikerPC_Petir', [1.832, deskTopY + 0.24, 2.78], 0.13, 0.09,
    posterMat(labelTexture('GG', 'NO TOXIC', '#171b2e', '#ffffff', '#22d3ee')), -90);
  wallPlane(root, 'StikerMonitor', [0.42, deskTopY + 0.2, 2.775], 0.14, 0.07,
    posterMat(labelTexture('144HZ', 'ANTI LAG', '#171b2e', '#ffffff', '#52ff9b')), 180);

  // --- Detail kasur: guling, selimut bergaris, plush ----------------------
  addCyl(root, 'Guling', [-3.32, 0.6, 1.15], 0.17, 0.85,
    textures.createMatteMaterial(0x8fa3d9, { roughness: 0.92 }), undefined,
    { ...noCol, eulerDeg: [90, 0, 0], segments: 14 });
  floorPlane(root, 'Selimut_Garis', -2.75, 0.78, 1.5, 0.5,
    new THREE.MeshStandardMaterial({
      map: labelTexture('ZZZ', '5 MENIT LAGI MA...', '#2c427a', '#dbe6ff', '#59e0ba'),
      roughness: 0.95,
    }), 0.565);
  // plush kecoa kecil di kasur (maskot!)
  const plushMat = textures.createMatteMaterial(0x8a5a33, { roughness: 0.95 });
  addSph(root, 'PlushKecoa_Badan', [-2.35, 0.62, 2.05], [0.22, 0.14, 0.3], plushMat);
  addSph(root, 'PlushKecoa_Kepala', [-2.35, 0.64, 2.24], [0.14, 0.12, 0.14], plushMat);
  cable(root, 'PlushKecoa_AntenaKiri',
    [[-2.4, 0.68, 2.3], [-2.48, 0.8, 2.42], [-2.44, 0.88, 2.52]], 0.008, plushMat);
  cable(root, 'PlushKecoa_AntenaKanan',
    [[-2.3, 0.68, 2.3], [-2.22, 0.8, 2.42], [-2.26, 0.88, 2.52]], 0.008, plushMat);

  // --- Sandal jepit dekat kasur + tempat sampah + tisu --------------------
  const sandal = (name: string, x: number, z: number, yawDeg: number, color: number) => {
    const mat = textures.createPlasticMaterial({ colorHex: color, roughness: 0.55 });
    addBox(root, `${name}_Sol`, [x, 0.018, z], [0.1, 0.025, 0.27], mat, undefined,
      { ...noCol, eulerDeg: [0, yawDeg, 0] });
    addBox(root, `${name}_Strap`, [x, 0.05, z - 0.05], [0.09, 0.02, 0.05], mat, undefined,
      { ...noCol, eulerDeg: [0, yawDeg, 0] });
  };
  sandal('SandalKiri', -1.78, 0.55, 14, 0x2c6fd6);
  sandal('SandalKanan', -1.64, 0.72, -22, 0x2c6fd6);

  addCyl(root, 'TempatSampah', [2.78, 0.19, 2.6], 0.3, 0.38,
    textures.createPlasticMaterial({ colorHex: 0x2a3050, roughness: 0.6 }), undefined,
    { ...noCol, topDiameterM: 0.34, segments: 18 });
  addSph(root, 'Tisu_1', [2.72, 0.4, 2.56], [0.09, 0.07, 0.09], whiteMat);
  addSph(root, 'Tisu_2', [2.86, 0.39, 2.66], [0.08, 0.06, 0.08], whiteMat);
  addSph(root, 'Tisu_Lantai', [2.5, 0.04, 2.28], [0.09, 0.07, 0.09], whiteMat);

  // Botol minum besar di lantai samping meja (stok begadang)
  addCyl(root, 'GalonMini', [2.62, 0.21, 3.0], 0.24, 0.42,
    textures.createMatteMaterial(0x7fc4e8, { transparent: true, opacity: 0.6, roughness: 0.2 }),
    undefined, { ...noCol, segments: 18 });
  addCyl(root, 'GalonMini_Leher', [2.62, 0.46, 3.0], 0.09, 0.09,
    textures.createMatteMaterial(0x7fc4e8, { transparent: true, opacity: 0.6, roughness: 0.2 }),
    undefined, { ...noCol, segments: 14 });

  return root;
}
