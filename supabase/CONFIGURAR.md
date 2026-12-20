# Conectar NeumoSpace con Supabase

Con esto funcionan el **registro con correo** y el **guardado de notas** de la autoevaluación.

> ✅ **Ya hecho (15/12/2026):** proyecto `neumospace` (São Paulo) creado; tablas y seguridad aplicadas; `js/config.js` con la URL y la clave; **Site URL** `http://localhost:5500` y **Redirect URLs** `http://localhost:5500/**`, `http://127.0.0.1:5500/**` y `https://neumospace.vercel.app/**`; **GitHub** activado (OAuth App "NeumoSpace" en la cuenta DevonFerrer) y **Google** activado (proyecto de Google Cloud `neumospace`, cliente "NeumoSpace Web").
> ⚠️ Google está en modo **Prueba**: solo pueden entrar los Gmail añadidos en Google Cloud → Google Auth Platform → **Audience → Test users** (hasta 100). Ya está `fchjohn30@gmail.com`.
> Falta solo el **SMTP propio** si van a registrarse muchos estudiantes con correo y contraseña.
> Panel del proyecto: https://supabase.com/dashboard/project/gqgslnhgyenwdzpemmuq

## 1. Crear el proyecto

1. Entra a [supabase.com](https://supabase.com) → **New project**.
2. Ponle de nombre `neumospace`, elige una contraseña para la base de datos (guárdala) y la región **South America (São Paulo)**.

## 2. Crear las tablas

1. En el menú izquierdo: **SQL Editor** → **New query**.
2. Copia todo el archivo `supabase/esquema.sql`, pégalo y pulsa **Run**.
3. En **Table Editor** deberían aparecer las tablas `perfiles` y `evaluaciones`.

## 3. Configurar el inicio de sesión

En **Authentication → URL Configuration**:

| Campo | Valor (mientras trabajamos en local) |
|---|---|
| **Site URL** | `http://localhost:5500` |
| **Redirect URLs** | `http://localhost:5500/**` y `http://127.0.0.1:5500/**` |

Así el enlace del correo de confirmación vuelve a tu página local. Cuando se publique en Vercel, se añade `https://neumospace.vercel.app/**`.

En **Authentication → Sign In / Providers → Email**, deja activado **Confirm email**: el estudiante tiene que confirmar su correo antes de entrar.

> ⚠️ El correo incluido en Supabase **solo envía a los correos de los miembros de tu organización** y muy pocos por hora: sirve para tus pruebas, no para estudiantes. Para la clase completa conviene configurar un SMTP propio en **Authentication → Emails → SMTP Settings** (por ejemplo, una cuenta de Gmail con contraseña de aplicación, o Resend).

## 3b. Ingresar con Google y GitHub

Los botones **Continuar con Google** y **Continuar con GitHub** ya están en la página. Para que funcionen, cada servicio necesita una "app OAuth" que le dé a Supabase un **Client ID** y un **Client Secret**.

La dirección de retorno (callback) para ambos es:

```
https://gqgslnhgyenwdzpemmuq.supabase.co/auth/v1/callback
```

### GitHub (5 minutos)

1. Entra a https://github.com/settings/developers → **OAuth Apps** → **New OAuth App**.
2. **Application name:** `NeumoSpace` · **Homepage URL:** `http://localhost:5500` · **Authorization callback URL:** la dirección de arriba.
3. Pulsa **Register application**, copia el **Client ID** y genera un **Client secret** (**Generate a new client secret**).
4. En Supabase: **Authentication → Sign In / Providers → GitHub** → actívalo, pega el Client ID y el Client Secret → **Save**.

### Google (10 minutos)

1. Entra a https://console.cloud.google.com → crea un proyecto (por ejemplo `NeumoSpace`).
2. **APIs y servicios → Pantalla de consentimiento de OAuth** (o **Google Auth Platform**): tipo **Externo**, nombre `NeumoSpace`, tu correo como soporte y contacto → guardar.
3. En **Público / Audience**, mientras esté en modo *Prueba*, añade como **usuarios de prueba** los correos Gmail que van a entrar (o pulsa **Publicar app** para que entre cualquiera).
4. **Credenciales → Crear credenciales → ID de cliente de OAuth** → tipo **Aplicación web**:
   - **Orígenes de JavaScript autorizados:** `http://localhost:5500`
   - **URI de redireccionamiento autorizados:** la dirección de arriba.
5. Copia el **ID de cliente** y el **Secreto del cliente**.
6. En Supabase: **Authentication → Sign In / Providers → Google** → actívalo, pega ambos → **Save**.

Si un proveedor todavía no está activado, la página muestra un aviso y el estudiante puede usar su correo y contraseña.

## 4. Pegar las claves en el proyecto

En **Project Settings → API** (o **API Keys**) copia:

- **Project URL** → `https://xxxxxxxx.supabase.co`
- **anon public** o **Publishable key**

y pégalas en `js/config.js`:

```js
export const SUPABASE_URL = 'https://xxxxxxxx.supabase.co';
export const SUPABASE_KEY = 'eyJhbGciOi...';   // o sb_publishable_...
```

⚠️ Nunca pongas la **service_role** / **secret key**: esa da acceso total a la base de datos.

## 5. Probar en local

En VS Code, en la carpeta del proyecto:

```bash
npm start            # abre http://localhost:5500
```

(o usa la extensión **Live Server**, que también usa el puerto 5500).

1. Pulsa **Explorar ahora** → aparece el formulario → **Crear cuenta**.
2. Abre el correo de confirmación → vuelves a la página con la sesión iniciada.
3. Explora el modelo y pulsa **Evaluarme** (o baja a la sección **Autoevaluación**).
4. Al terminar, la nota se guarda y aparece en **Mis notas**.

## Ver las notas de todos (docente)

En **SQL Editor**:

```sql
select * from public.notas_estudiantes;

-- Resumen por estudiante
select nombre, correo, max(nota) as mejor, round(avg(nota), 1) as promedio, count(*) as intentos
from public.notas_estudiantes
group by nombre, correo
order by mejor desc;
```
