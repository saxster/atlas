// 3D scene for Fig. 20: Wave Optics & Interference Bench.
// Showcases: Airy thin-film + Plateau soap-bubble septum, revolved Fresnel lens inside a knurled brass barrel,
// live photon-splat caustic receiver, photoelastic beam, and wind-swayed silk ribbon with synced ink outlines.
import * as THREE from 'three';
import { V, part, cyl, shadeMat, studioGrid } from '@saxster/atlas/parts.js';
import {
  bevelBox,
  revolveSection,
  proceduralSurface,
  attachWind,
  createCausticReceiver,
} from '@saxster/atlas/cad_kit.js';
import * as M from './model.js';

export function buildWorld(E, params) {
  const { scene, asm, renderer } = E;
  const root = new THREE.Group();
  scene.add(root);
  studioGrid(root, { x0: -4, x1: 4, z0: -3, z1: 3, y: 0.001 });

  // Optical bench slab
  const gBench = asm('bench', root, {
    title: 'Optical Bench & Caustic Receiver',
    sub: 'Ground-slate optical table receiving refracted photon-splat caustics from the Fresnel condenser',
  });
  part(gBench, bevelBox(5.6, 0.14, 2.8, 0.02, 2), {
    pal: 'board', tone: 'lo', pos: [0, -0.075, 0], poche: false, name: 'Optical bench bed',
  });

  // 1. Thin-film soap frame + Plateau 120-deg double-bubble pair
  const gFilm = asm('film', root, {
    title: 'Soap Film & Plateau Double Bubble',
    sub: 'Airy thin-film interference colors & Laplace-Young 120° septum',
  });
  const s0 = M.stateAt(0, params);
  const frameGroup = new THREE.Group();
  frameGroup.position.set(-1.42, 0.45, -0.45);
  frameGroup.rotation.set(0, 0.28, 0);
  gFilm.add(frameGroup);
  part(frameGroup, bevelBox(0.98, 0.045, 0.055, 0.008, 1), { pal: 'ink', tone: 'mid', pos: [0, 0.35, 0], name: 'Film holder frame' });
  part(frameGroup, bevelBox(0.98, 0.045, 0.055, 0.008, 1), { pal: 'ink', tone: 'mid', pos: [0, -0.35, 0], name: 'Film holder frame' });
  part(frameGroup, bevelBox(0.045, 0.74, 0.055, 0.008, 1), { pal: 'ink', tone: 'mid', pos: [-0.47, 0, 0], name: 'Film holder frame' });
  part(frameGroup, bevelBox(0.045, 0.74, 0.055, 0.008, 1), { pal: 'ink', tone: 'mid', pos: [0.47, 0, 0], name: 'Film holder frame' });
  const filmMat = shadeMat('paper', { opacity: 0.78 }).clone();
  const filmMesh = part(frameGroup, new THREE.BoxGeometry(0.89, 0.65, 0.018), {
    mat: filmMat, tone: 'lit', pos: [0, 0, 0], name: 'Thin soap film',
  });
  filmMesh.userData._ownMat = true;
  const bMat1 = shadeMat('blue', { opacity: 0.56 }).clone();
  const b1 = part(gFilm, new THREE.SphereGeometry(s0.bubble.r1, 28, 20), {
    mat: bMat1, tone: 'hi', pos: [-1.38 - 0.5 * s0.bubble.dPlateau, s0.bubble.r1 * 0.72, 0.52], name: 'Primary bubble',
  });
  b1.userData._ownMat = true;
  const bMat2 = shadeMat('blue', { opacity: 0.56 }).clone();
  const b2 = part(gFilm, new THREE.SphereGeometry(s0.bubble.r2, 24, 18), {
    mat: bMat2, tone: 'hi', pos: [-1.38 + 0.5 * s0.bubble.dPlateau, s0.bubble.r2 * 0.72, 0.52], name: 'Secondary bubble',
  });
  b2.userData._ownMat = true;

  // 2. Revolved Fresnel condenser inside hollow knurled brass mount + live caustic receiver
  const gLens = asm('lens', root, {
    title: 'Fresnel Condenser & Table Caustic',
    sub: '6-zone stepped Fresnel lens in a knurled brass barrel focusing photon-splat caustics',
  });
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0, 0.85, 0);
  lensGroup.rotation.z = -Math.PI / 2; // Orient optical axis (+x) vertically downward (-y) toward the bench
  gLens.add(lensGroup);

  const lensBuilt = revolveSection(lensGroup, {
    axis: 'x',
    maxAngle: Math.PI * 1.5,
    segs: 36,
    profile: s0.lens.profile,
    pal: 'blue',
    tone: 'hi',
    opacity: 0.58,
    poche: false,
    sheet: false,
    name: 'Stepped Fresnel lens',
  });
  const barrel = revolveSection(lensGroup, {
    axis: 'x',
    maxAngle: Math.PI * 1.5,
    segs: 36,
    outer: [[-0.08, 0.70], [0.08, 0.70]],
    inner: [[-0.08, 0.62], [0.08, 0.62]],
    pal: 'ochre',
    tone: 'hi',
    poche: true,
    sheet: false,
    name: 'Knurled brass barrel mount',
  });
  barrel.mesh.material = proceduralSurface(barrel.mesh.material, 'knurl', {
    scale: 14, strength: 0.45, bump: 0.34,
  });
  barrel.mesh.userData._ownMat = true;

  // Support post for Fresnel barrel
  part(gLens, cyl(0.045, 0.85, 16), {
    pal: 'dark', tone: 'mid', pos: [0, 0.425, -0.78], name: 'Lens gantry post',
  });
  part(gLens, bevelBox(0.12, 0.08, 0.34, 0.01, 1), {
    pal: 'dark', tone: 'mid', pos: [0, 0.85, -0.62], name: 'Lens clamp arm',
  });

  const caustic = createCausticReceiver(renderer, gLens, {
    size: 2.2,
    mapSize: 256,
    grid: 140,
    y: 0.008,
    pos: [0, 0, 0],
    mode: 'lens',
    focalLength: params.focalLength ?? 1.45,
    ior: 1.5,
    aperture: 0.62,
    intensity: 1.85,
    tint: '#f2b84b',
    exposure: 2.1,
  });

  // 3. Photoelastic stress specimen between crossed polarizers
  const gStress = asm('stress', root, {
    title: 'Photoelastic Stress Specimen',
    sub: 'Birefringent acrylic beam viewed between crossed polarizers (Michel-Lévy retardance)',
  });
  const stressMat = shadeMat('paper').clone();
  const stressMesh = part(gStress, bevelBox(0.92, 0.28, 0.12, 0.015, 2), {
    mat: stressMat, tone: 'lit', pos: [1.38, 0.36, -0.42], name: 'Photoelastic beam',
  });
  stressMesh.userData._ownMat = true;
  part(gStress, bevelBox(0.04, 0.56, 0.42, 0.008, 1), {
    mat: shadeMat('ink', { opacity: 0.32 }), pos: [1.38, 0.36, -0.12], name: 'Analyzer plate',
  });
  part(gStress, bevelBox(0.04, 0.56, 0.42, 0.008, 1), {
    mat: shadeMat('ink', { opacity: 0.32 }), pos: [1.38, 0.36, -0.72], name: 'Polarizer plate',
  });

  // 4. Cantilever polarization ribbon deformed by stateless periodic wind + synced normalMat
  const gRibbon = asm('ribbon', root, {
    title: 'Wind-Swayed Polarization Ribbon',
    sub: 'Stateless periodic cantilever bend + Jacobian normal transform with locked ink silhouettes',
  });
  const ribbonGeo = new THREE.PlaneGeometry(0.26, 1.05, 4, 24);
  ribbonGeo.translate(0, 0.525, 0);
  const ribbonMat = shadeMat('red').clone();
  ribbonMat.side = THREE.DoubleSide;
  const ribbonMesh = part(gRibbon, ribbonGeo, {
    mat: ribbonMat, tone: 'hi', pos: [1.12, 0.05, 0.78], name: 'Silk polarization ribbon',
  });
  ribbonMesh.userData._ownMat = true;
  part(gRibbon, cyl(0.06, 0.08, 18), {
    pal: 'ink', tone: 'mid', pos: [1.12, 0.04, 0.78], name: 'Ribbon base stanchion',
  });
  const windCtrl = attachWind(ribbonMesh, {
    anchor: [0, 0, 0],
    axis: [0, 1, 0],
    windDir: [1, 0, 0],
    span: 1.05,
    period: 4.0,
    strength: 0.65,
    bendScale: 0.22,
    twistScale: 0.35,
    seed: 2,
  });

  function setFilmColor(mat, rgb, meanR = 0.08) {
    const mx = Math.max(0.08, rgb[0], rgb[1], rgb[2]);
    const lumScale = Math.min(1, Math.max(0, meanR / 0.08));
    const r = (rgb[0] / mx) * (0.18 + 0.78 * lumScale);
    const g = (rgb[1] / mx) * (0.18 + 0.78 * lumScale);
    const b = (rgb[2] / mx) * (0.18 + 0.78 * lumScale);
    if (mat.uniforms?.uTop) {
      mat.uniforms.uTop.value.setRGB(Math.min(1, r * 1.08 + 0.06 * lumScale), Math.min(1, g * 1.08 + 0.06 * lumScale), Math.min(1, b * 1.08 + 0.06 * lumScale));
      mat.uniforms.uLight.value.setRGB(r, g, b);
      mat.uniforms.uDark.value.setRGB(r * 0.72, g * 0.72, b * 0.72);
    }
  }

  function update(s) {
    setFilmColor(filmMat, s.film.linearRgb, s.film.meanR);
    setFilmColor(bMat1, s.film.linearRgb, s.film.meanR);
    setFilmColor(bMat2, s.film.linearRgb, s.film.meanR);
    setFilmColor(stressMat, s.stress.linearRgb, Math.max(...s.stress.linearRgb, 0.1));
    void lensBuilt;
    void b1;
    void b2;
    void filmMesh;

    const az = s.angleRad;
    caustic.update({
      focalLength: s.params.focalLength,
      ior: 1.5,
      aperture: 0.62,
      lightDir: [0.35 * Math.sin(az), -Math.cos(az * 0.4), 0.12 * Math.sin(az)],
      intensity: 1.85,
      phase: s.t * 2.0,
    });
    windCtrl.setTime(s.t);
  }

  update(s0);

  const labels = [
    { cls: 'tag', text: () => `Film d=${Math.round(s0.effThicknessNm)} nm`, anchor: () => V(-1.42, 0.90, -0.45), at: () => V(-1.42, 1.24, -0.45) },
    { cls: 'tag', text: () => `Fresnel f=${(params.focalLength ?? 1.45).toFixed(2)} m`, anchor: () => V(0, 1.02, 0), at: () => V(0, 1.45, 0) },
    { cls: 'tag', text: () => `Photoelastic Δσ`, anchor: () => V(1.38, 0.68, -0.42), at: () => V(1.38, 1.08, -0.42) },
  ];
  // Dynamic live label getters bound to latest state
  let curState = s0;
  const origUpdate = update;
  function updateAll(s) {
    curState = s;
    origUpdate(s);
  }
  labels[0].text = () => `Soap film ${Math.round(curState.effThicknessNm)} nm`;
  labels[1].text = () => `Fresnel f = ${curState.params.focalLength.toFixed(2)} m`;
  labels[2].text = () => `Stress ${curState.effStressMPa.toFixed(1)} MPa`;

  return { update: updateAll, labels, caustic };
}
