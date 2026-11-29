import * as THREE from './vendor/three.module.min.js';

const revolution = Math.PI * 2;

function knotPoint(t, target) {
  const radius = 1.24 + 0.43 * Math.cos(3 * t);
  return target.set(radius * Math.cos(2 * t), radius * Math.sin(2 * t), 0.54 * Math.sin(3 * t));
}

function makeFilaments() {
  const group = new THREE.Group();
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 0, 1);
  const palette = [0xd7ff9c, 0x9fef73, 0x65dd84, 0x49a771];
  const filamentCount = 32;
  const steps = 420;

  for (let strand = 0; strand < filamentCount; strand++) {
    const angle = strand / filamentCount * revolution;
    const coordinates = new Float32Array((steps + 1) * 3);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps * revolution;
      knotPoint(t, center);
      knotPoint(t + 0.002, tangent).sub(center).normalize();
      normal.crossVectors(tangent, up).normalize();
      binormal.crossVectors(tangent, normal);
      const thickness = 0.19 + 0.07 * Math.cos(3 * t + angle * 2);
      const twist = angle + t * 2;
      center.addScaledVector(normal, Math.cos(twist) * thickness);
      center.addScaledVector(binormal, Math.sin(twist) * thickness);
      center.toArray(coordinates, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
    const material = new THREE.LineBasicMaterial({
      color: palette[strand % palette.length],
      transparent: true,
      depthWrite: false,
      opacity: strand % 4 === 0 ? 0.43 : 0.23,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Line(geometry, material));
  }
  return group;
}

function makeOrbits() {
  const group = new THREE.Group();
  const rings = [
    { angle: 0.24, tilt: 0.76, radius: 2.2, tone: 0xa6df74, trail: 0.28 },
    { angle: -0.58, tilt: -0.80, radius: 2.31, tone: 0x75c980, trail: 0.17 },
    { angle: 0.94, tilt: 1.04, radius: 1.95, tone: 0x83b760, trail: 0.16 },
  ];
  const satellites = [];
  for (const ring of rings) {
    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(ring.tilt, 0.1, ring.angle);
    const points = new THREE.EllipseCurve(0, 0, ring.radius, ring.radius * 0.91).getPoints(156);
    const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({
      color: ring.tone, transparent: true, opacity: ring.trail, depthWrite: false,
    }));
    const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.037, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd9ffad }));
    satellites.push({ dot: satellite, radius: ring.radius });
    ringGroup.add(orbit, satellite);
    group.add(ringGroup);
  }
  return { group, satellites };
}

function makeDust() {
  const coordinates = new Float32Array(160 * 3);
  for (let i = 0; i < 160; i++) {
    const angle = i * 2.399963;
    const lift = (i * 0.618034 % 1) * 2 - 1;
    const radius = 1.75 + (i * 0.743 % 1) * 1.1;
    const plane = Math.sqrt(1 - lift * lift) * radius;
    coordinates.set([Math.cos(angle) * plane, Math.sin(angle) * plane, lift * radius], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xb0e889, size: 0.023, opacity: 0.43, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
}

export function mountScene(canvas) {
  const stage = document.querySelector('#hero-visual');
  const frame = canvas.parentElement;
  const toggle = document.querySelector('#motion-toggle');
  const controls = document.querySelector('#scene-controls');
  const reset = document.querySelector('#scene-reset');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 35);
  const rig = new THREE.Group();
  const filaments = makeFilaments();
  const orbits = makeOrbits();
  rig.add(filaments, orbits.group, makeDust());
  scene.add(rig);

  const pointer = new THREE.Vector2();
  const view = new THREE.Vector2();
  const rotationKeys = { ArrowLeft: [0, -0.22], ArrowRight: [0, 0.22], ArrowUp: [-0.18, 0], ArrowDown: [0.18, 0] };
  let drag;
  let paused = false;
  let playing = false;
  let visible = true;
  let contextLost = false;
  let manualFramePending = false;
  let elapsed = 0;
  let lastTime = null;

  function draw() {
    filaments.rotation.set(0.29 + Math.sin(elapsed * 0.26) * 0.27, -0.25 + elapsed * 0.14, 0.34 + elapsed * 0.07);
    orbits.group.rotation.y = 0.15 + Math.sin(elapsed * 0.22) * 0.3;
    orbits.satellites.forEach(({ dot, radius }, i) => {
      const phase = elapsed * (0.58 - i * 0.11) + i * 2;
      dot.position.set(Math.cos(phase) * radius, Math.sin(phase) * radius * 0.91, 0);
    });
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(frame.clientWidth, 1);
    const height = Math.max(frame.clientHeight, 1);
    camera.aspect = width / height;
    camera.position.z = 7.65 / Math.min(camera.aspect * 1.07, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    renderer.setSize(width, height, false);
    if (!contextLost) draw();
  }

  function animate(now) {
    if (lastTime !== null) elapsed += Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    rig.rotation.y += (view.y + pointer.x * 0.32 - rig.rotation.y) * 0.055;
    rig.rotation.x += (view.x - pointer.y * 0.23 - rig.rotation.x) * 0.055;
    draw();
  }

  function updatePlayback() {
    const canMove = !reducedMotion.matches && !contextLost;
    playing = canMove && !paused && visible && !document.hidden;
    lastTime = null;
    renderer.setAnimationLoop(playing ? animate : null);
    controls.hidden = contextLost;
    frame.tabIndex = contextLost ? -1 : 0;
    toggle.hidden = !canMove;
    toggle.textContent = paused ? 'Play animation' : 'Pause animation';
  }

  function rotateView(pitch, yaw) {
    view.x = THREE.MathUtils.clamp(view.x + pitch, -1.05, 1.05);
    view.y += yaw;
    pointer.set(0, 0);
    rig.rotation.set(view.x, view.y, 0);
    if (playing || contextLost || manualFramePending) return;
    manualFramePending = true;
    requestAnimationFrame(() => {
      manualFramePending = false;
      if (!playing && !contextLost) draw();
    });
  }

  function resetView() {
    view.set(0, 0);
    elapsed = 0;
    rotateView(0, 0);
  }

  frame.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    frame.setPointerCapture(event.pointerId);
    frame.classList.add('is-dragging');
    frame.focus({ preventScroll: true });
  });
  frame.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) {
      rotateView((event.clientY - drag.y) * 0.009, (event.clientX - drag.x) * 0.009);
      drag.x = event.clientX;
      drag.y = event.clientY;
      return;
    }
    if (event.pointerType === 'touch') return;
    const bounds = frame.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width - 0.5, (event.clientY - bounds.top) / bounds.height - 0.5);
  });
  frame.addEventListener('lostpointercapture', () => {
    drag = undefined;
    frame.classList.remove('is-dragging');
  });
  frame.addEventListener('pointerleave', () => pointer.set(0, 0));
  frame.addEventListener('keydown', event => {
    if (event.key === 'Home') {
      event.preventDefault();
      resetView();
    } else if (Object.hasOwn(rotationKeys, event.key)) {
      event.preventDefault();
      rotateView(...rotationKeys[event.key]);
    }
  });
  reset.addEventListener('click', resetView);
  toggle.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
  });
  reducedMotion.addEventListener('change', updatePlayback);
  document.addEventListener('visibilitychange', updatePlayback);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    stage.classList.remove('scene-ready');
    updatePlayback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    stage.classList.add('scene-ready');
    resize();
    updatePlayback();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(stage);
  new ResizeObserver(resize).observe(frame);

  resize();
  stage.classList.add('scene-ready');
  updatePlayback();
}
