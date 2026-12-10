// Neon Garuda Pinball — the Three.js scene.
// Physics stays 2D (logical 720 x 1080); this file maps it to a tilted 3D
// table: 1 logical pixel = 0.01 world units, y down becomes +Z toward the
// camera, which sits below the table near the flippers and looks up it.

import { CFG } from './config.js';
import { GEOMETRY } from './world.js';

const DEG = Math.PI / 180;
const S = 0.01; // logical pixels to world units
const WX = (x) => (x - 360) * S;
const WZ = (y) => (y - 540) * S;

// ---------------------------------------------------------------- textures

function makePlayfieldTexture() {
  const cv = document.createElement('canvas');
  cv.width = 720;
  cv.height = 1080;
  const g = cv.getContext('2d');

  // Night sky.
  const grad = g.createLinearGradient(0, 0, 0, 1080);
  grad.addColorStop(0, '#0d1233');
  grad.addColorStop(0.55, '#0a0e2a');
  grad.addColorStop(1, '#070a20');
  g.fillStyle = grad;
  g.fillRect(0, 0, 720, 1080);

  // Stars, from a fixed little generator so the sky never changes.
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 720;
    const y = rnd() * 1080;
    const r = 0.6 + rnd() * 1.7;
    g.globalAlpha = 0.25 + rnd() * 0.6;
    g.fillStyle = rnd() > 0.85 ? '#ffe29a' : '#dfe8ff';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // A soft gold glow behind the Garuda.
  const glow = g.createRadialGradient(360, 480, 40, 360, 480, 420);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.38)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 720, 1080);

  // The Garuda: sweeping wings drawn as filled curves, gold and bright.
  g.save();
  g.translate(360, 500);
  g.fillStyle = 'rgba(255, 209, 102, 0.65)';
  g.strokeStyle = 'rgba(255, 209, 102, 1.0)';
  g.lineWidth = 4;
  // Left wing sweeping up to the top-left.
  g.beginPath();
  g.moveTo(0, 40);
  g.bezierCurveTo(-120, -40, -240, -160, -330, -320);
  g.bezierCurveTo(-220, -200, -120, -90, -40, -10);
  g.bezierCurveTo(-90, -60, -160, -140, -210, -240);
  g.bezierCurveTo(-140, -140, -60, -40, 0, 40);
  g.closePath();
  g.fill();
  g.stroke();
  // Right wing, mirrored.
  g.beginPath();
  g.moveTo(0, 40);
  g.bezierCurveTo(120, -40, 240, -160, 330, -320);
  g.bezierCurveTo(220, -200, 120, -90, 40, -10);
  g.bezierCurveTo(90, -60, 160, -140, 210, -240);
  g.bezierCurveTo(140, -140, 60, -40, 0, 40);
  g.closePath();
  g.fill();
  g.stroke();
  // Body and tail feathers.
  g.beginPath();
  g.ellipse(0, 60, 34, 90, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(i * 12 - 6, 130);
    g.lineTo(i * 16, 220);
    g.lineTo(i * 12 + 6, 130);
    g.closePath();
    g.fill();
  }
  // Head and beak, looking up.
  g.beginPath();
  g.arc(0, -48, 26, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(18, -58);
  g.lineTo(52, -44);
  g.lineTo(18, -36);
  g.closePath();
  g.fillStyle = 'rgba(255, 209, 102, 0.9)';
  g.fill();
  g.restore();

  // Lit orbit inserts across the middle of the table (y 400-700), so the
  // space between the bumpers and the nest reads as a glowing pattern
  // instead of empty starfield: two gold orbit rings with bright nodes.
  g.strokeStyle = 'rgba(255, 209, 102, 0.5)';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(360, 480, 210, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  g.lineWidth = 3;
  g.setLineDash([14, 10]);
  g.beginPath();
  g.arc(360, 480, 150, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = 'rgba(255, 226, 154, 0.9)';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.4;
    g.beginPath();
    g.arc(360 + 210 * Math.cos(a), 480 + 210 * Math.sin(a), 6, 0, Math.PI * 2);
    g.fill();
  }

  // Island shapes along the bottom edge.
  g.fillStyle = 'rgba(46, 90, 62, 0.85)';
  g.strokeStyle = 'rgba(255, 209, 102, 0.5)';
  g.lineWidth = 2;
  const islands = [
    [90, 1040, 70, 22], [240, 1055, 90, 18], [420, 1045, 80, 24],
    [580, 1058, 95, 18], [660, 1030, 55, 16],
  ];
  for (const [x, y, rx, ry] of islands) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Faint gold frame inside the table edge.
  g.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  g.lineWidth = 3;
  g.strokeRect(14, 14, 692, 1052);

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function makeLetterTexture(letter, fg = '#ffd166', bg = '#141a3d') {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 64, 128);
  g.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  g.lineWidth = 3;
  g.strokeRect(4, 4, 56, 120);
  g.fillStyle = fg;
  g.font = 'bold 64px Trebuchet MS, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(letter, 32, 68);
  return new THREE.CanvasTexture(cv);
}

function makeTextTexture(text, fg = '#ffd166', size = 44) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = fg;
  g.font = `bold ${size}px Trebuchet MS, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  return new THREE.CanvasTexture(cv);
}

function makeStarTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = '#ffe29a';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 28 : 12;
    const x = 32 + Math.cos(a) * r;
    const y = 32 + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  return new THREE.CanvasTexture(cv);
}

// ---------------------------------------------------------------- scene

export function createRenderer(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (err) {
    window.__shotError = `WebGL failed: ${err.message}`;
    throw err;
  }
  renderer.setSize(720, 1200, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x05081a, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05081a);

  // Camera below the table near the flippers, looking up at about 55-60
  // degrees. The view offset frames the table in the lower 1080 rows,
  // leaving the top 120 rows for the HUD backglass.
  const camera = new THREE.PerspectiveCamera(55, 720 / 1200, 0.1, 100);
  camera.setViewOffset(720, 1200, 0, 120, 720, 1080);
  const CAM_HOME = new THREE.Vector3(0, 4.7, 8.9);
  const CAM_LOOK = new THREE.Vector3(0, 0, -0.7);
  camera.position.copy(CAM_HOME);
  camera.lookAt(CAM_LOOK);

  // Lighting: dim blue ambient, a key light from above, gold at the top
  // of the table and red near the flippers. No shadow maps — the ball
  // gets a blob shadow instead, so software WebGL stays fast.
  scene.add(new THREE.AmbientLight(0x4a5a8a, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 0.75);
  key.position.set(2, 7, 3);
  scene.add(key);
  const goldLight = new THREE.PointLight(0xffd166, 0.9, 12);
  goldLight.position.set(0, 2.2, -4.2);
  scene.add(goldLight);
  const redLight = new THREE.PointLight(0xef476f, 0.7, 10);
  redLight.position.set(0, 1.6, 4.2);
  scene.add(redLight);

  const goldMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 60,
  });
  const redMat = new THREE.MeshPhongMaterial({
    color: 0xef476f, emissive: 0x4a0f1e, shininess: 40,
  });
  const darkMat = new THREE.MeshPhongMaterial({ color: 0x1a2044, shininess: 20 });
  const railGoldMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
  });

  // Playfield slab with the painted night-sky texture.
  const playfield = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.18, 10.8),
    new THREE.MeshLambertMaterial({ map: makePlayfieldTexture() }),
  );
  playfield.position.set(0, -0.09, 0);
  scene.add(playfield);
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.3, 11.1),
    new THREE.MeshPhongMaterial({ color: 0x141a3d, shininess: 10 }),
  );
  base.position.set(0, -0.32, 0);
  scene.add(base);

  // Neon rails along every wall, guide, divider and lane.
  function addRail(ax, ay, bx, by, mat, height = 0.16, thick = 0.07) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) * S;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, thick), mat);
    mesh.position.set(WX((ax + bx) / 2), height / 2, WZ((ay + by) / 2));
    mesh.rotation.y = Math.atan2(-(dy * S), dx * S);
    scene.add(mesh);
    return mesh;
  }
  for (const wall of GEOMETRY.walls) {
    const mat = wall.kind === 'sling' ? redMat : railGoldMat;
    addRail(wall.ax, wall.ay, wall.bx, wall.by, mat);
  }
  // The top arch, as short rail segments around the circle.
  const arch = GEOMETRY.arch;
  const archSteps = 28;
  for (let i = 0; i < archSteps; i++) {
    const a0 = Math.PI + (i * Math.PI) / archSteps;
    const a1 = Math.PI + ((i + 1) * Math.PI) / archSteps;
    addRail(
      arch.x + arch.r * Math.cos(a0), arch.y + arch.r * Math.sin(a0),
      arch.x + arch.r * Math.cos(a1), arch.y + arch.r * Math.sin(a1),
      railGoldMat,
    );
  }

  // Slingshot faces: triangular prisms with neon red edges.
  function addSling(points) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      const sx = WX(x);
      const sy = -WZ(y);
      if (i === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      color: 0xef476f, emissive: 0x3a0a18, shininess: 50,
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0;
    scene.add(mesh);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xffd166 }),
    );
    edges.rotation.x = -Math.PI / 2;
    scene.add(edges);
  }
  addSling([[140, 780], [235, 825], [225, 905]]);
  addSling([[580, 780], [485, 825], [495, 905]]);

  // Garuda-eye bumpers: a dark base, a glowing gold orb, a star on top
  // that shows when the orb is lit.
  const starTex = makeStarTexture();
  const bumpers = GEOMETRY.bumpers.map((b) => {
    const group = new THREE.Group();
    group.position.set(WX(b.x), 0, WZ(b.y));
    const baseCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.1, 20),
      darkMat,
    );
    baseCyl.position.y = 0.05;
    group.add(baseCyl);
    const orbMat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 90,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), orbMat);
    orb.position.y = 0.24;
    orb.scale.y = 0.75;
    group.add(orb);
    const starMat = new THREE.SpriteMaterial({
      map: starTex, transparent: true, opacity: 0, depthWrite: false,
    });
    const star = new THREE.Sprite(starMat);
    star.position.y = 0.62;
    star.scale.set(0.3, 0.3, 1);
    group.add(star);
    scene.add(group);
    return { group, orbMat, starMat };
  });

  // Targets: small boxes with their letter, sinking when knocked down.
  // The letter glows bright when its bank slot is lit and stays dim
  // otherwise, so the bank progress reads on the table, not in the HUD.
  const targetMeshes = [];
  function addTarget(t, letter) {
    const tex = makeLetterTexture(letter);
    const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 30 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.08), mat);
    mesh.position.set(WX(t.x), 0.17, WZ(t.y));
    scene.add(mesh);
    targetMeshes.push({ mesh, mat });
  }
  GEOMETRY.dropTargets.forEach((t) => addTarget(t, t.letter));
  GEOMETRY.standups.forEach((t) => addTarget(t, t.letter));

  // Rollovers: glowing rings with a letter sprite.
  const rolloverMeshes = GEOMETRY.rollovers.map((r) => {
    const group = new THREE.Group();
    group.position.set(WX(r.x), 0.02, WZ(r.y));
    const ringMat = new THREE.MeshPhongMaterial({
      color: 0x6ee7ff, emissive: 0x0a2a33, shininess: 60,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const spriteMat = new THREE.SpriteMaterial({
      map: makeTextTexture(r.letter, '#6ee7ff', 40), transparent: true, depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.y = 0.12;
    sprite.scale.set(0.3, 0.3, 1);
    group.add(sprite);
    scene.add(group);
    return { ringMat, spriteMat };
  });

  // Spinner: a thin bar on a centre post, spun by the ball.
  const spinner = new THREE.Group();
  spinner.position.set(WX(360), 0.1, WZ(690));
  const spinnerBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.05, 0.07),
    new THREE.MeshPhongMaterial({ color: 0xff7ad9, emissive: 0x3a0a28, shininess: 60 }),
  );
  spinner.add(spinnerBar);
  const spinnerPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.2, 10),
    darkMat,
  );
  spinnerPost.position.y = -0.02;
  spinner.add(spinnerPost);
  scene.add(spinner);

  // The nest: a shallow bowl, a glowing rim, a SARANG label, and three
  // golden-egg lock lights above it.
  const saucer = new THREE.Group();
  saucer.position.set(WX(360), 0, WZ(560));
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.18, 0.12, 20),
    new THREE.MeshPhongMaterial({ color: 0x0d2b1e, emissive: 0x062015, shininess: 30 }),
  );
  bowl.position.y = 0.06;
  saucer.add(bowl);
  const rimMat = new THREE.MeshPhongMaterial({
    color: 0x57e389, emissive: 0x0a3d22, shininess: 60,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.12;
  saucer.add(rim);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeTextTexture('SARANG', '#57e389', 34), transparent: true, depthWrite: false,
  }));
  label.position.y = 0.05;
  label.scale.set(0.55, 0.14, 1);
  saucer.add(label);
  scene.add(saucer);
  const lockLights = [0, 1, 2].map((i) => {
    const mat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
    });
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat);
    egg.position.set(WX(360 - 24 + i * 24), 0.32, WZ(505));
    egg.scale.y = 1.3;
    scene.add(egg);
    return mat;
  });

  // Wing ramps: the same arc drawn twice, at two heights, so the wings
  // read as two separate elevated tracks. Left wing lower and pink-gold,
  // right wing higher and cyan-gold.
  const rampGroups = {};
  function addRamp(side, height, mouthColor) {
    const r = GEOMETRY.ramps[side];
    const group = new THREE.Group();
    const arcLen = Math.abs(r.to - r.from);
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(GEOMETRY.ramps.radius * S, 0.11, 8, 48, arcLen),
      new THREE.MeshPhongMaterial({
        color: mouthColor, emissive: 0x8a6d2f, shininess: 70, transparent: true, opacity: 0.8,
      }),
    );
    track.rotation.x = Math.PI / 2;
    const inner = new THREE.Group();
    inner.add(track);
    // Torus arc starts at +X; rotate it around Y to the arc's start angle.
    inner.rotation.y = -r.from;
    inner.position.y = height;
    group.add(inner);
    // Mouth ring, glowing in the wing's colour.
    const mouthMat = new THREE.MeshPhongMaterial({
      color: mouthColor, emissive: 0x8a6d2f, shininess: 80,
    });
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 24), mouthMat);
    mouth.rotation.x = Math.PI / 2;
    mouth.position.set(WX(r.mouth.x), height, WZ(r.mouth.y));
    group.add(mouth);
    // Support posts under the track.
    const postMat = darkMat;
    for (let k = 0; k < 3; k++) {
      const a = r.from + ((r.to - r.from) * (k + 0.5)) / 3;
      const px = GEOMETRY.ramps.center.x + GEOMETRY.ramps.radius * Math.cos(a);
      const py = GEOMETRY.ramps.center.y + GEOMETRY.ramps.radius * Math.sin(a);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, height, 8), postMat);
      post.position.set(WX(px), height / 2, WZ(py));
      group.add(post);
    }
    group.position.set(WX(360), 0, WZ(330));
    scene.add(group);
    rampGroups[side] = { group, mouthMat };
  }
  addRamp('left', 0.55, 0xff7ad9);
  addRamp('right', 0.9, 0x6ee7ff);

  // -- Langit Garuda: the upper-layer bonus room (v3) ----------------------
  // A raised translucent gold deck (the lower table shows through faintly),
  // its own mini-flippers on the same buttons, three feather lanes, the
  // Mata Langit bumper, the Sarang Atas kick-out hole, and three cute
  // characters perched on clouds along the top edge.
  const SKY_H = 1.2;

  // Deck floor: translucent gold so the lower table shows through.
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(6.48, 0.06, 2.1),
    new THREE.MeshPhongMaterial({
      color: 0xffd166, transparent: true, opacity: 0.45, shininess: 60,
    }),
  );
  deck.position.set(WX(360), SKY_H, WZ(255));
  scene.add(deck);

  // Gold trim around the deck edge; the front edge leaves the exit gap
  // open (x 560-640) so the ball can fall back to the right inlane.
  function addDeckRail(ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) * S;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.06), railGoldMat);
    mesh.position.set(WX((ax + bx) / 2), SKY_H + 0.05, WZ((ay + by) / 2));
    mesh.rotation.y = Math.atan2(-(dy * S), dx * S);
    scene.add(mesh);
  }
  addDeckRail(36, 150, 684, 150);
  addDeckRail(36, 360, 560, 360);
  addDeckRail(640, 360, 684, 360);
  addDeckRail(36, 150, 36, 360);
  addDeckRail(684, 150, 684, 360);

  // Support posts under the deck corners.
  for (const [px, py] of [[60, 170], [660, 170], [60, 340], [660, 340]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, SKY_H, 8), darkMat);
    post.position.set(WX(px), SKY_H / 2, WZ(py));
    scene.add(post);
  }

  // "LANGIT GARUDA" painted on the deck's front edge.
  const skyLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.6),
    new THREE.MeshBasicMaterial({
      map: makeTextTexture('LANGIT GARUDA', '#ffd166', 26), transparent: true, depthWrite: false,
    }),
  );
  skyLabel.rotation.x = -Math.PI / 2;
  skyLabel.position.set(WX(360), SKY_H + 0.04, WZ(330));
  scene.add(skyLabel);

  // The sky ramp: a translucent gold tube climbing from its mouth on the
  // left wall up to the deck's entry ring.
  const skyRampMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 70,
    transparent: true, opacity: 0.55, side: THREE.DoubleSide,
  });
  function addTube(ax, ay, az, bx, by, bz, r, mat) {
    const a = new THREE.Vector3(WX(ax), az, WZ(ay));
    const b = new THREE.Vector3(WX(bx), bz, WZ(by));
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12, 1, true), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    scene.add(mesh);
    return mesh;
  }
  addTube(110, 500, 0.12, 110, 330, SKY_H + 0.12, 0.16, skyRampMat);
  // Mouth ring at the bottom of the tube, entry ring where it meets the deck.
  const skyMouthMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
  });
  const skyMouth = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 8, 24), skyMouthMat);
  skyMouth.rotation.x = Math.PI / 2;
  skyMouth.position.set(WX(110), 0.12, WZ(500));
  scene.add(skyMouth);
  const skyEntry = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 24), skyMouthMat);
  skyEntry.rotation.x = Math.PI / 2;
  skyEntry.position.set(WX(110), SKY_H + 0.03, WZ(330));
  scene.add(skyEntry);

  // Mini-flippers on the deck: same gold style, shorter arms, same
  // buttons as the main flippers.
  function addSkyFlipper(side) {
    const g = GEOMETRY.sky.flippers[side];
    const group = new THREE.Group();
    group.position.set(WX(g.px), SKY_H + 0.1, WZ(g.py));
    const mat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.2), mat);
    bar.position.x = g.dir * 0.35;
    group.add(bar);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), mat);
    tip.position.x = g.dir * 0.7;
    group.add(tip);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), darkMat);
    group.add(pin);
    scene.add(group);
    return group;
  }
  const skyFlipperMeshes = {
    left: addSkyFlipper('left'),
    right: addSkyFlipper('right'),
  };

  // Feather lanes: gold rings with their letter, glowing when lit.
  const skyLaneMeshes = GEOMETRY.sky.lanes.map((r) => {
    const group = new THREE.Group();
    group.position.set(WX(r.x), SKY_H + 0.02, WZ(r.y));
    const ringMat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 60,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const spriteMat = new THREE.SpriteMaterial({
      map: makeTextTexture(r.letter, '#ffd166', 40), transparent: true, depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.y = 0.12;
    sprite.scale.set(0.26, 0.26, 1);
    group.add(sprite);
    scene.add(group);
    return { ringMat, spriteMat };
  });

  // Mata Langit bumper: a cyan-gold orb on the deck.
  const skyBumperGroup = new THREE.Group();
  skyBumperGroup.position.set(WX(360), SKY_H, WZ(290));
  const skyBumperBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.1, 20), darkMat,
  );
  skyBumperBase.position.y = 0.05;
  skyBumperGroup.add(skyBumperBase);
  const skyBumperOrbMat = new THREE.MeshPhongMaterial({
    color: 0x6ee7ff, emissive: 0x0a2a33, shininess: 90,
  });
  const skyBumperOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), skyBumperOrbMat);
  skyBumperOrb.position.y = 0.24;
  skyBumperOrb.scale.y = 0.75;
  skyBumperGroup.add(skyBumperOrb);
  scene.add(skyBumperGroup);

  // Sarang Atas: a shallow bowl with a glowing rim and a SARANG label.
  const skySarangGroup = new THREE.Group();
  skySarangGroup.position.set(WX(360), SKY_H, WZ(232));
  const skyBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.16, 0.12, 20),
    new THREE.MeshPhongMaterial({ color: 0x0d2b1e, emissive: 0x062015, shininess: 30 }),
  );
  skyBowl.position.y = 0.06;
  skySarangGroup.add(skyBowl);
  const skyRimMat = new THREE.MeshPhongMaterial({
    color: 0x57e389, emissive: 0x0a3d22, shininess: 60,
  });
  const skyRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), skyRimMat);
  skyRim.rotation.x = Math.PI / 2;
  skyRim.position.y = 0.12;
  skySarangGroup.add(skyRim);
  const skySarangLabel = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeTextTexture('SARANG', '#57e389', 34), transparent: true, depthWrite: false,
  }));
  skySarangLabel.position.y = 0.05;
  skySarangLabel.scale.set(0.5, 0.13, 1);
  skySarangGroup.add(skySarangLabel);
  scene.add(skySarangGroup);

  // The bonus room's cute residents, perched on clouds along the top
  // edge: Garu the baby gold Garuda chick, Lala the pink cendrawasih,
  // and Koko the baby green Komodo. Each is built from simple primitives
  // so they read clearly at screenshot size.
  function addCloud(group) {
    const cloudMat = new THREE.MeshPhongMaterial({
      color: 0xffffff, emissive: 0x8a8f9e, shininess: 10, transparent: true, opacity: 0.92,
    });
    for (const [ox, oy, r] of [[-0.11, 0.02, 0.08], [0, 0.05, 0.11], [0.11, 0.02, 0.08]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.position.set(ox, oy, 0);
      puff.scale.y = 0.7;
      group.add(puff);
    }
  }

  function buildCharacter(kind) {
    const body = new THREE.Group();
    const gold = new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0x8a6d2f, shininess: 60 });
    const orange = new THREE.MeshPhongMaterial({ color: 0xff9f1c, emissive: 0x8a4d0f, shininess: 50 });
    const pink = new THREE.MeshPhongMaterial({ color: 0xff7ad9, emissive: 0x6b1e4d, shininess: 60 });
    const red = new THREE.MeshPhongMaterial({ color: 0xef476f, emissive: 0x4a0f1e, shininess: 60 });
    const green = new THREE.MeshPhongMaterial({ color: 0x57e389, emissive: 0x0a3d22, shininess: 50 });
    const darkGreen = new THREE.MeshPhongMaterial({ color: 0x2e8b57, emissive: 0x0a2a1a, shininess: 50 });
    const black = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 20 });
    const yellow = new THREE.MeshPhongMaterial({ color: 0xffe066, emissive: 0x8a6d2f, shininess: 60 });
    function ball(r, mat, x, y, z, sy = 1) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
      m.position.set(x, y, z);
      m.scale.y = sy;
      body.add(m);
      return m;
    }
    function cone(r, h, mat, x, y, z, rx = 0, rz = 0) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat);
      m.position.set(x, y, z);
      m.rotation.x = rx;
      m.rotation.z = rz;
      body.add(m);
      return m;
    }
    if (kind === 'garu') {
      ball(0.13, gold, 0, 0.13, 0, 0.9); // body
      ball(0.10, gold, 0, 0.28, 0); // head
      cone(0.035, 0.09, orange, 0, 0.27, 0.11, Math.PI / 2); // beak, toward camera
      ball(0.018, black, -0.04, 0.3, 0.09); // eyes
      ball(0.018, black, 0.04, 0.3, 0.09);
      cone(0.02, 0.07, gold, -0.04, 0.38, 0, 0, 0.4); // crest feathers
      cone(0.02, 0.08, gold, 0, 0.39, 0);
      cone(0.02, 0.07, gold, 0.04, 0.38, 0, 0, -0.4);
      ball(0.06, gold, -0.13, 0.14, 0, 0.6); // wings
      ball(0.06, gold, 0.13, 0.14, 0, 0.6);
    } else if (kind === 'lala') {
      ball(0.12, pink, 0, 0.12, 0, 0.9); // body
      ball(0.09, pink, 0, 0.26, 0); // head
      cone(0.03, 0.08, yellow, 0, 0.25, 0.1, Math.PI / 2); // beak
      ball(0.016, black, -0.035, 0.28, 0.08);
      ball(0.016, black, 0.035, 0.28, 0.08);
      // Long tail plumes fanning up behind her.
      for (const [rz, mat] of [[-0.5, pink], [-0.15, red], [0.2, gold]]) {
        const plume = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.4, 0.015), mat);
        plume.position.set(0, 0.32, -0.12);
        plume.rotation.z = rz;
        plume.rotation.x = 0.5;
        body.add(plume);
      }
      ball(0.055, pink, -0.12, 0.13, 0, 0.6); // wing
    } else { // koko
      const kb = ball(0.12, green, 0, 0.11, 0, 0.85); // body
      kb.scale.x = 1.5;
      ball(0.09, green, 0, 0.2, 0.12); // head
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.07), darkGreen);
      snout.position.set(0, 0.18, 0.2);
      body.add(snout);
      ball(0.016, black, -0.035, 0.26, 0.16);
      ball(0.016, black, 0.035, 0.26, 0.16);
      cone(0.05, 0.22, green, 0, 0.1, -0.2, -Math.PI / 2); // tail, pointing back
      for (const [lx, lz] of [[-0.1, 0.08], [0.1, 0.08], [-0.1, -0.08], [0.1, -0.08]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8), darkGreen);
        leg.position.set(lx, 0.03, lz);
        body.add(leg);
      }
    }
    return body;
  }

  const skyCharMeshes = GEOMETRY.sky.chars.map((c) => {
    const group = new THREE.Group();
    group.position.set(WX(c.x), SKY_H, WZ(c.y));
    addCloud(group);
    const body = buildCharacter(c.kind);
    body.position.y = 0.1;
    group.add(body);
    const name = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeTextTexture(c.name.toUpperCase(), '#ffffff', 36), transparent: true, depthWrite: false,
    }));
    name.position.y = 0.52;
    name.scale.set(0.34, 0.085, 1);
    group.add(name);
    scene.add(group);
    return { group, body };
  });

  // Flippers: gold rounded boxes pivoting on their pins.
  function addFlipper(side) {
    const g = GEOMETRY.flippers[side];
    const group = new THREE.Group();
    group.position.set(WX(g.px), 0.1, WZ(g.py));
    const mat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.22), mat);
    bar.position.x = g.dir * 0.5;
    group.add(bar);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), mat);
    tip.position.x = g.dir * 1.0;
    group.add(tip);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), darkMat);
    group.add(pin);
    scene.add(group);
    return group;
  }
  const flipperMeshes = {
    left: addFlipper('left'),
    right: addFlipper('right'),
  };

  // Chrome ball, with a blob shadow on the table. The mesh is drawn
  // bigger than the physics ball (0.21 vs 0.11 world units) and carries
  // a gold glow, so it reads clearly at screenshot size on the dark
  // table instead of vanishing as a white speck. Each ball drags a short
  // trail of fading gold ghosts behind it, so fast balls stay visible.
  const ballMat = new THREE.MeshPhongMaterial({
    color: 0xffe9a8, emissive: 0x6b4d0f, shininess: 140, specular: 0xffffff,
  });
  const ballGeo = new THREE.SphereGeometry(0.21, 18, 14);
  const shadowGeo = new THREE.CircleGeometry(0.26, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false,
  });
  const ballPool = [];
  for (let i = 0; i < 5; i++) {
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.visible = false;
    scene.add(mesh);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.visible = false;
    scene.add(shadow);
    ballPool.push({ mesh, shadow });
  }
  // Glow trail: six fading ghosts per ball, fed from the last positions
  // the renderer saw. Purely visual — physics never sees it.
  const TRAIL_N = 6;
  const trailGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const trailPool = [];
  const trailHist = [];
  for (let i = 0; i < 5; i++) {
    const ghosts = [];
    for (let k = 0; k < TRAIL_N; k++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd166, transparent: true, opacity: 0, depthWrite: false,
      });
      const ghost = new THREE.Mesh(trailGeo, mat);
      ghost.visible = false;
      scene.add(ghost);
      ghosts.push(ghost);
    }
    trailPool.push(ghosts);
    trailHist.push([]);
  }
  // The ball held in the nest, shown while the saucer holds one.
  const heldBall = new THREE.Mesh(ballGeo, ballMat);
  heldBall.position.set(WX(360), 0.14, WZ(560));
  heldBall.visible = false;
  scene.add(heldBall);
  // The ball held in the upper nest, shown while Sarang Atas holds one.
  const heldSkyBall = new THREE.Mesh(ballGeo, ballMat);
  heldSkyBall.position.set(WX(360), SKY_H + 0.14, WZ(232));
  heldSkyBall.visible = false;
  scene.add(heldSkyBall);

  // Plunger: a handle over a coil spring at the bottom of the lane.
  const plunger = new THREE.Group();
  plunger.position.set(WX(660), 0, WZ(1010));
  const springMat = new THREE.MeshPhongMaterial({ color: 0x8a8f9e, shininess: 90 });
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14), springMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.05 + i * 0.05;
    plunger.add(coil);
  }
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.22, 14),
    new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0x8a6d2f, shininess: 70 }),
  );
  handle.position.y = 0.32;
  plunger.add(handle);
  scene.add(plunger);

  // Particles: one THREE.Points cloud, refilled from the effects data.
  const MAX_PARTICLES = 600;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(MAX_PARTICLES * 3);
  const pCol = new Float32Array(MAX_PARTICLES * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.09, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  const tmpColor = new THREE.Color();

  // -- per-frame update -------------------------------------------------

  function update(world, fx, dt) {
    // Balls: one mesh per ball in play, plus the held nest ball.
    let i = 0;
    for (const ball of world.balls) {
      if (i >= ballPool.length) break;
      const slot = ballPool[i];
      i += 1;
      slot.mesh.visible = true;
      slot.shadow.visible = true;
      let y = 0.11;
      if (ball.state === 'riding') {
        y = (ball.rampSide === 'left' ? 0.55 : 0.9) + 0.12;
      }
      if (ball.state === 'langit') {
        // On the bonus deck: the ball rides at deck height and its blob
        // shadow falls on the deck, not the table below.
        y = SKY_H + 0.11;
      }
      slot.mesh.position.set(WX(ball.x), y, WZ(ball.y));
      const surfaceY = ball.state === 'langit' ? SKY_H : 0;
      slot.shadow.position.set(WX(ball.x), surfaceY + 0.012, WZ(ball.y));
      const h = Math.max(0.1, 1 - (y - surfaceY - 0.11) * 0.35);
      slot.shadow.scale.set(h, h, 1);
      // Glow trail: remember this position when the ball has moved far
      // enough from the last remembered one, then lay the ghosts along
      // the remembered path, fading with age. Distance-based, so the
      // trail reads even in a two-frame screenshot render.
      const hist = trailHist[i - 1];
      const px = WX(ball.x);
      const pz = WZ(ball.y);
      const last = hist[0];
      if (!last || Math.hypot(px - last.x, pz - last.z) > 0.15) {
        hist.unshift({ x: px, y, z: pz });
        if (hist.length > TRAIL_N) hist.pop();
      }
      trailPool[i - 1].forEach((ghost, k) => {
        const p = hist[k + 1];
        if (!p) {
          ghost.visible = false;
          return;
        }
        ghost.visible = true;
        ghost.position.set(p.x, p.y, p.z);
        ghost.material.opacity = 0.4 * (1 - (k + 1) / (TRAIL_N + 1));
      });
    }
    for (; i < ballPool.length; i++) {
      ballPool[i].mesh.visible = false;
      ballPool[i].shadow.visible = false;
      trailHist[i].length = 0;
      trailPool[i].forEach((ghost) => { ghost.visible = false; });
    }
    heldBall.visible = !!world.saucerHeldKind;
    heldSkyBall.visible = !!world.skyBall;

    // Flippers follow the world's angles.
    flipperMeshes.left.rotation.y = world.flippers.left.angle;
    flipperMeshes.right.rotation.y = -world.flippers.right.angle;
    skyFlipperMeshes.left.rotation.y = world.skyFlippers.left.angle;
    skyFlipperMeshes.right.rotation.y = -world.skyFlippers.right.angle;

    // Bumpers flash on a hit and glow when lit; golden bumpers glow all.
    world.bumpers.forEach((b, idx) => {
      const bm = bumpers[idx];
      const gold = world.goldenBumperTimer > 0;
      bm.orbMat.emissiveIntensity = gold ? 3 : b.lit ? 2.2 : 1 + b.flash * 2;
      bm.orbMat.emissive.setHex(gold ? 0xffd166 : b.lit ? 0xffd166 : 0x8a6d2f);
      bm.starMat.opacity = b.lit || gold ? 1 : 0;
    });

    // Targets sink when knocked down, and their letters glow while the
    // bank slot is lit (drop targets JAYA green, standups GAR gold).
    GEOMETRY.dropTargets.forEach((t, idx) => {
      const tm = targetMeshes[idx];
      tm.mesh.position.y = world.jaya[idx] ? 0.05 : 0.17;
      tm.mat.emissive.setHex(world.jaya[idx] ? 0x57e389 : 0x0a1a12);
      tm.mat.emissiveIntensity = world.jaya[idx] ? 1.4 : 1;
    });
    GEOMETRY.standups.forEach((t, idx) => {
      const tm = targetMeshes[4 + idx];
      tm.mesh.position.y = world.gar[idx] ? 0.05 : 0.17;
      tm.mat.emissive.setHex(world.gar[idx] ? 0xffd166 : 0x1a1408);
      tm.mat.emissiveIntensity = world.gar[idx] ? 1.4 : 1;
    });

    // Rollover rings glow when lit, and their U/D/A letters shine with
    // them; unlit letters stay dim so the bank reads on the table.
    world.rollovers.forEach((lit, idx) => {
      const rm = rolloverMeshes[idx];
      rm.ringMat.emissive.setHex(lit ? 0x6ee7ff : 0x0a2a33);
      rm.ringMat.emissiveIntensity = lit ? 2 : 1;
      rm.spriteMat.color.setHex(lit ? 0xffffff : 0x4a5a7a);
    });

    // Feather lanes glow when lit, and their B/U/L letters with them.
    world.skyBulu.forEach((lit, idx) => {
      const lm = skyLaneMeshes[idx];
      lm.ringMat.emissive.setHex(lit ? 0xffd166 : 0x8a6d2f);
      lm.ringMat.emissiveIntensity = lit ? 2.5 : 1;
      lm.spriteMat.color.setHex(lit ? 0xffffff : 0x6a5a3a);
    });

    // The sky bumper flashes on a hit; the upper nest's rim glows while
    // it is lit; the sky ramp mouth breathes to draw the eye.
    skyBumperOrbMat.emissiveIntensity = 1 + world.skyBumperFlash * 2;
    skyRimMat.emissive.setHex(world.skySarangLit ? 0x57e389 : 0x0a3d22);
    skyRimMat.emissiveIntensity = world.skySarangLit ? 2.5 : 1;
    skyMouthMat.emissiveIntensity = 1.2 + Math.sin(world.time * 3) * 0.5;

    // The bonus room's characters: a gentle idle bob, and a big jump
    // with a wobble while their bounce value is up.
    world.skyChars.forEach((c, idx) => {
      const cm = skyCharMeshes[idx];
      const b = c.bounce;
      cm.body.position.y = 0.1 + b * 0.22 + 0.03 * Math.sin(world.time * 2.5 + idx * 2);
      cm.body.rotation.z = b * 0.18 * Math.sin(world.time * 7 + idx);
    });

    // Spinner turns with the ball's passage.
    spinner.rotation.y = world.spinnerAngle;

    // Nest: rim glows when lit for a lock; eggs light one by one.
    rimMat.emissive.setHex(world.saucerLit ? 0x57e389 : 0x0a3d22);
    rimMat.emissiveIntensity = world.saucerLit ? 2 : 1;
    lockLights.forEach((mat, idx) => {
      const lit = idx < world.locks;
      mat.emissive.setHex(lit ? 0xffd166 : 0x8a6d2f);
      mat.emissiveIntensity = lit ? 2.5 : 0.6;
    });

    // Wing ramps: the lit left wing pulses; golden wings glow gold.
    const sayap = world.sayapTimer > 0;
    rampGroups.left.mouthMat.emissive.setHex(
      sayap ? 0xffd166 : world.rampLitLeft ? 0xff7ad9 : 0x8a6d2f,
    );
    rampGroups.left.mouthMat.emissiveIntensity =
      sayap || world.rampLitLeft ? 2.2 + Math.sin(world.time * 6) * 0.5 : 0.8;
    rampGroups.right.mouthMat.emissive.setHex(sayap ? 0xffd166 : 0x0a2a33);
    rampGroups.right.mouthMat.emissiveIntensity = sayap ? 2.2 : 0.8;

    // Plunger handle dips with the charge.
    handle.position.y = 0.32 - world.plunger.charge * 0.14;

    // Particles from the effects data.
    const parts = fx.particles;
    for (let k = 0; k < MAX_PARTICLES; k++) {
      if (k < parts.length) {
        const p = parts[k];
        pPos[k * 3] = WX(p.x);
        pPos[k * 3 + 1] = 0.25 + (1080 - p.y) * 0.0004;
        pPos[k * 3 + 2] = WZ(p.y);
        const fade = Math.max(0, p.life / p.maxLife);
        tmpColor.set(p.color).multiplyScalar(0.25 + 0.75 * fade);
        pCol[k * 3] = tmpColor.r;
        pCol[k * 3 + 1] = tmpColor.g;
        pCol[k * 3 + 2] = tmpColor.b;
      } else {
        pPos[k * 3 + 1] = -10;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    // Camera sway follows the ball, gently: a hard follow would push
    // a ball near the wall half out of the frame; jackpots shake it.
    let bx = 0;
    let bz = 0;
    if (world.balls.length > 0) {
      const b = world.balls[0];
      bx = WX(b.x) * 0.15;
      bz = WZ(b.y) * 0.05;
    }
    const sh = fx.shake;
    const shx = (Math.random() - 0.5) * sh * 0.22;
    const shy = (Math.random() - 0.5) * sh * 0.16;
    camera.position.set(CAM_HOME.x + bx + shx, CAM_HOME.y + shy, CAM_HOME.z + bz);
    camera.lookAt(CAM_LOOK.x + shx * 0.5, CAM_LOOK.y + shy * 0.5, CAM_LOOK.z);

    renderer.render(scene, camera);
  }

  function renderOnce(world, fx) {
    update(world, fx, 0);
  }

  return { update, renderOnce, renderer, scene, camera };
}
