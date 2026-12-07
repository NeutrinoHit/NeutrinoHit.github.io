import * as THREE from "three";
import { OrbitControls } from "../vendor/OrbitControls.js";

const EN = new URLSearchParams(location.search).get("lang") === "en";

const TEXT = {
  ru: {
    doc: "Угловой адаптер DN50 — NeutrinoHit",
    title: "Угловой адаптер DN50",
    lead: "Адаптер для слива стиральной и сушильной машин в канализационную трубу Ø50, напечатанный на 3D-принтере. Три варианта: модель вращается пальцем или мышью, щипок или колесо меняют масштаб.",
    tab: "Вариант",
    layers: "Показать слои печати (шаг утрирован)",
    download: "Скачать STL",
    hint: "Файл в том положении, в котором деталь печаталась.",
    home: "/ru/research.html#printer-3d",
    other: "EN",
    otherHref: "?lang=en",
    v: [
      "Штуцеры постоянного диаметра с тремя рёбрами: для стиральной машины Ø17.5 → 21 мм с шагом 8 мм, для сушильной Ø10 → 12 мм с шагом 6 мм. Печатался лицевой стороной вверх, штуцеры лежали на боку, и слои шли вдоль них. Тёк в штуцерах.",
      "Штуцеры длиннее, диаметр рёбер растёт к основанию: Ø19 → 22 мм для стиральной машины и Ø11.5 → 13.5 мм для сушильной. Печатался так же, слои снова шли вдоль штуцеров, и вода проходила под шлангом по бороздкам между ними.",
      "Штуцеры печатались стоя, каждый слой — кольцо вокруг штуцера. Семь рёбер: Ø20 → 22 мм с шагом 3.5 мм для стиральной машины и Ø11 → 12.75 мм с шагом 3.3 мм для сушильной, упор и гладкий поясок под хомут. Штуцеры не текут. Корпус Ø49.5 × 45 мм при этом лежит на боку, слои идут вдоль него, поэтому в раструбе его обматывают изолентой. PETG, слой 0.16 мм, 4 периметра, поддержки только со стола; на Bambu Lab P1S 3 ч 13 мин и 52.9 г.",
    ],
  },
  en: {
    doc: "Angled DN50 drain adapter — NeutrinoHit",
    title: "Angled DN50 drain adapter",
    lead: "A 3D-printed adapter that drains a washing machine and a tumble dryer into a 50 mm sewer pipe. Three versions: rotate the model with a finger or the mouse, pinch or scroll to zoom.",
    tab: "Version",
    layers: "Show print layers (spacing exaggerated)",
    download: "Download STL",
    hint: "The file is oriented as the part was printed.",
    home: "/en/research.html#printer-3d",
    other: "RU",
    otherHref: "?",
    v: [
      "Hose barbs of constant diameter with three ribs: 17.5 → 21 mm at an 8 mm pitch for the washing machine, 10 → 12 mm at a 6 mm pitch for the dryer. Printed front face up, so the barbs lay on their side and the layers ran along them. It leaked at the barbs.",
      "Longer barbs, rib diameter growing towards the root: 19 → 22 mm for the washing machine and 11.5 → 13.5 mm for the dryer. Printed the same way: the layers again ran along the barbs, and water passed under the hose along the grooves between them.",
      "The barbs were printed standing up, so every layer is a ring around the barb. Seven ribs: 20 → 22 mm at a 3.5 mm pitch for the washing machine and 11 → 12.75 mm at a 3.3 mm pitch for the dryer, plus a stop collar and a smooth band for the clamp. The barbs do not leak. The 49.5 × 45 mm body now lies on its side and its layers run along it, so it is wrapped in electrical tape inside the pipe socket. PETG, 0.16 mm layers, 4 walls, supports from the build plate only; 3 h 13 min and 52.9 g on a Bambu Lab P1S.",
    ],
  },
};
const T = EN ? TEXT.en : TEXT.ru;

// print frame -> installed frame (Z up, front face towards +Y)
const MODELS = [
  { file: "models/drain-adapter-dn50-v1.stl", rot: [-Math.PI / 2, 0, 0] },
  { file: "models/drain-adapter-dn50-v2.stl", rot: [-Math.PI / 2, 0, 0] },
  { file: "models/drain-adapter-dn50-v3.stl", rot: [0, Math.PI, 0] },
];
const LAYER = 1.5; // mm, exaggerated layer spacing for the stripes

const $ = (id) => document.getElementById(id);
document.documentElement.lang = EN ? "en" : "ru";
document.title = T.doc;
$("title").textContent = T.title;
$("lead").textContent = T.lead;
$("layers-label").textContent = T.layers;
$("download").textContent = T.download;
$("hint").textContent = T.hint;
$("home").href = T.home;
$("lang").textContent = T.other;
$("lang").href = T.otherHref;
document.querySelectorAll(".tabs button").forEach((b) => (b.textContent = `${T.tab} ${+b.dataset.v + 1}`));

// scene
const host = $("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeef1f4);
const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
camera.up.set(0, 0, 1);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a929c, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(-60, 80, 120);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.6);
fill.position.set(80, -40, -30);
scene.add(fill);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;

const uniforms = { uLayers: { value: 1 }, uStep: { value: LAYER } };
const material = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.55, metalness: 0.0 });
material.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying float vPrintZ;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPrintZ = position.z;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vPrintZ;\nuniform float uLayers;\nuniform float uStep;")
    .replace(
      "#include <color_fragment>",
      "#include <color_fragment>\nfloat w = fwidth(vPrintZ) / uStep;\nfloat s = pow(0.5 + 0.5 * cos(6.2831853 * vPrintZ / uStep), 3.0);\n" +
        "diffuseColor.rgb *= 1.0 - uLayers * 0.3 * s * clamp(1.0 - 2.0 * w, 0.0, 1.0);"
    );
};

function parseSTL(buffer) {
  const dv = new DataView(buffer);
  const n = dv.getUint32(80, true);
  const pos = new Float32Array(n * 9);
  for (let i = 0, o = 84; i < n; i++, o += 50) {
    for (let k = 0; k < 9; k++) pos[i * 9 + k] = dv.getFloat32(o + 12 + 4 * k, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const cache = new Map();
let mesh = null;
let current = -1;

async function show(i) {
  current = i;
  document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.v === i)));
  $("text").textContent = T.v[i];
  $("download").href = MODELS[i].file;
  if (!cache.has(i)) {
    const buf = await fetch(MODELS[i].file).then((r) => r.arrayBuffer());
    cache.set(i, parseSTL(buf));
  }
  if (current !== i) return;
  if (mesh) scene.remove(mesh);
  mesh = new THREE.Mesh(cache.get(i), material);
  mesh.rotation.set(...MODELS[i].rot);
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const c = box.getCenter(new THREE.Vector3());
  mesh.position.sub(c);
  scene.add(mesh);
  if (!controls.userMoved) frame();
}

function frame() {
  // the same view for every version: from the front, right and above
  const az = THREE.MathUtils.degToRad(58), el = THREE.MathUtils.degToRad(16);
  const d = 260;
  camera.position.set(d * Math.cos(el) * Math.cos(az), d * Math.cos(el) * Math.sin(az), d * Math.sin(el));
  controls.target.set(0, 0, 0);
  controls.update();
}
controls.addEventListener("start", () => (controls.userMoved = true));

document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => show(+b.dataset.v)));
$("layers").addEventListener("change", (e) => (uniforms.uLayers.value = e.target.checked ? 1 : 0));

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 28 : 30;
  // on wide screens the text panel is on the left: move the part to the right of it
  if (w > 760) camera.setViewOffset(w, h, -Math.min(235, w * 0.2), 0, w, h);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();
frame();
show(2);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
