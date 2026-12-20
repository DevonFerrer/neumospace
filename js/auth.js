// NeumoSpace — cuentas de estudiante con Supabase Auth (correo + contraseña)
// Se carga aparte del visor 3D: si Supabase no responde, el modelo igual funciona.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const CONFIGURADO = /^https:\/\/[^ ]+$/.test(SUPABASE_URL) && !/^PEGA_/.test(SUPABASE_KEY);
const $ = (s) => document.querySelector(s);

let supabase = null;
let usuario = null;
let listo = null;                 // promesa: termina cuando ya se sabe si hay sesión
let esperando = [];               // acciones que piden sesión (abrir visor, examen)
const oyentes = new Set();

export const obtenerCliente = () => supabase;
export const obtenerUsuario = () => usuario;
export const nombreDe = (u) => {
  const m = u?.user_metadata || {};
  return (m.nombre || m.full_name || m.name || m.user_name || u?.email?.split('@')[0] || 'Estudiante').trim();
};
const fotoDe = (u) => u?.user_metadata?.avatar_url || u?.user_metadata?.picture || '';
const CLAVE_PENDIENTE = 'neumo:accion-pendiente';   // qué quería hacer el estudiante antes de ir a Google/GitHub
export function alCambiarSesion(fn) { oyentes.add(fn); fn(usuario); }

// ------------------------------------------------------------------ Inicio
async function iniciar() {
  pintarNav();
  if (!CONFIGURADO) { console.warn('[NeumoSpace] Falta configurar Supabase en js/config.js'); return; }
  try {
    const { createClient } = await import('@supabase/supabase-js');
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  } catch (e) {
    console.error('[NeumoSpace] No se pudo cargar Supabase', e);
    return;
  }
  // Volvemos de un enlace del correo (confirmación o recuperación): Supabase lee el #token de la URL
  const vieneDeCorreo = /access_token|error_description/.test(location.hash);
  const esRecuperacion = /type=recovery/.test(location.hash);
  const qs = new URLSearchParams(location.search);
  const errorEnlace = new URLSearchParams(location.hash.slice(1)).get('error_description') || qs.get('error_description');
  if (qs.has('error_description')) { sessionStorage.removeItem(CLAVE_PENDIENTE); history.replaceState(null, '', location.pathname); }

  supabase.auth.onAuthStateChange((evento, sesion) => {
    // No se llama a otros métodos de Supabase aquí dentro (lo recomienda la librería)
    fijarUsuario(sesion?.user ?? null);
    if (evento === 'PASSWORD_RECOVERY') setTimeout(() => abrirModal('nueva'), 0);
  });
  const { data } = await supabase.auth.getSession();
  fijarUsuario(data.session?.user ?? null);

  if (vieneDeCorreo || errorEnlace) {
    history.replaceState(null, '', location.pathname + location.search);
    if (errorEnlace) abrirModal('ingresar', 'El enlace ya no es válido o venció. Vuelve a intentarlo.', 'error');
    else if (!esRecuperacion && usuario && !sessionStorage.getItem(CLAVE_PENDIENTE)) abrirModal('aviso', null, null, {
      titulo: usuario.app_metadata?.provider === 'email' ? '¡Cuenta confirmada!' : '¡Bienvenido!',
      texto: `Hola, ${nombreDe(usuario)}. Ya puedes explorar el modelo 3D y rendir tu autoevaluación.`,
    });
  }
}

function fijarUsuario(u) {
  const antes = usuario?.id;
  usuario = u;
  if (antes !== u?.id) { pintarNav(); oyentes.forEach(fn => fn(usuario)); }
  if (usuario && esperando.length) {
    const cola = esperando; esperando = [];
    cerrarModal(true);
    cola.forEach(r => r(usuario));
  }
}

// Devuelve el usuario; si no hay sesión abre el formulario y espera a que ingrese (o null si lo cierra)
// `accion` ('explorar' | 'evaluar') se recuerda si el estudiante entra con Google o GitHub,
// porque esos botones salen de la página y al volver se retoma lo que estaba haciendo.
let accionActual = null;
export async function exigirSesion(motivo, accion) {
  await listo;
  if (usuario) return usuario;
  accionActual = accion || null;
  abrirModal('ingresar', motivo || 'Inicia sesión para continuar.', 'info');
  return new Promise(res => esperando.push(res));
}

// Al volver de Google/GitHub: devuelve la acción pendiente (una sola vez)
export async function tomarAccionPendiente() {
  await listo;
  const a = sessionStorage.getItem(CLAVE_PENDIENTE);
  sessionStorage.removeItem(CLAVE_PENDIENTE);
  return usuario && a && a !== '-' ? a : null;
}

// ------------------------------------------------------------------ Navegación (chip del usuario)
function pintarNav() {
  const caja = $('#nav-usuario'); if (!caja) return;
  if (usuario) {
    const n = nombreDe(usuario), foto = fotoDe(usuario);
    const avatar = foto ? `<i class="con-foto"><img src="${escapar(foto)}" alt="" referrerpolicy="no-referrer"></i>` : `<i>${escapar(n[0].toUpperCase())}</i>`;
    caja.innerHTML = `<span class="chip-usuario" title="${escapar(usuario.email)}">${avatar}<span>${escapar(n.split(' ')[0])}</span></span>
      <button class="link" id="btn-cerrar-sesion" type="button">Salir</button>`;
    $('#btn-cerrar-sesion').onclick = cerrarSesion;
  } else {
    caja.innerHTML = `<button class="pill pill-blanca pill-chica" id="btn-ingresar" type="button">Ingresar</button>`;
    $('#btn-ingresar').onclick = () => abrirModal('ingresar');
  }
}

async function cerrarSesion() {
  if (!supabase) return;
  await supabase.auth.signOut();
  fijarUsuario(null);
  document.dispatchEvent(new CustomEvent('neumo:sesion-cerrada'));
}

// ------------------------------------------------------------------ Modal de acceso
const VISTAS = ['ingresar', 'registro', 'recuperar', 'nueva', 'aviso'];
function abrirModal(vista, mensaje, tipo, aviso) {
  const m = $('#modal-auth');
  VISTAS.forEach(v => m.querySelector(`[data-vista="${v}"]`).hidden = v !== vista);
  m.querySelectorAll('.tab-auth').forEach(t => t.classList.toggle('on', t.dataset.ir === vista));
  m.querySelector('.tabs-auth').hidden = !['ingresar', 'registro'].includes(vista);
  m.querySelector('.auth-social').hidden = !['ingresar', 'registro'].includes(vista);
  if (aviso) { $('#aviso-titulo').textContent = aviso.titulo; $('#aviso-texto').textContent = aviso.texto; }
  if (!CONFIGURADO && vista !== 'aviso') { mensaje = 'Supabase aún no está configurado: pega la URL y la clave en js/config.js.'; tipo = 'error'; }
  mostrarMensaje(mensaje, tipo);
  m.classList.add('abierto');
  document.body.classList.add('modal-abierto');
  const campo = m.querySelector(`[data-vista="${vista}"] input`);
  if (campo && matchMedia('(pointer:fine)').matches) setTimeout(() => campo.focus(), 60);
}

function cerrarModal(porIngreso) {
  const m = $('#modal-auth');
  if (!m.classList.contains('abierto')) return;
  m.classList.remove('abierto');
  if (!document.querySelector('.modal.abierto')) document.body.classList.remove('modal-abierto');
  if (!porIngreso && esperando.length) { const cola = esperando; esperando = []; cola.forEach(r => r(null)); }
  if (!porIngreso) accionActual = null;
}

function mostrarMensaje(texto, tipo = 'info') {
  const caja = $('#auth-mensaje');
  caja.textContent = texto || '';
  caja.className = 'auth-mensaje' + (texto ? ' ver ' + tipo : '');
}

function ocupado(form, si) {
  const b = form.querySelector('button[type="submit"]');
  b.disabled = si; b.classList.toggle('cargando', si);
}

// Traduce los mensajes de error más comunes de Supabase
function traducir(error) {
  const m = (error?.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('email not confirmed')) return 'Aún no confirmas tu correo. Revisa tu bandeja de entrada (y spam).';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ese correo ya tiene una cuenta. Inicia sesión.';
  if (m.includes('password') && (m.includes('at least') || m.includes('characters') || m.includes('weak'))) return 'La contraseña es muy débil: usa al menos 6 caracteres.';
  if (m.includes('invalid') && m.includes('email')) return 'Ese correo no es válido.';
  if (m.includes('rate limit') || m.includes('too many') || error?.status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
  if (m.includes('same') && m.includes('password')) return 'La nueva contraseña debe ser distinta de la anterior.';
  if (m.includes('fetch') || m.includes('network')) return 'Sin conexión con el servidor. Revisa tu internet.';
  return 'No se pudo completar: ' + (error?.message || 'error desconocido');
}

function urlRetorno() { return location.origin + location.pathname; }

// ------------------------------------------------------------------ Google y GitHub (OAuth)
// Antes de salir de la página se consulta qué proveedores están activos en Supabase,
// para mostrar un aviso claro en vez de una página de error.
let proveedores = null;
async function proveedoresActivos() {
  if (proveedores) return proveedores;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
    proveedores = (await r.json()).external || {};
  } catch { proveedores = {}; }
  return proveedores;
}
const NOMBRE_PROV = { google: 'Google', github: 'GitHub' };
async function entrarCon(proveedor, boton) {
  if (!supabase) return abrirModal('ingresar');
  boton.disabled = true; boton.classList.add('cargando'); mostrarMensaje('');
  const activos = await proveedoresActivos();
  if (!activos[proveedor]) {
    boton.disabled = false; boton.classList.remove('cargando');
    return mostrarMensaje(`El ingreso con ${NOMBRE_PROV[proveedor]} aún no está activado en Supabase. Usa tu correo y contraseña por ahora.`, 'error');
  }
  sessionStorage.setItem(CLAVE_PENDIENTE, accionActual || '-');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: proveedor,
    options: { redirectTo: urlRetorno(), ...(proveedor === 'google' ? { queryParams: { prompt: 'select_account' } } : {}) },
  });
  if (error) {   // si todo va bien, el navegador ya se fue a Google/GitHub
    sessionStorage.removeItem(CLAVE_PENDIENTE);
    boton.disabled = false; boton.classList.remove('cargando');
    mostrarMensaje(traducir(error), 'error');
  }
}

function conectarFormularios() {
  const m = $('#modal-auth');
  m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-cerrar-modal]')) return cerrarModal(false);
    const ir = e.target.closest('[data-ir]');
    if (ir) { e.preventDefault(); abrirModal(ir.dataset.ir); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('abierto')) cerrarModal(false); });

  // Google / GitHub
  m.querySelectorAll('[data-oauth]').forEach(b => b.addEventListener('click', () => entrarCon(b.dataset.oauth, b)));

  // Ingresar
  $('#form-ingresar').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!supabase) return abrirModal('ingresar');
    const f = e.target; ocupado(f, true); mostrarMensaje('');
    const { error } = await supabase.auth.signInWithPassword({ email: f.correo.value.trim(), password: f.clave.value });
    ocupado(f, false);
    if (error) return mostrarMensaje(traducir(error), 'error');
    f.reset();
    cerrarModal(true);
  });

  // Crear cuenta
  $('#form-registro').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!supabase) return abrirModal('registro');
    const f = e.target;
    if (f.clave.value !== f.clave2.value) return mostrarMensaje('Las contraseñas no coinciden.', 'error');
    ocupado(f, true); mostrarMensaje('');
    const correo = f.correo.value.trim();
    const { data, error } = await supabase.auth.signUp({
      email: correo, password: f.clave.value,
      options: { data: { nombre: f.nombre.value.trim() }, emailRedirectTo: urlRetorno() },
    });
    ocupado(f, false);
    if (error) return mostrarMensaje(traducir(error), 'error');
    // Con la confirmación por correo activa, Supabase no devuelve sesión hasta que el estudiante confirme
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      return mostrarMensaje('Ese correo ya tiene una cuenta. Inicia sesión.', 'error');
    f.reset();
    if (!data.session) abrirModal('aviso', null, null, {
      titulo: 'Revisa tu correo',
      texto: `Te enviamos un enlace de confirmación a ${correo}. Ábrelo para activar tu cuenta y luego inicia sesión. Si no lo ves, revisa la carpeta de spam.`,
    });
    else cerrarModal(true);
  });

  // Olvidé mi contraseña
  $('#form-recuperar').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!supabase) return abrirModal('recuperar');
    const f = e.target; ocupado(f, true); mostrarMensaje('');
    const { error } = await supabase.auth.resetPasswordForEmail(f.correo.value.trim(), { redirectTo: urlRetorno() });
    ocupado(f, false);
    if (error) return mostrarMensaje(traducir(error), 'error');
    mostrarMensaje('Si el correo está registrado, te llegará un enlace para crear una nueva contraseña.', 'ok');
  });

  // Nueva contraseña (al volver del enlace de recuperación)
  $('#form-nueva').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!supabase) return;
    const f = e.target;
    if (f.clave.value !== f.clave2.value) return mostrarMensaje('Las contraseñas no coinciden.', 'error');
    ocupado(f, true); mostrarMensaje('');
    const { error } = await supabase.auth.updateUser({ password: f.clave.value });
    ocupado(f, false);
    if (error) return mostrarMensaje(traducir(error), 'error');
    f.reset();
    abrirModal('aviso', null, null, { titulo: 'Contraseña actualizada', texto: 'Listo, ya puedes seguir usando NeumoSpace con tu nueva contraseña.' });
  });

  // Mostrar / ocultar contraseña
  m.querySelectorAll('.ver-clave').forEach(b => b.addEventListener('click', () => {
    const i = b.previousElementSibling; const ver = i.type === 'password';
    i.type = ver ? 'text' : 'password'; b.textContent = ver ? 'Ocultar' : 'Ver';
  }));
}

export function escapar(t) {
  return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

conectarFormularios();
listo = iniciar();
