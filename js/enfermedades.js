// NeumoSpace — principales enfermedades respiratorias
// Fichas resumidas de las notas descriptivas de la OMS (consultadas en diciembre de 2026).
// «Ver en 3D» abre el visor: el pulmón de fumador para las enfermedades ligadas al tabaco,
// o la estructura que la enfermedad afecta.

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ENFERMEDADES = [
  {
    id: 'cancer',
    nombre: 'Cáncer de pulmón',
    tipo: 'No transmisible',
    resumen: 'Las células del pulmón crecen sin control y forman tumores que pueden extenderse a otros órganos.',
    cifra: '1,8 millones', cifraTexto: 'de muertes en 2022: es el cáncer que más muertes causa en el mundo',
    afecta: ['Pulmones', 'Bronquios'],
    que: 'Hay dos tipos principales: el de células no pequeñas, que es alrededor del 85 % de los casos, y el de células pequeñas, menos frecuente pero más agresivo. Suele diagnosticarse en etapas avanzadas.',
    sintomas: ['Tos que no se va', 'Dolor en el pecho', 'Falta de aire', 'Tos con sangre', 'Cansancio', 'Pérdida de peso sin explicación', 'Infecciones pulmonares repetidas'],
    causas: ['Fumar tabaco: es el principal factor de riesgo', 'Respirar el humo de otros fumadores', 'Contaminación del aire, en exteriores y dentro de casa', 'Exposición en el trabajo a asbesto, sílice o humo diésel', 'Gas radón'],
    prevencion: ['No fumar y dejar de fumar', 'Evitar el humo ajeno, el aire contaminado y los riesgos laborales'],
    tratamiento: ['Cirugía', 'Radioterapia y quimioterapia', 'Terapia dirigida e inmunoterapia', 'Cuidados paliativos'],
    ver: { tipo: 'fumador', texto: 'Ver el daño del tabaco en 3D' },
    fuente: { texto: 'OMS, nota descriptiva «Lung cancer» (16 abr 2026)', url: 'https://www.who.int/news-room/fact-sheets/detail/lung-cancer' },
  },
  {
    id: 'tuberculosis',
    nombre: 'Tuberculosis',
    tipo: 'Infecciosa',
    resumen: 'Infección causada por la bacteria Mycobacterium tuberculosis, que casi siempre ataca a los pulmones.',
    cifra: '10,7 millones', cifraTexto: 'de personas enfermaron en 2024 y 1,23 millones murieron',
    afecta: ['Pulmones'],
    que: 'Se contagia por el aire cuando una persona enferma tose, estornuda o escupe. Muchas personas tienen la bacteria sin enfermar ni contagiar. Es la principal causa de muerte por un solo agente infeccioso, pero se puede prevenir y curar.',
    sintomas: ['Tos prolongada, a veces con sangre', 'Dolor en el pecho', 'Debilidad y cansancio', 'Pérdida de peso', 'Fiebre', 'Sudores nocturnos'],
    causas: ['Bacteria Mycobacterium tuberculosis', 'Más riesgo con diabetes, VIH u otras defensas bajas', 'Desnutrición', 'Consumo de tabaco y de alcohol'],
    prevencion: ['Vacuna BCG en bebés y niños pequeños: evita las formas graves', 'Cubrirse al toser y usar mascarilla si se está enfermo', 'Diagnóstico y tratamiento a tiempo de los enfermos'],
    tratamiento: ['Antibióticos todos los días durante 4 a 6 meses (rifampicina, isoniazida, pirazinamida y etambutol)', 'Dejar el tratamiento antes de tiempo hace que la bacteria se vuelva resistente'],
    ver: { tipo: 'parte', parte: 'pulmon_derecho', texto: 'Ver los pulmones en 3D' },
    fuente: { texto: 'OMS, nota descriptiva «Tuberculosis» (24 mar 2026)', url: 'https://www.who.int/news-room/fact-sheets/detail/tuberculosis' },
  },
  {
    id: 'epoc',
    nombre: 'EPOC: enfisema y bronquitis crónica',
    tipo: 'Crónica',
    resumen: 'Enfermedad que reduce el paso del aire y dificulta respirar. Es la que mejor muestra el pulmón de fumador.',
    cifra: '3,4 millones', cifraTexto: 'de muertes en 2023: es la tercera causa de muerte en el mundo',
    afecta: ['Pulmones', 'Bronquios'],
    que: 'Se llama enfisema cuando se destruyen las paredes de los alvéolos y bronquitis crónica cuando los bronquios se inflaman con tos y flema. No tiene cura, pero mejora si se deja de fumar y se recibe tratamiento.',
    sintomas: ['Dificultad para respirar, al inicio solo con esfuerzo', 'Tos crónica, a veces con flema', 'Cansancio'],
    causas: ['Humo de tabaco, propio o ajeno: en las Américas, 7 de cada 10 muertes por EPOC se atribuyen al tabaco', 'Contaminación del aire dentro de casa, por ejemplo al cocinar con leña o carbón', 'Contaminación del aire exterior'],
    prevencion: ['No fumar y evitar el humo ajeno', 'Evitar el aire contaminado', 'Vacunarse para prevenir infecciones'],
    tratamiento: ['Medicamentos inhalados', 'Oxígeno en los casos graves', 'Rehabilitación pulmonar: ejercicios para respirar mejor', 'En algunos casos graves, cirugía'],
    ver: { tipo: 'fumador', texto: 'Ver pulmón de fumador en 3D' },
    fuente: { texto: 'OMS, nota descriptiva «EPOC» (10 jun 2026) y OPS, «EPOC en las Américas»', url: 'https://www.who.int/news-room/fact-sheets/detail/chronic-obstructive-pulmonary-disease-(copd)' },
  },
  {
    id: 'neumonia',
    nombre: 'Neumonía',
    tipo: 'Infecciosa',
    resumen: 'Infección aguda en la que los alvéolos se llenan de pus y líquido, lo que vuelve dolorosa la respiración.',
    cifra: '14 %', cifraTexto: 'de todas las muertes de niños menores de 5 años (740 180 en 2019)',
    afecta: ['Pulmones (alvéolos)'],
    que: 'La causan sobre todo virus o bacterias; el neumococo es la causa bacteriana más común en los niños. Es la principal causa infecciosa de muerte infantil en el mundo.',
    sintomas: ['Tos y falta de aire', 'Fiebre con sudor y escalofríos', 'Cansancio', 'Dolor en el pecho', 'Náuseas, vómitos o diarrea', 'Confusión, sobre todo en adultos mayores'],
    causas: ['Virus y bacterias, que se contagian por contacto con personas infectadas', 'Más riesgo en niños menores de 5 años, adultos mayores de 65 y personas con otras enfermedades', 'Contaminación del aire dentro de casa y tabaco'],
    prevencion: ['Vacunas contra el neumococo, Hib, sarampión, gripe y tos ferina', 'Lavarse las manos con frecuencia', 'No fumar y reducir el humo dentro de casa', 'Lactancia materna exclusiva los primeros 6 meses'],
    tratamiento: ['Antibióticos si es bacteriana, por lo general amoxicilina', 'Hospitalización en los casos graves', 'Reposo e hidratación'],
    ver: { tipo: 'parte', parte: 'pulmon_izquierdo', texto: 'Ver los pulmones en 3D' },
    fuente: { texto: 'OMS, tema «Pneumonia» y nota «Neumonía infantil» (11 nov 2022)', url: 'https://www.who.int/health-topics/pneumonia' },
  },
  {
    id: 'asma',
    nombre: 'Asma',
    tipo: 'Crónica',
    resumen: 'Las vías respiratorias se inflaman y se estrechan, lo que causa crisis de tos y falta de aire.',
    cifra: '363 millones', cifraTexto: 'de personas tenían asma en 2023; causó 442 000 muertes',
    afecta: ['Tráquea y bronquios'],
    que: 'Es la enfermedad crónica más frecuente en los niños. No se cura, pero con el tratamiento adecuado se controla y la persona puede llevar una vida normal.',
    sintomas: ['Tos, sobre todo de noche', 'Silbidos al respirar (sibilancias)', 'Falta de aire', 'Opresión en el pecho', 'Empeoran de noche o con el ejercicio'],
    causas: ['Antecedentes familiares y alergias, como rinitis o eccema', 'Desencadenantes: resfriados, cambios de temperatura, polvo, humo, polen, pelo de animales y perfumes', 'Humo de tabaco y contaminación del aire', 'Sobrepeso'],
    prevencion: ['Evitar el humo de tabaco y los desencadenantes conocidos', 'Reducir la contaminación del aire', 'Mantener un peso saludable'],
    tratamiento: ['Inhaladores de alivio rápido (broncodilatadores)', 'Corticoides inhalados para controlar la inflamación', 'Cámara de inhalación, sobre todo en niños'],
    ver: { tipo: 'parte', parte: 'traquea', texto: 'Ver tráquea y bronquios en 3D' },
    fuente: { texto: 'OMS, nota descriptiva «Asma» (28 abr 2026)', url: 'https://www.who.int/es/news-room/fact-sheets/detail/asthma' },
  },
];

const ICONO_3D = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';

function pintarTarjetas() {
  const grid = $('#grid-enf'); if (!grid) return;
  grid.innerHTML = ENFERMEDADES.map((e, i) => `
    <article class="enf rev${e.ver.tipo === 'fumador' ? ' con-3d' : ''}">
      <div class="enf-top"><span class="ix">0${i + 1}</span><span class="enf-tipo">${esc(e.tipo)}</span></div>
      <h3>${esc(e.nombre)}</h3>
      <p class="enf-res">${esc(e.resumen)}</p>
      <div class="enf-cifra"><b>${esc(e.cifra)}</b><span>${esc(e.cifraTexto)}</span></div>
      <div class="enf-afecta">${e.afecta.map(a => `<span>${esc(a)}</span>`).join('')}</div>
      <div class="enf-acciones">
        <button class="btn-linea" data-ficha="${e.id}">Ver ficha</button>
        <button class="btn-3d" data-ver3d="${e.id}">${ICONO_3D}${esc(e.ver.texto)}</button>
      </div>
    </article>`).join('');
  grid.addEventListener('click', (ev) => {
    const f = ev.target.closest('[data-ficha]'); if (f) return abrirFicha(f.dataset.ficha);
    const v = ev.target.closest('[data-ver3d]'); if (v) return ver3D(v.dataset.ver3d);
  });
}

function ver3D(id) {
  const e = ENFERMEDADES.find(x => x.id === id); if (!e) return;
  cerrarFicha();
  if (e.ver.tipo === 'fumador') document.dispatchEvent(new CustomEvent('neumo:ver-fumador'));
  else document.dispatchEvent(new CustomEvent('neumo:ver-parte', { detail: e.ver.parte }));
}

const lista = (arr) => `<ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
function abrirFicha(id) {
  const e = ENFERMEDADES.find(x => x.id === id); if (!e) return;
  $('#enf-cuerpo').innerHTML = `
    <span class="etiqueta">${esc(e.tipo)} · afecta: ${esc(e.afecta.join(', '))}</span>
    <h3 id="enf-titulo">${esc(e.nombre)}</h3>
    <p class="enf-que">${esc(e.resumen)} ${esc(e.que)}</p>
    <div class="enf-cifra grande"><b>${esc(e.cifra)}</b><span>${esc(e.cifraTexto)}</span></div>
    <div class="enf-cols">
      <section><h4>Síntomas</h4>${lista(e.sintomas)}</section>
      <section><h4>Causas y factores de riesgo</h4>${lista(e.causas)}</section>
      <section><h4>Prevención</h4>${lista(e.prevencion)}</section>
      <section><h4>Tratamiento</h4>${lista(e.tratamiento)}</section>
    </div>
    <p class="enf-fuente">Fuente: <a href="${e.fuente.url}" target="_blank" rel="noopener">${esc(e.fuente.texto)}</a>. Información educativa: no reemplaza la consulta médica.</p>
    <div class="enf-pie"><button class="btn-linea" data-cerrar-enf>Cerrar</button><button class="btn-roja" data-ver3d-modal="${e.id}">${esc(e.ver.texto)}</button></div>`;
  $('#modal-enf').classList.add('abierto');
  document.body.classList.add('modal-abierto');
}
function cerrarFicha() {
  const m = $('#modal-enf'); if (!m || !m.classList.contains('abierto')) return;
  m.classList.remove('abierto');
  if (!document.querySelector('.modal.abierto')) document.body.classList.remove('modal-abierto');
}

pintarTarjetas();
$('#modal-enf')?.addEventListener('click', (ev) => {
  if (ev.target.id === 'modal-enf' || ev.target.closest('[data-cerrar-enf]')) return cerrarFicha();
  const v = ev.target.closest('[data-ver3d-modal]'); if (v) ver3D(v.dataset.ver3dModal);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') cerrarFicha(); });
// Desde la autoevaluación o el dashboard: abrir la ficha de una enfermedad
document.addEventListener('neumo:ver-ficha', (ev) => {
  document.getElementById('enfermedades')?.scrollIntoView({ behavior: 'smooth' });
  abrirFicha(ev.detail);
});
