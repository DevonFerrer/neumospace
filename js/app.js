// NeumoSpace — visor 3D (Three.js) e interfaz
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { exigirSesion, tomarAccionPendiente } from './auth.js';  // cuentas de estudiante (Supabase)
import { iniciarEvaluacion } from './evaluacion.js?v=12';           // autoevaluación con nota guardada
import { aplicarDanoTabaco, INFO_DANO, UMBRAL_VISIBLE } from './danoTabaco.js'; // pulmón de fumador
import './enfermedades.js';                                     // sección de enfermedades respiratorias

// ------------------------------------------------------------------ Datos anatómicos
const PARTES = {
  pulmon_derecho: {
    nombre: 'Pulmón derecho', corto: 'Pulmón der.', color: '#C9584A', dato: '3 lóbulos · 10 segmentos',
    desc: 'Es el más ancho y corto de los dos pulmones. Las fisuras horizontal y oblicua lo dividen en tres lóbulos: superior, medio e inferior. Aquí ocurre el intercambio de oxígeno y dióxido de carbono.',
    ubic: 'Ocupa el hemitórax derecho. Su base descansa sobre la cúpula derecha del diafragma, por encima del hígado, y recibe el bronquio principal derecho por el hilio pulmonar.',
    fuente: 'Moore, Dalley y Agur (2018). Anatomía con orientación clínica, 8.ª ed., cap. 4: Tórax.',
  },
  pulmon_izquierdo: {
    nombre: 'Pulmón izquierdo', corto: 'Pulmón izq.', color: '#B8473C', dato: '2 lóbulos · 8–10 segmentos',
    desc: 'Es más estrecho y largo que el derecho porque deja espacio al corazón. La fisura oblicua lo divide en dos lóbulos, superior e inferior; el superior incluye la língula.',
    ubic: 'Ocupa el hemitórax izquierdo. Su borde anterior presenta la escotadura cardíaca y su base se apoya sobre la cúpula izquierda del diafragma, en relación con el bazo y el estómago.',
    fuente: 'Moore, Dalley y Agur (2018). Anatomía con orientación clínica, 8.ª ed., cap. 4: Tórax.',
  },
  traquea: {
    nombre: 'Tráquea y bronquios', corto: 'Tráquea', color: '#E8B4A2', dato: '16–20 anillos cartilaginosos',
    desc: 'Conducto de anillos cartilaginosos en forma de C que lleva el aire desde la laringe hasta los pulmones. En la carina se divide en los bronquios principales, que se ramifican formando el árbol bronquial.',
    ubic: 'Va desde la vértebra C6 hasta T4–T5, por delante del esófago. El bronquio principal derecho es más corto, ancho y vertical que el izquierdo.',
    fuente: 'Moore, Dalley y Agur (2018). Anatomía con orientación clínica, 8.ª ed., cap. 4: Tórax.',
  },
  laringe: {
    nombre: 'Laringe e hioides', corto: 'Laringe', color: '#D4A08F', dato: '9 cartílagos',
    desc: 'Órgano que conecta la faringe con la tráquea. Protege la vía aérea durante la deglución y contiene las cuerdas vocales, responsables de la voz. Está suspendida del hueso hioides.',
    ubic: 'En la parte anterior del cuello, entre las vértebras C3 y C6. La membrana tirohioidea la une al hueso hioides, que sirve de anclaje a músculos del cuello y la lengua.',
    fuente: 'Latarjet y Ruiz Liard (2019). Anatomía humana, 5.ª ed., vol. 2: Laringe.',
  },
  glandula_tiroides: {
    nombre: 'Glándula tiroides', corto: 'Tiroides', color: '#9E3A33', dato: 'Istmo sobre los anillos 2–4',
    desc: 'Glándula endocrina con forma de mariposa que produce las hormonas tiroideas (T3 y T4), reguladoras del metabolismo. No forma parte de la vía aérea, pero es una relación anatómica clave de la tráquea.',
    ubic: 'Sus lóbulos rodean las caras anterior y lateral de la tráquea y la laringe; el istmo cruza por delante de los anillos traqueales 2.º a 4.º.',
    fuente: 'Latarjet y Ruiz Liard (2019). Anatomía humana, 5.ª ed., vol. 2: Glándula tiroides.',
  }
};
const ORDEN = ['pulmon_derecho', 'pulmon_izquierdo', 'traquea', 'laringe', 'glandula_tiroides'];
// Colores anatómicos para las piezas que vienen sin textura en el modelo
const COLORES_MATERIAL = {
  'Thyroid_gland.001':          { color: 0x8E2E2A, roughness: 0.5 },
  'Tussen_hyoid_en_thyroid.001':{ color: 0xC98A7B, roughness: 0.6 },
  'Hyoid_bone.001':             { color: 0xE6D9C4, roughness: 0.55 },
  'bronchi1.001':               { color: 0xD0604F, roughness: 0.45 },
  'Trachea_kraakbeen.001':      { color: 0xEBB8A6, roughness: 0.5 },
};
// Etiquetas flotantes: dónde apuntan (posición relativa dentro de la pieza)
const HOTSPOTS = [
  { parte: 'traquea',         rel: [0.5, 0.72, 0.5], sub: 'Ver ficha →' },
  { parte: 'laringe',         rel: [0.5, 0.5, 0.5],  sub: 'Ver ficha →' },
  { parte: 'pulmon_derecho',  rel: [0.35, 0.35, 0.5], sub: 'Ver ficha →' },
  { parte: 'pulmon_izquierdo',rel: [0.65, 0.4, 0.5], sub: 'Ver ficha →' },
];

// ------------------------------------------------------------------ Escena
const lienzo = document.getElementById('escena');
const hero = document.getElementById('inicio');

// «Explorar ahora» convierte la misma landing en un visor a pantalla completa con fondo negro.
// También se puede entrar directo con index.html?explorar=1[&parte=id]
const PARAMS = new URLSearchParams(location.search);
const MODO_VISOR = PARAMS.has('explorar');
if (MODO_VISOR) { document.body.classList.add('visor'); hero.classList.remove('presentacion'); hero.classList.add('explorando'); }
// Al abrir (o volver con el botón atrás) siempre se muestra la pantalla de inicio, arriba del todo
function irAlInicio() { window.scrollTo({ top: 0, behavior: 'instant' }); }
irAlInicio();
window.addEventListener('load', irAlInicio);
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  if (explorando && !MODO_VISOR) salirExploracion();
  irAlInicio();
});
// El visor 3D solo se abre con la sesión iniciada (registro con correo)
async function abrirVisor(parte) {
  window.scrollTo({ top: 0, behavior: 'instant' });
  const u = await exigirSesion('Inicia sesión o crea tu cuenta para explorar el modelo 3D.', 'explorar');
  if (!u) {
    if (!explorando) { document.body.classList.remove('visor'); hero.classList.add('presentacion'); hero.classList.remove('explorando'); }
    return;
  }
  entrarExploracion(parte);
}
// «Ver en 3D» desde los resultados de la autoevaluación
document.addEventListener('neumo:ver-parte', (e) => abrirVisor(e.detail));
// Al cerrar sesión se vuelve a la presentación
document.addEventListener('neumo:sesion-cerrada', () => { if (explorando) salirExploracion(); });
// ------------------------------------------------------------------ Compatibilidad (HU04)
// Si el navegador no puede mostrar gráficos 3D (WebGL), se avisa y no se inicia el visor.
function soportaWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
function mostrarAvisoCarga(titulo, texto, reintentar) {
  const caja = document.querySelector('#carga .carga-box');
  caja.classList.add('con-aviso');
  caja.querySelector('.carga-barra').style.display = 'none';
  document.getElementById('carga-txt').innerHTML =
    `<strong class="aviso-titulo">${titulo}</strong><span class="aviso-texto">${texto}</span>` +
    (reintentar ? '<button class="aviso-btn" id="btn-reintentar">Reintentar</button>' : '');
  if (reintentar) document.getElementById('btn-reintentar').onclick = () => location.reload();
}
if (!soportaWebGL()) {
  mostrarAvisoCarga('Tu navegador no es compatible',
    'NeumoSpace necesita gráficos 3D (WebGL). Abre el sitio en una versión reciente de Chrome, Edge, Firefox o Safari, o activa la aceleración por hardware.', false);
  throw new Error('WebGL no disponible: el visor 3D no se inicia.');
}
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const escena = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.55;

const camara = new THREE.PerspectiveCamera(26, 1, 0.01, 200);
const luzClave = new THREE.DirectionalLight(0xfff0e6, 2.4); luzClave.position.set(2.5, 3.5, 4);
const luzContra = new THREE.DirectionalLight(0xff2a4d, 3.2); luzContra.position.set(-3, 2, -4);
const luzContra2 = new THREE.DirectionalLight(0xff6f86, 1.4); luzContra2.position.set(3.5, -1, -3);
const hemi = new THREE.HemisphereLight(0xffffff, 0x2a0006, 0.45);
escena.add(luzClave, luzContra, luzContra2, hemi);

const modelo = new THREE.Group();
escena.add(modelo);

// Anillo 360° bajo el modelo
const anillo = new THREE.Mesh(
  new THREE.TorusGeometry(1.05, 0.004, 8, 160),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
);
anillo.rotation.x = Math.PI / 2;
const brillo = new THREE.Mesh(
  new THREE.CircleGeometry(1.05, 96),
  new THREE.MeshBasicMaterial({ color: 0xE81A40, transparent: true, opacity: 0.08, depthWrite: false })
);
brillo.rotation.x = -Math.PI / 2;
const base = new THREE.Group(); base.add(anillo, brillo); escena.add(base);

const controles = new OrbitControls(camara, lienzo);
controles.enableDamping = true; controles.dampingFactor = 0.07;
controles.enablePan = false; controles.enableZoom = false;
controles.autoRotate = true; controles.autoRotateSpeed = 1.6; // giro de la presentación (solo en el inicio)
controles.minPolarAngle = 0.45; controles.maxPolarAngle = 2.5;
controles.rotateSpeed = 0.7;
controles.enabled = false; // en la presentación el modelo solo gira; se activa al pulsar «Explorar ahora»
lienzo.style.touchAction = 'pan-y'; // en celular el deslizamiento vertical sigue haciendo scroll

// ------------------------------------------------------------------ Estado
const partes = {};          // id -> { nodo, mallas[], mats[] }
let seleccion = null, hover = null, aislada = null, etiquetas = true;
let explorando = false;                 // false = presentación, true = funciones activas
const transparentes = new Set();       // piezas que el usuario volvió transparentes en Capas
let nivelTransparencia = 0.75;          // 0 = sólido, 1 = invisible
const visibles = Object.fromEntries(ORDEN.map(id => [id, true]));
let distanciaBase = 6, distancia = 6, objetivoDeseado = new THREE.Vector3();
const miniaturas = {};
const hotspotsDOM = [];

// ------------------------------------------------------------------ Carga del modelo
const barra = document.getElementById('carga-progreso');
const textoCarga = document.getElementById('carga-txt');
const TAM_ESTIMADO = 4576612;
// Primero el archivo junto a la página (tu PC / hosting); si no existe, la copia publicada.
const RUTAS_MODELO = ['assets/modelos/pulmon.glb'];
function cargarModelo(i = 0) {
new GLTFLoader().load(RUTAS_MODELO[i], (gltf) => {
  prepararModelo(gltf.scene);
  generarMiniaturas();
  construirInterfaz();
  prepararRespiracion();
  prepararDespiece();
  if (MODO_VISOR) abrirVisor(PARTES[PARAMS.get('parte')] ? PARAMS.get('parte') : null);
  barra.style.width = '100%';
  textoCarga.textContent = 'Listo';
  setTimeout(() => document.getElementById('carga').classList.add('oculto'), 350);
  // Si volvemos de iniciar sesión con Google/GitHub, se retoma lo que el estudiante quería hacer
  tomarAccionPendiente().then(acc => {
    if (acc === 'explorar' && !MODO_VISOR) abrirVisor();
    if (acc === 'evaluar') iniciarEvaluacion();
    if (acc === 'fumador') verPulmonFumador();
  });
  // Llegadas desde «Mi progreso» (progreso.html): ?fumador=1 abre el pulmón de fumador, ?ficha=id la ficha de la enfermedad
  if (PARAMS.has('fumador') || PARAMS.has('ficha')) {
    const ficha = PARAMS.get('ficha');
    history.replaceState(null, '', location.pathname);
    if (ficha) setTimeout(() => document.dispatchEvent(new CustomEvent('neumo:ver-ficha', { detail: ficha })), 400);
    else verPulmonFumador();
  }
}, (xhr) => {
  const total = xhr.total || TAM_ESTIMADO;
  const p = Math.min(99, Math.round(xhr.loaded / total * 100));
  barra.style.width = p + '%';
  textoCarga.textContent = 'Cargando modelo 3D · ' + p + '%';
}, (err) => {
  if (i + 1 < RUTAS_MODELO.length) return cargarModelo(i + 1);
  console.error(err);
  mostrarAvisoCarga('No se pudo cargar el modelo 3D',
    'Revisa tu conexión a internet y vuelve a intentarlo.', true);
});
}
cargarModelo();

function prepararModelo(raiz) {
  // Centrar y escalar a 2.2 unidades de alto
  const caja = new THREE.Box3().setFromObject(raiz);
  const tam = caja.getSize(new THREE.Vector3());
  const centro = caja.getCenter(new THREE.Vector3());
  const s = 2.2 / tam.y;
  raiz.scale.multiplyScalar(s);
  raiz.position.sub(centro.multiplyScalar(s));
  modelo.add(raiz);
  modelo.updateMatrixWorld(true);

  for (const id of ORDEN) {
    const nodo = raiz.getObjectByName(id);
    if (!nodo) continue;
    const mallas = [], mats = [];
    nodo.traverse((o) => {
      if (!o.isMesh) return;
      const original = o.material;
      const conf = COLORES_MATERIAL[original.name];
      let m;
      if (conf) { m = new THREE.MeshStandardMaterial({ color: conf.color, roughness: conf.roughness, metalness: 0, side: THREE.DoubleSide }); m.name = original.name; }
      else { m = original.clone(); m.envMapIntensity = 0.9; }
      m.emissive = new THREE.Color(0xE81A40); m.emissiveIntensity = 0;
      o.material = m; o.userData.parte = id;
      mallas.push(o); mats.push(m);
    });
    partes[id] = { nodo, mallas, mats };
  }
  // Base del anillo a los pies del modelo
  const cajaFinal = new THREE.Box3().setFromObject(modelo);
  base.position.y = cajaFinal.min.y - 0.02;
  encuadrar(true);
  calcularAnclas();
  raizModelo = raiz;
  prepararAnclasDano();
}

// ------------------------------------------------------------------ Respiración
// Los pulmones se inflan y vuelven a su tamaño, escalando cada uno desde su propio centro.
const RESPIRACION = { periodo: 4.6, amplitud: 0.09 };    // segundos por ciclo · cuánto crecen (9 %)
const PULMONES = ['pulmon_derecho', 'pulmon_izquierdo'];
const respiran = [];     // { id, nodo, pos0, escala0, centro (en el padre), centroModelo }
let factorRespiracion = 1;

function prepararRespiracion() {
  for (const id of PULMONES) {
    const p = partes[id]; if (!p) continue;
    const nodo = p.nodo;
    const cMundo = new THREE.Box3().setFromObject(nodo).getCenter(new THREE.Vector3());
    respiran.push({
      id, nodo,
      pos0: nodo.position.clone(),
      escala0: nodo.scale.clone(),
      centro: nodo.parent.worldToLocal(cMundo.clone()),
      centroModelo: modelo.worldToLocal(cMundo.clone()),
    });
  }
}

function respirar(t) {
  // Inhalación algo más corta que la exhalación, con una pausa suave al final
  const fase = (t % RESPIRACION.periodo) / RESPIRACION.periodo;
  const curva = fase < 0.42 ? Math.sin((fase / 0.42) * Math.PI / 2)
                            : Math.cos(((fase - 0.42) / 0.58) * Math.PI / 2);
  factorRespiracion = 1 + RESPIRACION.amplitud * curva * curva;
  for (const r of respiran) {
    const k = factorRespiracion;
    r.nodo.scale.copy(r.escala0).multiplyScalar(k);
    r.nodo.position.copy(r.pos0).sub(r.centro).multiplyScalar(k).add(r.centro);
  }
}

// Encuadre según pantalla: en celular (vertical) la cámara se aleja para que entre el ancho del modelo,
// y en modo exploración se acerca más porque ya no están el título ni el texto.
function alturaObjetivo() {
  const aspecto = camara.aspect || 1;
  if (aspecto >= 1) return -0.18;
  return (explorando ? -0.06 : -0.32) + desplazamientoPanel();
}
// En celular los paneles ocupan la mitad de abajo: el modelo sube y se aleja un poco para seguir visible
function hayPanelAbierto() {
  return ['panel-capas', 'panel-info', 'panel-enfermedad'].some(id => !document.getElementById(id).classList.contains('cerrado'));
}
function desplazamientoPanel() {
  return ((camara.aspect || 1) < 1 && explorando && hayPanelAbierto()) ? -0.6 : 0;
}
function reencuadrarPorPanel() {
  hero.classList.toggle('con-panel', hayPanelAbierto());
  if ((camara.aspect || 1) >= 1 || !explorando) return;
  if (seleccion && partes[seleccion]) {
    const c = new THREE.Box3().setFromObject(partes[seleccion].nodo).getCenter(new THREE.Vector3());
    objetivoDeseado.set(c.x * 0.3, alturaObjetivo(), c.z * 0.3);
  } else objetivoDeseado.set(0, alturaObjetivo(), 0);
  distancia = distanciaBase * (desplazamientoPanel() ? 1.18 : 1);
}
function factorDistancia() {
  const aspecto = camara.aspect || 1;
  if (aspecto >= 1) return 1;
  return explorando ? Math.min(1.62, 1 / aspecto * 0.8) : Math.min(1.9, 1 / aspecto * 0.95);
}
// ------------------------------------------------------------------ Despiece (desarmar y armar)
// Al pulsar «Explorar ahora» las cinco piezas se separan hacia afuera, se quedan un momento
// separadas y vuelven a su sitio. Cada pieza se mueve en su propia dirección.
const DESPIECE = {
  duracionSalida: 1.1,   // segundos que tarda en desarmarse
  pausa: 0.6,            // segundos que se queda desarmado
  duracionVuelta: 1.2,   // segundos que tarda en armarse
  distancia: 0.62,       // cuánto se separa cada pieza (el modelo mide 2.2 de alto)
};
// Dirección de salida de cada pieza (x: lado, y: arriba, z: hacia la cámara)
const DIRECCION_DESPIECE = {
  laringe: [0, 0.55, 1],
  glandula_tiroides: [0, -0.15, 1],
  traquea: [0, 0.25, -0.9],
};
const despiece = [];          // { id, nodo, pos0, desplazamiento (en el padre), desplazamientoModelo }
let tiempoDespiece = -1;      // -1 = sin animación; si no, segundos desde que empezó
let factorDespiece = 0;       // 0 = armado, 1 = totalmente desarmado
let desarmado = false;        // estado elegido con el botón «Desarmar / Armar»
let transicion = null;        // { desde, hasta, t, dur } mientras se arma o desarma con el botón

function prepararDespiece() {
  const centroModelo = new THREE.Box3().setFromObject(modelo).getCenter(new THREE.Vector3());
  for (const id of ORDEN) {
    const p = partes[id]; if (!p) continue;
    const c = new THREE.Box3().setFromObject(p.nodo).getCenter(new THREE.Vector3());
    let dir;
    if (DIRECCION_DESPIECE[id]) dir = new THREE.Vector3(...DIRECCION_DESPIECE[id]);
    else { dir = c.clone().sub(centroModelo); dir.y *= 0.25; dir.z += 0.12; } // pulmones: hacia su lado
    dir.normalize().multiplyScalar(DESPIECE.distancia);
    // pasar el desplazamiento del mundo al espacio local del padre de la pieza
    const a = p.nodo.parent.worldToLocal(c.clone());
    const b = p.nodo.parent.worldToLocal(c.clone().add(dir));
    const am = modelo.worldToLocal(c.clone()), bm = modelo.worldToLocal(c.clone().add(dir));
    despiece.push({ id, nodo: p.nodo, pos0: p.nodo.position.clone(), desplazamiento: b.sub(a), desplazamientoModelo: bm.sub(am) });
  }
}

function iniciarDespiece() {
  if (!despiece.length) return;
  desarmado = false; transicion = null; actualizarBotonDespiece();
  tiempoDespiece = 0;
  hero.classList.add('despiezando'); // oculta las etiquetas mientras las piezas se mueven
}

const suave = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease-in-out
function actualizarDespiece(dt) {
  if (tiempoDespiece >= 0) {
    tiempoDespiece += dt;
    const { duracionSalida: a, pausa: b, duracionVuelta: c } = DESPIECE;
    const t = tiempoDespiece;
    if (t < a) factorDespiece = 1 - Math.pow(1 - t / a, 3);           // sale rápido y frena
    else if (t < a + b) factorDespiece = 1;
    else if (t < a + b + c) factorDespiece = 1 - suave((t - a - b) / c); // vuelve suave
    else { factorDespiece = 0; tiempoDespiece = -1; hero.classList.remove('despiezando'); }
  } else if (transicion) {                                             // armar/desarmar con el botón
    transicion.t += dt;
    const k = Math.min(1, transicion.t / transicion.dur);
    factorDespiece = transicion.desde + (transicion.hasta - transicion.desde) * suave(k);
    if (k >= 1) transicion = null;
  }
  for (const d of despiece) {
    const r = respiran.find(x => x.id === d.id);
    if (!r) d.nodo.position.copy(d.pos0);          // los pulmones ya se colocaron en respirar()
    d.nodo.position.addScaledVector(d.desplazamiento, factorDespiece);
  }
}

// Botón «Desarmar / Armar»: separa las piezas y las deja así hasta volver a pulsarlo
function alternarDespiece(forzar) {
  if (!despiece.length) return;
  desarmado = typeof forzar === 'boolean' ? forzar : !desarmado;
  if (tiempoDespiece >= 0) { tiempoDespiece = -1; hero.classList.remove('despiezando'); } // corta la animación de entrada
  transicion = { desde: factorDespiece, hasta: desarmado ? 1 : 0, t: 0, dur: desarmado ? 1.0 : 1.1 };
  actualizarBotonDespiece();
  if (typeof forzar !== 'boolean') aviso(desarmado ? 'Pulmón desarmado: toca cada pieza para ver su ficha' : 'Pulmón armado');
}
function actualizarBotonDespiece() {
  const b = document.getElementById('btn-despiece'); if (!b) return;
  b.classList.toggle('on', desarmado);
  b.title = desarmado ? 'Armar' : 'Desarmar';
  b.querySelector('.lbl').textContent = desarmado ? 'Armar' : 'Desarmar';
}

// ------------------------------------------------------------------ Vistas predefinidas (HU21)
// theta: giro alrededor del modelo (0 = de frente) · phi: inclinación (pequeño = desde arriba)
const VISTAS = {
  frente:    { nombre: 'Frente',    theta: 0,            phi: Math.PI / 2 },
  atras:     { nombre: 'Atrás',     theta: Math.PI,      phi: Math.PI / 2 },
  derecha:   { nombre: 'Derecha',   theta: -Math.PI / 2, phi: Math.PI / 2 },  // lado derecho del paciente
  izquierda: { nombre: 'Izquierda', theta: Math.PI / 2,  phi: Math.PI / 2 },
  arriba:    { nombre: 'Arriba',    theta: 0,            phi: 0.5 },
};
let vistaDeseada = null;   // { theta, phi } mientras la cámara se mueve hacia una vista
function irAVista(id) {
  const vst = VISTAS[id]; if (!vst) return;
  controles.autoRotate = false; rotarA = null;
  vistaDeseada = { theta: vst.theta, phi: vst.phi };
  document.querySelectorAll('[data-vista]').forEach(b => b.classList.toggle('on', b.dataset.vista === id));
  aviso('Vista: ' + vst.nombre);
}
const _esf = new THREE.Spherical();
function moverHaciaVista(off, dt) {
  if (!vistaDeseada) return;
  _esf.setFromVector3(off);
  const k = 1 - Math.pow(0.004, dt);
  let dT = vistaDeseada.theta - _esf.theta;
  dT = Math.atan2(Math.sin(dT), Math.cos(dT));            // camino más corto
  _esf.theta += dT * k;
  _esf.phi += (vistaDeseada.phi - _esf.phi) * k;
  off.setFromSpherical(_esf);
  if (Math.abs(dT) < 0.002 && Math.abs(vistaDeseada.phi - _esf.phi) < 0.002) vistaDeseada = null;
}

function encuadrar(inmediato) {
  const fov = THREE.MathUtils.degToRad(camara.fov);
  distanciaBase = (1.62 / Math.tan(fov / 2)) * factorDistancia();
  distancia = distanciaBase;
  objetivoDeseado.set(0, alturaObjetivo(), 0);
  if (inmediato) {
    controles.target.copy(objetivoDeseado);
    camara.position.set(0, 0.25, distancia).add(controles.target);
    camara.lookAt(controles.target);
  }
}

// Punto de cada etiqueta sobre la superficie del modelo (lanzando un rayo desde el frente)
function calcularAnclas() {
  const ray = new THREE.Raycaster();
  for (const h of HOTSPOTS) {
    const p = partes[h.parte]; if (!p) continue;
    const caja = new THREE.Box3().setFromObject(p.nodo);
    const objetivo = new THREE.Vector3(
      THREE.MathUtils.lerp(caja.min.x, caja.max.x, h.rel[0]),
      THREE.MathUtils.lerp(caja.min.y, caja.max.y, h.rel[1]),
      THREE.MathUtils.lerp(caja.min.z, caja.max.z, h.rel[2]));
    const origen = new THREE.Vector3(objetivo.x, objetivo.y, caja.max.z + 5);
    ray.set(origen, new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObjects(p.mallas, false)[0];
    const punto = hit ? hit.point : objetivo;
    const normal = hit && hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 0, 1);
    h.local = modelo.worldToLocal(punto.clone());
    h.normal = normal;
  }
}

// ------------------------------------------------------------------ Miniaturas de cada pieza (renderizadas del propio modelo)
function generarMiniaturas() {
  const r2 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r2.setSize(320, 320); r2.setPixelRatio(1);
  r2.outputColorSpace = THREE.SRGBColorSpace; r2.toneMapping = THREE.ACESFilmicToneMapping; r2.toneMappingExposure = 1.1;
  const pm2 = new THREE.PMREMGenerator(r2);
  const env2 = pm2.fromScene(new RoomEnvironment(), 0.04).texture;
  const envAnterior = escena.environment; escena.environment = env2; base.visible = false;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
  const foto = (ids) => {
    for (const id of ORDEN) if (partes[id]) partes[id].nodo.visible = ids.includes(id);
    const caja = new THREE.Box3();
    ids.forEach(id => partes[id] && caja.expandByObject(partes[id].nodo));
    const c = caja.getCenter(new THREE.Vector3()), t = caja.getSize(new THREE.Vector3());
    const d = Math.max(t.x, t.y) / 2 / Math.tan(THREE.MathUtils.degToRad(14)) * 1.18;
    cam.position.set(c.x + d * 0.18, c.y + d * 0.08, c.z + d); cam.lookAt(c);
    r2.render(escena, cam);
    return r2.domElement.toDataURL('image/png');
  };
  for (const id of ORDEN) if (partes[id]) miniaturas[id] = foto([id]);
  miniaturas.todo = foto(ORDEN.filter(id => partes[id]));
  for (const id of ORDEN) if (partes[id]) partes[id].nodo.visible = true;
  escena.environment = envAnterior; base.visible = true;
  env2.dispose(); pm2.dispose(); r2.dispose(); r2.forceContextLoss();
}

// ------------------------------------------------------------------ Interfaz
const $ = (s) => document.querySelector(s);
const ICONO_OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>';
const ICONO_OJO_NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="m2 2 20 20"/></svg>';
const ICONO_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const FLECHA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

function construirControlesExtra() {
  // Vistas predefinidas dentro del panel de controles (HU21, HU22)
  const rango = document.querySelector('#panel-capas .rango');
  const bloque = document.createElement('div');
  bloque.className = 'vistas';
  bloque.innerHTML = '<label>Vistas</label><div class="vistas-btns">' +
    Object.entries(VISTAS).map(([id, vst]) => `<button data-vista="${id}">${vst.nombre}</button>`).join('') + '</div>';
  rango.parentNode.insertBefore(bloque, rango);
  bloque.addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (b) irAVista(b.dataset.vista); });
  // Fuente académica en la ficha de cada estructura (HU18)
  const fuente = document.createElement('p');
  fuente.id = 'info-fuente';
  document.getElementById('info-ubic').after(fuente);
}

function construirInterfaz() {
  construirControlesExtra();
  // Selector "¿Qué quieres explorar?"
  const exp = $('#explorar');
  exp.innerHTML = ORDEN.filter(id => partes[id]).map(id =>
    `<button data-parte="${id}" aria-label="${PARTES[id].nombre}"><img src="${miniaturas[id]}" alt=""><span class="tip">${PARTES[id].corto}</span></button>`).join('');
  exp.addEventListener('click', (e) => { const b = e.target.closest('[data-parte]'); if (b) seleccionar(b.dataset.parte); });

  // Etiquetas flotantes
  const cont = $('#hotspots');
  for (const h of HOTSPOTS) {
    if (!partes[h.parte]) continue;
    const el = document.createElement('div');
    el.className = 'hs der';
    el.innerHTML = `<div class="punto"></div><div class="tarjeta"><img src="${miniaturas[h.parte]}" alt=""><div><b>${PARTES[h.parte].corto}</b><small>${h.sub}</small></div></div>`;
    el.addEventListener('click', () => seleccionar(h.parte));
    cont.appendChild(el);
    hotspotsDOM.push({ h, el });
  }

  // Capas
  // Cada fila: clic = alterna sólido/transparente (una por una); ojo = mostrar/ocultar
  $('#lista-capas').innerHTML = ORDEN.filter(id => partes[id]).map(id =>
    `<div class="capa" data-capa="${id}" role="button" tabindex="0"><span class="muestra" style="background:${PARTES[id].color}"></span><span class="n">${PARTES[id].nombre}</span><span class="estado">Sólido</span><button class="ojo" data-ojo="${id}" title="Mostrar u ocultar">${ICONO_OJO}</button></div>`).join('');
  $('#lista-capas').addEventListener('click', (e) => {
    const ojo = e.target.closest('[data-ojo]');
    if (ojo) { const id = ojo.dataset.ojo; visibles[id] = !visibles[id]; aislada = null; aplicarVisibilidad(); actualizarCapas(); return; }
    const fila = e.target.closest('[data-capa]'); if (!fila) return;
    alternarTransparencia(fila.dataset.capa);
  });

  // Tarjetas de la sección Estructuras
  $('#grid-est').innerHTML = ORDEN.filter(id => partes[id]).map((id, i) =>
    `<article class="est rev"><span class="ix">0${i + 1}</span><img src="${miniaturas[id]}" alt="${PARTES[id].nombre}"><h3>${PARTES[id].nombre}</h3><span class="d">${PARTES[id].dato}</span><p>${PARTES[id].desc}</p><button data-ver="${id}">Ver en 3D ${FLECHA}</button></article>`).join('');
  $('#grid-est').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ver]'); if (!b) return;
    abrirVisor(b.dataset.ver);
  });
  document.querySelectorAll('[data-thumb]').forEach(img => img.src = miniaturas[img.dataset.thumb] || '');
  observarRevelado();
}

function seleccionar(id) {
  if (!partes[id]) return;
  seleccion = id;
  controles.autoRotate = false;
  if (!visibles[id]) { visibles[id] = true; actualizarCapas(); }
  if (aislada && aislada !== id) aislada = id;
  aplicarVisibilidad();
  const P = PARTES[id];
  $('#info-img').src = miniaturas[id];
  $('#info-nombre').textContent = P.nombre;
  $('#info-dato').textContent = P.dato;
  $('#info-desc').textContent = P.desc;
  $('#info-ubic').textContent = P.ubic;
  $('#info-fuente').textContent = 'Fuente: ' + P.fuente;
  pintarInfoDanoParte();
  if ((camara.aspect || 1) < 1) cerrarPanel('panel-enfermedad');   // en celular los paneles se encimarían
  $('#btn-aislar').textContent = aislada ? 'Mostrar todo' : 'Aislar';
  abrirPanel('panel-info');
  $('#hero-der').classList.add('escondido');
  document.querySelectorAll('#explorar [data-parte]').forEach(b => b.classList.toggle('activo', b.dataset.parte === id));
  // Llevar el centro de giro hacia la pieza
  const c = new THREE.Box3().setFromObject(partes[id].nodo).getCenter(new THREE.Vector3());
  // En celular con el panel abierto se mantiene el modelo completo arriba del panel
  if (desplazamientoPanel()) { objetivoDeseado.set(c.x * 0.3, alturaObjetivo(), c.z * 0.3); distancia = distanciaBase * 1.18; }
  else objetivoDeseado.set(c.x * 0.5, c.y * 0.6, c.z * 0.5);
  aplicarResaltado();
}

function deseleccionar() {
  seleccion = null;
  cerrarPanel('panel-info');
  $('#hero-der').classList.remove('escondido');
  document.querySelectorAll('#explorar [data-parte]').forEach(b => b.classList.remove('activo'));
  objetivoDeseado.set(0, alturaObjetivo(), 0);
  aplicarResaltado();
}

function aplicarResaltado() {
  for (const id of ORDEN) {
    const p = partes[id]; if (!p) continue;
    let k = id === seleccion ? 0.32 : id === hover ? 0.14 : 0;
    // Con el pulmón de fumador el brillo rojo se suaviza para no tapar el daño (antes el pulmón elegido se veía sano)
    if (id.startsWith('pulmon_') && nivelDano > 0) k *= 1 - 0.9 * nivelDano;
    p.mats.forEach(m => { m.emissiveIntensity = k; });
  }
}

function aplicarVisibilidad() {
  for (const id of ORDEN) {
    const p = partes[id]; if (!p) continue;
    p.nodo.visible = aislada ? id === aislada : visibles[id];
  }
}

// Opacidad por pieza: solo las marcadas en Capas se vuelven transparentes
function aplicarOpacidad() {
  for (const id of ORDEN) {
    const p = partes[id]; if (!p) continue;
    const v = transparentes.has(id) ? 1 - nivelTransparencia : 1;
    const t = v < 0.999;
    p.mats.forEach(m => {
      if (m.transparent !== t) m.needsUpdate = true;
      m.transparent = t; m.opacity = v; m.depthWrite = !t;
    });
    p.mallas.forEach(mm => { mm.renderOrder = t ? 2 : 0; }); // las transparentes se dibujan al final
  }
}

function alternarTransparencia(id) {
  if (!partes[id]) return;
  if (transparentes.has(id)) transparentes.delete(id); else transparentes.add(id);
  if (!visibles[id]) visibles[id] = true;
  aislada = null; aplicarVisibilidad(); aplicarOpacidad(); actualizarCapas();
  aviso(`${PARTES[id].corto}: ${transparentes.has(id) ? 'transparente' : 'sólido'}`);
}

function actualizarCapas() {
  document.querySelectorAll('#lista-capas [data-capa]').forEach(f => {
    const id = f.dataset.capa, tr = transparentes.has(id), vis = aislada ? id === aislada : visibles[id];
    f.classList.toggle('transp', tr); f.classList.toggle('oculta', !vis);
    f.querySelector('.estado').textContent = !vis ? 'Oculto' : tr ? 'Transparente' : 'Sólido';
    f.querySelector('.ojo').innerHTML = vis ? ICONO_OJO : ICONO_OJO_NO;
  });
}

// ------------------------------------------------------------------ Presentación ↔ Exploración
function entrarExploracion(parte) {
  if (!explorando) {
    explorando = true;
    document.body.classList.add('visor');
    hero.classList.remove('presentacion'); hero.classList.add('explorando');
    controles.enabled = true;
    controles.autoRotate = false; rotarA = 0; // gira suavemente al frente
    encuadrar(false);                          // en celular acerca el modelo al entrar
    iniciarDespiece();                         // el pulmón se desarma y se vuelve a armar
    aviso('Modo exploración: gira, acerca y toca cualquier estructura');
  }
  if (parte) seleccionar(parte);
}

function salirExploracion() {
  explorando = false;
  deseleccionar(); cerrarPanel('panel-capas');
  aislada = null; ORDEN.forEach(id => visibles[id] = true); transparentes.clear();
  aplicarVisibilidad(); aplicarOpacidad(); actualizarCapas();
  hover = null; aplicarResaltado();
  cerrarPanel('panel-enfermedad'); volverASano(true);
  if (desarmado || factorDespiece) alternarDespiece(false); // al salir el pulmón vuelve a armarse
  hero.classList.add('presentacion'); hero.classList.remove('explorando');
  encuadrar(false);
  document.body.classList.remove('visor');
  controles.enabled = false; controles.autoRotate = true;
}

// Capas y Enfermedad comparten el lado izquierdo: abrir uno cierra el otro
const BOTON_PANEL = { 'panel-capas': 'btn-capas', 'panel-enfermedad': 'btn-enfermedad' };
function abrirPanel(id) {
  if (id === 'panel-capas') cerrarPanel('panel-enfermedad');
  if (id === 'panel-enfermedad') cerrarPanel('panel-capas');
  $('#' + id).classList.remove('cerrado'); if (BOTON_PANEL[id]) $('#' + BOTON_PANEL[id]).classList.add('on'); reencuadrarPorPanel();
}
function cerrarPanel(id) { $('#' + id).classList.add('cerrado'); if (BOTON_PANEL[id]) $('#' + BOTON_PANEL[id]).classList.remove('on'); reencuadrarPorPanel(); }

let tAviso;
function aviso(txt) { const a = $('#aviso'); a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2600); }

// Botones
$('#btn-capas').onclick = () => $('#panel-capas').classList.contains('cerrado') ? abrirPanel('panel-capas') : cerrarPanel('panel-capas');
$('#btn-etiquetas').onclick = (e) => { etiquetas = !etiquetas; e.currentTarget.classList.toggle('on', etiquetas); };
$('#btn-acercar').onclick = () => { distancia = Math.max(distanciaBase * 0.45, distancia * 0.82); };
$('#btn-alejar').onclick = () => { distancia = Math.min(distanciaBase * 1.6, distancia / 0.82); };
$('#btn-despiece').onclick = () => alternarDespiece();
// Restablecer (HU16): posición, zoom, visibilidad, transparencia y piezas armadas como al inicio
$('#btn-reset').onclick = () => {
  distancia = distanciaBase; aislada = null; deseleccionar();
  ORDEN.forEach(id => visibles[id] = true); transparentes.clear();
  aplicarVisibilidad(); aplicarOpacidad(); actualizarCapas();
  if (desarmado || factorDespiece) alternarDespiece(false);
  volverASano(true);
  vistaDeseada = { theta: 0, phi: Math.PI / 2 };
  document.querySelectorAll('[data-vista]').forEach(b => b.classList.toggle('on', b.dataset.vista === 'frente'));
  controles.autoRotate = false; rotarA = null;
  aviso('Vista restablecida');
};
$('#btn-cerrar-info').onclick = deseleccionar;
$('#btn-aislar').onclick = () => {
  if (!seleccion) return;
  aislada = aislada ? null : seleccion;
  $('#btn-aislar').textContent = aislada ? 'Mostrar todo' : 'Aislar';
  aplicarVisibilidad(); actualizarCapas();
};
$('#mostrar-todo').onclick = () => {
  aislada = null; ORDEN.forEach(id => visibles[id] = true); transparentes.clear();
  aplicarOpacidad(); aplicarVisibilidad(); actualizarCapas();
  aviso('Capas restablecidas');
};
$('#transparencia').oninput = (e) => {
  const v = +e.target.value;
  e.target.style.setProperty('--v', ((v - 10) / 85 * 100) + '%'); $('#valor-transp').textContent = v + '%';
  nivelTransparencia = v / 100; aplicarOpacidad();
};
$('#btn-salir').onclick = salirExploracion; // vuelve a la presentación en la misma página
// El logo siempre regresa al inicio: sale del modo exploración y sube al principio de la página
$('#logo').addEventListener('click', (e) => {
  e.preventDefault();
  if (explorando) salirExploracion();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
document.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => b.dataset.cerrar === 'panel-info' ? deseleccionar() : cerrarPanel(b.dataset.cerrar));
document.querySelector('[data-accion="explorar"]').addEventListener('click', (e) => { e.preventDefault(); abrirVisor(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && explorando) { deseleccionar(); cerrarPanel('panel-capas'); cerrarPanel('panel-enfermedad'); } });

// Zoom con Ctrl + rueda (la rueda sola hace scroll de la página)
lienzo.addEventListener('wheel', (e) => {
  if (!e.ctrlKey || !explorando) return;
  e.preventDefault();
  distancia = THREE.MathUtils.clamp(distancia * (e.deltaY > 0 ? 1.08 : 0.92), distanciaBase * 0.45, distanciaBase * 1.6);
}, { passive: false });
// Pellizco en pantallas táctiles
const toques = new Map(); let distPellizco = 0;
lienzo.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') toques.set(e.pointerId, e); });
lienzo.addEventListener('pointerup', (e) => toques.delete(e.pointerId));
lienzo.addEventListener('pointercancel', (e) => toques.delete(e.pointerId));
lienzo.addEventListener('pointermove', (e) => {
  if (!explorando || e.pointerType !== 'touch' || !toques.has(e.pointerId)) return;
  toques.set(e.pointerId, e);
  if (toques.size === 2) {
    const [a, b] = [...toques.values()];
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (distPellizco) distancia = THREE.MathUtils.clamp(distancia * distPellizco / d, distanciaBase * 0.45, distanciaBase * 1.6);
    distPellizco = d;
  } else distPellizco = 0;
});

// Selección y hover con el puntero
const raycaster = new THREE.Raycaster(); const puntero = new THREE.Vector2();
let inicioClic = null, rotarA = null;
function parteBajo(x, y) {
  const r = lienzo.getBoundingClientRect();
  puntero.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(puntero, camara);
  const mallas = ORDEN.flatMap(id => partes[id] && partes[id].nodo.visible ? partes[id].mallas : []);
  const hit = raycaster.intersectObjects(mallas, false)[0];
  return hit ? hit.object.userData.parte : null;
}
lienzo.addEventListener('pointerdown', (e) => { if (!explorando) return; inicioClic = { x: e.clientX, y: e.clientY, t: performance.now() }; controles.autoRotate = false; });
lienzo.addEventListener('pointerup', (e) => {
  if (!inicioClic || tiempoDespiece >= 0) { inicioClic = null; return; }
  const mov = Math.hypot(e.clientX - inicioClic.x, e.clientY - inicioClic.y);
  if (mov < 6 && performance.now() - inicioClic.t < 400) {
    const id = parteBajo(e.clientX, e.clientY);
    if (id) seleccionar(id); else if (seleccion) deseleccionar();
  }
  inicioClic = null;
});
let ultimoHover = 0;
lienzo.addEventListener('pointermove', (e) => {
  if (!explorando || e.pointerType === 'touch' || inicioClic) return;
  const ahora = performance.now(); if (ahora - ultimoHover < 50) return; ultimoHover = ahora;
  const id = parteBajo(e.clientX, e.clientY);
  if (id !== hover) { hover = id; lienzo.style.cursor = id ? 'pointer' : 'grab'; aplicarResaltado(); }
});


// ------------------------------------------------------------------ Enfermedad: pulmón de fumador
// Es el mismo modelo: solo cambia el material (texturas de daño). Por eso siguen funcionando
// el giro, el zoom, las capas, la transparencia, el despiece, la respiración y la selección.
let raizModelo = null;
let dano = null;                 // controlador de danoTabaco.js (se crea la primera vez que se usa)
let cargandoDano = null;
let nivelDano = 0;
const anclasDano = [];           // { d, ancla, el }
const ETAPAS_DANO = [            // qué aparece en cada tramo del daño (según danoTabaco.js)
  { id: 'alquitran', desde: 0.05, nombre: 'Alquitrán en tráquea y bronquios', texto: 'El humo tiñe de amarillo-marrón las vías respiratorias. Toca para saber más.' },
  { id: 'Antracosis', desde: UMBRAL_VISIBLE.Antracosis, nombre: 'Antracosis', texto: 'Manchas negras de carbón en el tejido. Toca para saber más.' },
  { id: 'Enfisema', desde: UMBRAL_VISIBLE.Enfisema, nombre: 'Enfisema', texto: 'Se destruyen alvéolos y aparecen bullas, sobre todo arriba. Toca para saber más.' },
];

// Anclas de los puntos de información: se cuelgan de cada pulmón para que lo sigan al respirar y al desarmarse
function prepararAnclasDano() {
  fetch('assets/datos/hotspots_dano.json').then(r => r.json()).then((datos) => {
    raizModelo.updateMatrixWorld(true);
    const cont = $('#hotspots');
    for (const d of datos) {
      const pulmon = partes['pulmon_' + d.pulmon]; if (!pulmon) continue;
      const mundo = raizModelo.localToWorld(new THREE.Vector3().fromArray(d.posicion));
      const ancla = new THREE.Object3D();
      ancla.position.copy(pulmon.nodo.worldToLocal(mundo.clone()));
      pulmon.nodo.add(ancla);
      // normal (para ocultar el punto cuando queda detrás del pulmón)
      const n = new THREE.Vector3().fromArray(d.normal).transformDirection(raizModelo.matrixWorld);
      ancla.userData.normalMundo = n; ancla.userData.normalLocal = n.clone().transformDirection(pulmon.nodo.matrixWorld.clone().invert());
      const el = document.createElement('div');
      el.className = 'hs hs-dano oculto';
      const info = INFO_DANO[d.tipo];
      el.innerHTML = `<div class="punto"></div><div class="tarjeta"><div><b>${info.titulo}</b><small>Pulmón ${d.pulmon}</small></div></div>`;
      el.addEventListener('click', () => mostrarInfoDano(d.tipo));
      cont.appendChild(el);
      anclasDano.push({ d, ancla, el });
    }
  }).catch((e) => console.warn('[NeumoSpace] No se cargaron los puntos de daño', e));
}

async function asegurarDano() {
  if (dano) return dano;
  if (!cargandoDano) {
    $('#dano-estado').textContent = 'Cargando texturas del pulmón de fumador…';
    cargandoDano = aplicarDanoTabaco(raizModelo, { rutaTexturas: 'assets/texturas/', renderer }).then((c) => {
      dano = c;
      dano.onCambio((v) => { nivelDano = v; pintarNivelDano(); });
      $('#dano-estado').textContent = '';
      return c;
    }).catch((e) => {
      console.error(e); cargandoDano = null;
      $('#dano-estado').textContent = 'No se pudieron cargar las texturas. Revisa tu conexión.';
      throw e;
    });
  }
  return cargandoDano;
}

function pintarNivelDano() {
  const pct = Math.round(nivelDano * 100);
  const r = $('#nivel-dano');
  if (r && +r.value !== pct) r.value = pct;
  if (r) r.style.setProperty('--v', pct + '%');
  $('#valor-dano').textContent = pct + '%';
  document.querySelectorAll('#etapas-dano [data-etapa]').forEach(li => {
    const e = ETAPAS_DANO.find(x => x.id === li.dataset.etapa);
    li.classList.toggle('activa', nivelDano >= e.desde);
  });
  $('#btn-modo-sano').classList.toggle('on', nivelDano < 0.5);
  $('#btn-modo-fumador').classList.toggle('on', nivelDano >= 0.5);
  hero.classList.toggle('con-dano', nivelDano > 0.02);
  if (seleccion) pintarInfoDanoParte();
  if (seleccion || hover) aplicarResaltado();
}

function mostrarInfoDano(tipo) {
  const info = INFO_DANO[tipo] || (tipo === 'alquitran' && { titulo: 'Alquitrán en tráquea y bronquios', texto: TEXTO_ALQUITRAN }); if (!info) return;
  if ((camara.aspect || 1) < 1 && seleccion) deseleccionar();
  if ($('#panel-enfermedad').classList.contains('cerrado')) abrirPanel('panel-enfermedad');
  const caja = $('#dano-detalle');
  caja.innerHTML = `<button class="x-mini" aria-label="Cerrar explicación">×</button><b>${info.titulo}</b><p>${info.texto}</p>`;
  caja.querySelector('.x-mini').onclick = () => { caja.hidden = true; marcarEtapa(null); };
  caja.hidden = false;
  marcarEtapa(tipo);
  caja.classList.remove('destello'); void caja.offsetWidth; caja.classList.add('destello');
  requestAnimationFrame(() => caja.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
}
function marcarEtapa(tipo) {
  document.querySelectorAll('#etapas-dano [data-etapa]').forEach(li => li.classList.toggle('elegida', li.dataset.etapa === tipo));
}

// Al seleccionar una pieza con el pulmón de fumador activo, su ficha explica también el daño que tiene
const TEXTO_ALQUITRAN = 'El alquitrán del humo tiñe de amarillo-marrón la tráquea y los bronquios y daña los cilios que barren el moco; por eso aparece la «tos del fumador».';
function pintarInfoDanoParte() {
  const caja = $('#info-dano'); if (!caja) return;
  const id = seleccion;
  if (!id || nivelDano < 0.02) { caja.hidden = true; return; }
  const pct = Math.round(nivelDano * 100);
  let items = [];
  if (id === 'traquea') {
    items = nivelDano >= 0.05 ? [{ t: 'Alquitrán', x: TEXTO_ALQUITRAN }] : [];
  } else if (id === 'pulmon_derecho' || id === 'pulmon_izquierdo') {
    if (nivelDano >= UMBRAL_VISIBLE.Antracosis) items.push({ t: INFO_DANO.Antracosis.titulo, x: INFO_DANO.Antracosis.texto });
    if (nivelDano >= UMBRAL_VISIBLE.Enfisema) items.push({ t: INFO_DANO.Enfisema.titulo, x: INFO_DANO.Enfisema.texto });
    if (!items.length) items.push({ t: 'Aún sin daño visible en el tejido', x: `Con ${pct} % de daño el humo ya ensucia las vías respiratorias; la antracosis aparece desde el ${Math.round(UMBRAL_VISIBLE.Antracosis * 100)} %.` });
  } else { caja.hidden = true; return; }
  if (!items.length) { caja.hidden = true; return; }
  caja.innerHTML = `<div class="info-dano-cab"><span>Daño por tabaco</span><em>${pct} %</em></div>` +
    items.map(i => `<div class="info-dano-item"><b>${i.t}</b><p>${i.x}</p></div>`).join('');
  caja.hidden = false;
}

async function animarDano(objetivo, ms) {
  const c = await asegurarDano();
  $('#btn-animar-dano').disabled = true;
  await c.animar(objetivo, ms);
  $('#btn-animar-dano').disabled = false;
}

function volverASano(inmediato) {
  if (!dano) return;
  if (inmediato) { dano.detener(); dano.setDano(0); $('#btn-animar-dano').disabled = false; }
  else animarDano(0, 1500);
  $('#dano-detalle').hidden = true;
}

// Abre el visor ya en modo fumador (desde la portada o la sección de enfermedades)
async function verPulmonFumador() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  const u = await exigirSesion('Inicia sesión o crea tu cuenta para ver el pulmón de fumador en 3D.', 'fumador');
  if (!u) return;
  const espera = explorando ? 300 : (DESPIECE.duracionSalida + DESPIECE.pausa + DESPIECE.duracionVuelta) * 1000;
  entrarExploracion();
  abrirPanel('panel-enfermedad');
  asegurarDano();                                   // las texturas cargan mientras el pulmón se desarma
  setTimeout(() => { if (dano) dano.setDano(0); animarDano(1, 10000); }, espera);
}
document.addEventListener('neumo:ver-fumador', verPulmonFumador);

$('#btn-enfermedad').onclick = () => $('#panel-enfermedad').classList.contains('cerrado') ? (abrirPanel('panel-enfermedad'), asegurarDano()) : cerrarPanel('panel-enfermedad');
$('#btn-modo-sano').onclick = () => volverASano(false);
$('#btn-modo-fumador').onclick = () => animarDano(1, 2500);
$('#btn-animar-dano').onclick = () => { if (dano) dano.setDano(0); animarDano(1, 10000); };
$('#nivel-dano').oninput = async (e) => { const c = await asegurarDano(); c.detener(); $('#btn-animar-dano').disabled = false; c.setDano(+e.target.value / 100); };
document.querySelectorAll('[data-accion="fumador"]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); verPulmonFumador(); }));
$('#etapas-dano').innerHTML = ETAPAS_DANO.map(e => `<li data-etapa="${e.id}"><span class="marca-etapa">${Math.round(e.desde * 100)}%</span><div><b>${e.nombre}</b><small>${e.texto}</small></div></li>`).join('');
$('#etapas-dano').addEventListener('click', (e) => { const li = e.target.closest('[data-etapa]'); if (li) mostrarInfoDano(li.dataset.etapa); });

const _vd = new THREE.Vector3(), _nd = new THREE.Vector3(), _cd = new THREE.Vector3();
function actualizarHotspotsDano() {
  if (!anclasDano.length) return;
  const w = hero.clientWidth, h = hero.clientHeight;
  for (const { d, ancla, el } of anclasDano) {
    const pulmon = partes['pulmon_' + d.pulmon];
    const mostrar = explorando && etiquetas && nivelDano >= (UMBRAL_VISIBLE[d.tipo] ?? 0.5) && pulmon && pulmon.nodo.visible && tiempoDespiece < 0
      && (!seleccion || seleccion === 'pulmon_' + d.pulmon);   // al seleccionar, solo los puntos de esa pieza
    if (!mostrar) { el.classList.add('oculto'); el.style.pointerEvents = 'none'; continue; }
    ancla.getWorldPosition(_vd);
    _nd.copy(ancla.userData.normalLocal).transformDirection(pulmon.nodo.matrixWorld);
    _cd.copy(camara.position).sub(_vd).normalize();
    const frente = _nd.dot(_cd) > -0.05;
    _vd.project(camara);
    const x = (_vd.x * 0.5 + 0.5) * w, y = (-_vd.y * 0.5 + 0.5) * h;
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.classList.toggle('oculto', !frente);
    el.style.pointerEvents = frente ? '' : 'none';
    el.classList.toggle('izq', x < w * 0.5); el.classList.toggle('der', x >= w * 0.5);
  }
}

// ------------------------------------------------------------------ Bucle de render
let enVista = true;
new IntersectionObserver(([e]) => { enVista = e.isIntersecting; }, { threshold: 0 }).observe(hero);
function redimensionar() {
  const w = hero.clientWidth, h = hero.clientHeight;
  renderer.setSize(w, h, false);
  camara.aspect = w / h; camara.updateProjectionMatrix();
  const proporcion = distancia / distanciaBase;
  encuadrar(false); distancia = distanciaBase * proporcion;
}
new ResizeObserver(redimensionar).observe(hero);
redimensionar(); encuadrar(true);

const v = new THREE.Vector3(), vn = new THREE.Vector3(), dirCam = new THREE.Vector3();
function actualizarHotspots() {
  const w = hero.clientWidth, h = hero.clientHeight;
  for (const { h: hs, el } of hotspotsDOM) {
    const p = partes[hs.parte];
    const mostrar = etiquetas && p && p.nodo.visible && (seleccion ? seleccion === hs.parte : nivelDano < UMBRAL_VISIBLE.Antracosis);
    // con el pulmón de fumador solo se ve la etiqueta de la pieza seleccionada, igual que en el pulmón sano
    if (!mostrar || !hs.local) { el.classList.add('oculto'); el.style.pointerEvents = 'none'; continue; }
    v.copy(hs.local);
    const r = respiran.find(x => x.id === hs.parte); // la etiqueta acompaña al pulmón al respirar
    if (r) v.sub(r.centroModelo).multiplyScalar(factorRespiracion).add(r.centroModelo);
    const dp = despiece.find(x => x.id === hs.parte);  // y también a la pieza cuando está desarmada
    if (dp && factorDespiece) v.addScaledVector(dp.desplazamientoModelo, factorDespiece);
    modelo.localToWorld(v);
    vn.copy(hs.normal).transformDirection(modelo.matrixWorld);
    dirCam.copy(camara.position).sub(v).normalize();
    const frente = vn.dot(dirCam) > -0.05;
    v.project(camara);
    const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
    el.style.transform = `translate(${x}px, ${y}px)`;
    el.classList.toggle('oculto', !frente);
    el.style.pointerEvents = frente ? '' : 'none';
    el.classList.toggle('izq', x < w * 0.5); el.classList.toggle('der', x >= w * 0.5);
    el.classList.toggle('sel', seleccion === hs.parte);
  }
}

const reloj = new THREE.Clock();
function animar() {
  requestAnimationFrame(animar);
  const dt = Math.min(reloj.getDelta(), 0.05);
  if (!enVista) return;
  controles.target.lerp(objetivoDeseado, 1 - Math.pow(0.002, dt));
  // Mantener la distancia deseada (zoom suave)
  const off = camara.position.clone().sub(controles.target);
  const dAct = off.length();
  // mientras está desarmado la cámara se aleja un poco para que entren todas las piezas
  off.setLength(THREE.MathUtils.lerp(dAct, distancia * (1 + 0.28 * factorDespiece), 1 - Math.pow(0.001, dt)));
  camara.position.copy(controles.target).add(off);
  if (vistaDeseada) { moverHaciaVista(off, dt); camara.position.copy(controles.target).add(off); }
  if (rotarA !== null) { // volver suavemente al frente al restablecer
    const az = controles.getAzimuthalAngle();
    const paso = THREE.MathUtils.lerp(0, -az, 1 - Math.pow(0.01, dt));
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), paso);
    camara.position.copy(controles.target).add(off);
    if (Math.abs(az) < 0.01) { rotarA = null; controles.autoRotate = !explorando; }
  }
  controles.update();
  respirar(reloj.elapsedTime);
  actualizarDespiece(dt);
  anillo.rotation.z += dt * 0.15;
  // En exploración el resplandor rojo del piso se apaga para dejar el fondo negro
  brillo.material.opacity = THREE.MathUtils.lerp(brillo.material.opacity, explorando ? 0 : 0.08, 1 - Math.pow(0.02, dt));
  renderer.render(escena, camara);
  actualizarHotspots();
  actualizarHotspotsDano();
}
animar();

// ------------------------------------------------------------------ Detalles de página
const nav = document.getElementById('nav');
addEventListener('scroll', () => nav.classList.toggle('solida', scrollY > 40), { passive: true });
const enlaces = [...document.querySelectorAll('.nav ul a[href^="#"]')];   // «Mi progreso» abre otra pestaña
const secciones = enlaces.map(a => document.querySelector(a.getAttribute('href')));
const obsNav = new IntersectionObserver((ents) => ents.forEach(e => {
  if (e.isIntersecting) enlaces.forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
secciones.forEach(s => s && obsNav.observe(s));
function observarRevelado() {
  const io = new IntersectionObserver((ents) => ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ver'); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll('.rev:not(.ver)').forEach(el => io.observe(el));
}
observarRevelado();
