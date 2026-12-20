// NeumoSpace — página «Mi progreso» (se abre en otra pestaña desde la página principal)
// Reutiliza la autoevaluación y el dashboard de evaluacion.js; aquí no se carga el visor 3D.
import { alCambiarSesion, exigirSesion, nombreDe } from './auth.js';
import './evaluacion.js?v=11';

const saludo = document.getElementById('saludo');
alCambiarSesion((u) => {
  saludo.innerHTML = u
    ? `Hola, ${escaparTexto(nombreDe(u).split(' ')[0])}<br/><span>así vas</span>`
    : 'Tu avance<br/><span>en NeumoSpace</span>';
});
function escaparTexto(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

// Sin sesión, se pide ingresar al abrir la página
exigirSesion('Inicia sesión para ver tu progreso: tus notas, tu evolución y los temas a reforzar.');
