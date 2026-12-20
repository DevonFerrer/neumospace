// danoTabaco.js — Transición "pulmón sano → pulmón de fumador" para three.js (r152 o superior)
//
// Uso básico:
//   import { aplicarDanoTabaco } from './danoTabaco.js';
//   const gltf = await new GLTFLoader().loadAsync('pulmon.glb');
//   scene.add(gltf.scene);
//   const dano = await aplicarDanoTabaco(gltf.scene, { rutaTexturas: './texturas/' });
//   dano.animar(1, 10000);   // de sano a dañado en 10 segundos
//   dano.setDano(0.5);       // o fijar un valor directo (0 = sano, 1 = fumador)
//
// No cambia la geometría ni los objetos: el usuario puede seguir rotando,
// haciendo zoom y seleccionando partes durante y después de la transición.

import * as THREE from 'three';

const NOMBRES_PULMONES = ['pulmon_derecho', 'pulmon_izquierdo'];
// Materiales con colores de vértice (tráquea y bronquios) que se manchan de alquitrán
const TINTE_VIAS = {
  'bronchi1.001': { fuerza: 1.0 },
  'Trachea_kraakbeen.001': { fuerza: 0.85 },
};
const COLOR_ALQUITRAN = new THREE.Color(0.56, 0.44, 0.29);

function cargarTextura(loader, url, srgb) {
  return loader.loadAsync(url).then((t) => {
    t.flipY = false;                       // mismas UV que el GLB
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  });
}

/**
 * Prepara el modelo para el efecto de daño por tabaco.
 * @param {THREE.Object3D} raiz  gltf.scene del archivo pulmon.glb
 * @param {object} opciones
 *   rutaTexturas: carpeta con las texturas (por defecto './texturas/')
 *   renderer:     (opcional) WebGLRenderer, para ajustar la anisotropía
 * @returns controlador { setDano, getDano, animar, detener, mascaras, onCambio }
 */
export async function aplicarDanoTabaco(raiz, opciones = {}) {
  const ruta = opciones.rutaTexturas ?? './texturas/';
  const loader = new THREE.TextureLoader();
  const [color, normal, orm, mascaras] = await Promise.all([
    cargarTextura(loader, ruta + 'fumador_color.jpg', true),
    cargarTextura(loader, ruta + 'fumador_normal.jpg', false),
    cargarTextura(loader, ruta + 'fumador_orm.jpg', false),
    cargarTextura(loader, ruta + 'fumador_mascaras.jpg', false),
  ]);
  if (opciones.renderer) {
    const a = opciones.renderer.capabilities.getMaxAnisotropy();
    [color, normal, orm, mascaras].forEach((t) => (t.anisotropy = Math.min(8, a)));
  }

  const uniforms = {
    uDano: { value: 0 },
    uColorDanado: { value: color },
    uNormalDanado: { value: normal },
    uOrmDanado: { value: orm },
    uMascaras: { value: mascaras },
  };

  // ---- Pulmones: se parchea el material PBR original del GLB ----
  const parcheados = new Set();
  raiz.traverse((o) => {
    if (!o.isMesh || !NOMBRES_PULMONES.includes(o.name)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (parcheados.has(m)) return;
      parcheados.add(m);
      parchearMaterialPulmon(m, uniforms);
    });
  });
  if (parcheados.size === 0) {
    console.warn('[danoTabaco] No se encontraron los objetos pulmon_derecho / pulmon_izquierdo.');
  }

  // ---- Tráquea y bronquios: tinte amarillo-marrón ----
  const vias = [];
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      const cfg = TINTE_VIAS[m.name];
      if (cfg && !vias.some((v) => v.m === m)) vias.push({ m, cfg, original: m.color.clone() });
    });
  });

  let dano = 0;
  let anim = null;
  const oyentes = new Set();
  const blanco = new THREE.Color(1, 1, 1);
  const tmp = new THREE.Color();

  function setDano(v) {
    dano = THREE.MathUtils.clamp(v, 0, 1);
    uniforms.uDano.value = dano;
    vias.forEach(({ m, cfg, original }) => {
      tmp.copy(blanco).lerp(COLOR_ALQUITRAN, dano * cfg.fuerza);
      m.color.copy(original).multiply(tmp);
    });
    oyentes.forEach((f) => f(dano));
  }

  function detener() {
    if (anim) cancelAnimationFrame(anim.id);
    anim = null;
  }

  /** Anima el daño hasta `objetivo` en `duracionMs`. Devuelve una promesa. */
  function animar(objetivo = 1, duracionMs = 10000) {
    detener();
    const desde = dano;
    const t0 = performance.now();
    return new Promise((resolve) => {
      const paso = (ahora) => {
        const t = Math.min(1, (ahora - t0) / duracionMs);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in-out
        setDano(desde + (objetivo - desde) * e);
        if (t < 1) anim = { id: requestAnimationFrame(paso) };
        else { anim = null; resolve(); }
      };
      anim = { id: requestAnimationFrame(paso) };
    });
  }

  setDano(0);
  return {
    setDano,
    getDano: () => dano,
    animar,
    detener,
    /** Se llama cada vez que cambia el daño: onCambio(v => ...). Devuelve función para quitarlo. */
    onCambio: (f) => (oyentes.add(f), () => oyentes.delete(f)),
    texturas: { color, normal, orm, mascaras },
  };
}

function parchearMaterialPulmon(material, uniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uDano;
uniform sampler2D uColorDanado;
uniform sampler2D uNormalDanado;
uniform sampler2D uOrmDanado;
uniform sampler2D uMascaras;`
      )
      // Factor de daño por píxel: el canal azul de las máscaras dice en qué orden
      // aparece el daño (vértices y focos primero, base al final).
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec3 dMask = texture2D( uMascaras, vMapUv ).rgb;
float dF = 1.0 - dMask.b;
float dTa = clamp( uDano / 0.75, 0.0, 1.0 );                 // antracosis
float dRa = smoothstep( 0.0, 0.14, dTa * 1.14 - dF );
float dTe = clamp( ( uDano - 0.30 ) / 0.70, 0.0, 1.0 );      // enfisema (más tarde)
float dRe = smoothstep( 0.0, 0.18, dTe * 1.18 - dF );
float dFac = clamp( max( mix( dRa, dRe, dMask.g ), uDano * 0.35 ), 0.0, 1.0 );
vec3 dSano = diffuseColor.rgb;
vec3 dDanado = texture2D( uColorDanado, vMapUv ).rgb;
float dA = max( dRa, uDano * 0.35 );
// donde aún no salió la bulla: tejido ya sucio/gris, sin la bulla
vec3 dGris = mix( dSano, vec3( dot( dSano, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 0.55, 0.5, 0.5 ), dA );
vec3 dColorA = mix( dSano, dDanado, dA );
vec3 dColorE = mix( dGris, dDanado, dRe );
diffuseColor.rgb = mix( dColorA, dColorE, smoothstep( 0.05, 0.5, dMask.g ) );`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix( roughnessFactor, roughness * texture2D( uOrmDanado, vMapUv ).g, dFac );`
      )
      .replace(
        'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        `vec3 mapN = mix( texture2D( normalMap, vNormalMapUv ).xyz, texture2D( uNormalDanado, vNormalMapUv ).xyz, dFac ) * 2.0 - 1.0;`
      );
  };
  material.customProgramCacheKey = () => 'danoTabaco-v1';
  material.needsUpdate = true;
}

/**
 * Crea anclas 3D para los puntos de información de cada daño.
 * `datos` es el contenido de hotspots_dano.json (posiciones en coordenadas del GLB).
 * Cada ancla es un Object3D hijo de `raiz`, así sigue al modelo si se mueve o escala.
 */
export function crearAnclasDano(raiz, datos) {
  return datos.map((d) => {
    const ancla = new THREE.Object3D();
    ancla.name = 'hotspot_' + d.id;
    ancla.position.fromArray(d.posicion);
    ancla.userData = { ...d, normal: new THREE.Vector3().fromArray(d.normal) };
    raiz.add(ancla);
    return ancla;
  });
}

// Desde qué nivel de daño conviene mostrar cada punto de información
export const UMBRAL_VISIBLE = { Antracosis: 0.3, Enfisema: 0.65 };

export const INFO_DANO = {
  Antracosis: {
    titulo: 'Antracosis',
    texto:
      'Depósitos negros de carbón del humo del cigarrillo que se acumulan en el tejido pulmonar, sobre todo a lo largo de los tabiques entre lobulillos.',
  },
  Enfisema: {
    titulo: 'Enfisema centrolobulillar',
    texto:
      'Destrucción de las paredes de los alvéolos en el centro de los lobulillos. Se forman espacios de aire agrandados (bullas), más frecuentes en los lóbulos superiores. Es un daño permanente.',
  },
};
