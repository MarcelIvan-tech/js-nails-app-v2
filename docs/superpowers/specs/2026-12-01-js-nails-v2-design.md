# Documento de Diseño — JS Nails v2 (Cotizador Oficial, Agenda en Tiempo Real & Panel Admin)

**Fecha:** 2026-12-01  
**Estado:** Aprobado por el usuario (2026-12-01)  
**Repositorio destino:** `C:\Users\WinterOS\.gemini\antigravity\scratch\js-nails-v2` (nuevo repositorio limpio para GitHub público + despliegue continuo en Netlify)

---

## 1. Intención y Por qué (Intent & Why)

Evolucionar el cotizador web v1 de **JS Nails** —un estudio de uñas real con estética gótica de autor— de un archivo HTML estático monolítico a una **aplicación web Full-Stack profesional en producción**, entregada en **3 fases progresivas** para probar cada hito desde el celular sin romper la versión actual.

### ¿Qué resuelve para el negocio?
1. **Autonomía total de la administradora (novia del usuario):** ya no dependerá de editar código para actualizar precios, habilitar Sábado/Domingo, cambiar turnos o bloquear días.
2. **Agenda real sin empalmes ni bloqueos fantasma:** la clienta ve un calendario gótico interactivo con los horarios realmente libres (los ocupados en **rojo / no disponible**, sin revelar datos ajenos), pero el evento oficial en Google Calendar solo se crea y bloquea cuando la administradora confirma con 1 clic que recibió el anticipo reglamentario de **$50 MXN**.
3. **Sincronización directa hacia Google Calendar:** la administradora ve toda su agenda e información de clientas directamente en la app de Google Calendar de su teléfono, sin necesidad de estar entrando al sitio web a revisar.
4. **Herramienta rápida para atención por redes/chat personal:** cuando está logueada como Admin, dispone de botones ocultos para exportar tanto el **Ticket de Cotización** como la **Disponibilidad del Calendario** en **PNG HD (2x)** con la identidad visual gótica de JS Nails y 0% datos privados de otras clientas.
5. **Proyecto estrella de portafolio / CV en GitHub:** arquitectura moderna limpia en Next.js + TypeScript + PostgreSQL + pruebas automatizadas + secretos fuera del código.

---

## 2. Metas, No-Metas y Anti-Metas

### ✅ Metas
* **Rendimiento móvil fluido a 60 FPS:** eliminar CDNs runtime pesados (Tailwind CDN, DaisyUI full, Animate.css, Lottie sin usar, doble librería de iconos), compilar CSS/JS con Next.js, optimizar imágenes a WebP y animar únicamente con propiedades GPU (`transform`, `opacity`).
* **Identidad Gótica de Autor HD (`DESIGN.md` propio):** paleta Obsidiana (`#09070f`) + Lila Metálico (`#a78bfa` / `#c4b5fd`) + Plata, tipografía Blackletter fiel a la referencia (`UnifrakturMaguntia`), marco gótico vectorial HD en las 4 orillas con **alas superior e inferior animadas a 60 FPS**, logo **"JS Nails"** sticky en la cabecera superior y fondo damasco victoriano oscuro con velo lila sutil.
* **Corrección total de los 6 bugs auditados en v1:** barra móvil sincronizada con total y anticipo reales, `resetCotizador()` completo, `deselectBaseService()` sin apagar decoraciones, toggle limpio en Uña Natural y Press On, scroll y cierre de drawer móvil en validación de formulario, y un solo disparo limpio del efecto de murciélagos.
* **Calendario interactivo privado:** diseño limpio de botones y orientación inspirado en las capturas de referencia, vestido 100% en estética gótica lila/plata, leyendo disponibilidad real de Google Calendar + Supabase.
* **Panel Admin (`/admin`) mobile-first:** protegido con login real (Supabase Auth) y 4 módulos esenciales para gestionar todo desde el teléfono.
* **Exportación PNG HD exclusiva para Admin:** botones invisibles al público general que permiten descargar Ticket y Calendario en PNG HD (2x).

### ❌ No-Metas (fuera de alcance en esta v2)
* Pasarela de pago en línea con tarjeta (Stripe/MercadoPago); el anticipo fijo de **$50 MXN** sigue gestionándose por transferencia/depósito vía WhatsApp y se confirma en 1 clic desde `/admin`.
* Integración con **WhatsApp Business Cloud API** (que exige verificación de Meta Business, plantillas aprobadas y número dedicado).
* Aplicaciones móviles nativas en App Store / Google Play (es una Web App responsiva optimizada para celular).

### 🚫 Anti-Metas (lo que haría fracasar el proyecto aunque "funcione")
* Usar plantillas rosadas genéricas de salón de uñas.
* Exponer nombres, teléfonos, servicios o títulos de eventos de Google Calendar de otras clientas en el frontend público o en la imagen PNG del calendario.
* Bloquear horarios reales en Google Calendar antes de que se confirme el anticipo de $50 MXN.
* Subir llaves privadas, tokens de Google o `SERVICE_ROLE` keys al repositorio público de GitHub.
* Dejar lag o saltos en el scroll del celular por efectos pesados (`background-attachment: fixed`, blurs excesivos o decenas de `drop-shadow` animados).

---

## 3. Restricciones (Constraints)

* **Costo operativo:** **$0 MXN/mes** usando capas gratuitas de **Netlify**, **Supabase**, **Google Calendar API** y **GitHub**.
* **Catálogo base y reglas de negocio:** conservar íntegros los **54 conceptos y precios oficiales** (`precios_js_nails.csv`), la forma de punta incluida a **$0 MXN**, el anticipo reglamentario fijo de **$50 MXN** (solo cuando el total > $0) y la línea oficial **`+52 271 104 5293`** (todo configurable posteriormente desde `/admin`).
* **Zona horaria oficial:** **`America/Mexico_City`** tanto en el cálculo de disponibilidad en el backend como en el renderizado del calendario y eventos de Google Calendar.
* **Privacidad estricta en capa pública:** el endpoint público de disponibilidad solo retorna `{ date, slots: [{ time, status: 'available' | 'unavailable' }] }`. Ningún dato personal viaja al navegador si no hay sesión Admin autenticada.
* **Compatibilidad con el entorno del usuario:** PC Windows con Node v24, npm y Git ya instalados; el proyecto no debe requerir herramientas pagas ni infraestructura compleja para desplegarse.

---

## 4. Enfoques Evaluados y Elección (Approaches)

| Enfoque | Descripción | Ventajas | Contras / Por qué se descarta o elige |
| :--- | :--- | :--- | :--- |
| **A. HTML Estático / Google AI Studio** | Seguir editando un único `index.html` o prototipar en AI Studio | Cero migración inicial | **Descartado:** No existe servidor seguro para guardar llaves privadas de Google Calendar API ni autenticación/BD real para `/admin`; mantener 3,000+ líneas monolíticas se vuelve frágil. |
| **B. Next.js + Firebase (Firestore + Auth)** | Frontend/API en Next.js con base NoSQL de Google | Todo dentro del ecosistema Google | **Descartado:** Firestore (NoSQL) exige modelado manual para consultas relacionales y reportes de citas, y aporta menos peso técnico de SQL relacional en CV frente a PostgreSQL. |
| **C. Next.js + Supabase + Netlify + GitHub (ELEGIDO)** | **Next.js (App Router, TypeScript, Tailwind compilado) + Supabase (PostgreSQL, Auth, Storage) + Netlify Functions + GitHub** en **3 fases desplegables** | SQL real con Row Level Security (RLS), Auth listo para `/admin`, Storage para galería, soporte nativo de Next.js en Netlify gratis, stack altamente valorado en portafolio/CV | Requiere ~15–20 min de configuración inicial guiada de cuentas gratis (Supabase, Google Cloud, Netlify) y dividir la entrega en 3 fases. **Mejor relación potencia, costo $0 y valor profesional.** |

---

## 5. Diseño Detallado por Fases (Decisiones Acordadas)

### FASE 1 — Migración a Next.js, Rediseño Gótico HD, Corrección de Bugs y GitHub + Netlify

1. **Repositorio y Sistema de Diseño (`DESIGN.md`)**
   * Crear `C:\Users\WinterOS\.gemini\antigravity\scratch\js-nails-v2` con Next.js (App Router + TypeScript + Tailwind CSS compilado).
   * Redactar `DESIGN.md` propio de **JS Nails** apoyado en las skills instaladas (`design-md`, `redesign-skill`, `impeccable-design-polish`, `ui-animation`).
   * **Cero CDNs bloqueantes en runtime:** eliminar Tailwind CDN, DaisyUI full, Animate.css, `lottie-web` muerto y Font Awesome; usar `lucide-react` como único set de iconos e inline SVGs vectoriales para elementos de marca (alas, silueta de uña dinámica).
   * **Tipografía con `next/font/google` (sin parpadeo):**
     * `UnifrakturMaguntia` → Logo **"JS Nails"** y encabezados góticos principales (fiel a la referencia Blackletter).
     * `Cinzel` → Subtítulos de lujo y títulos de secciones.
     * `Plus Jakarta Sans` → Cuerpo, precios, calendario y formularios (alta legibilidad numérica y móvil).

2. **Marco Gótico Fijo HD a 60 FPS & Fondo Damasco**
   * **Marco vectorial SVG HD en las 4 orillas** (basado en la referencia `WhatsApp Image 2026-12-01 at 7.03.02 PM.jpeg`), nítido en pantallas Retina/HD sin pixelarse ni deformarse:
     * **Cabecera superior fija (`sticky top-0`):** contiene el logo **"JS Nails"** en `UnifrakturMaguntia` centrado exactamente arriba entre las **alas de murciélago superiores aleteando suavemente a 60 FPS** (solo `transform` en GPU). Al hacer scroll hacia abajo, la cabecera permanece visible en todo momento y se compacta ligeramente para no robar espacio útil en celular.
     * **Orillas laterales responsivas:** filigrana plateada sutil y delgada en móvil (`~8–12px`) y más detallada en escritorio (`~24–32px`), con `pointer-events-none` para no bloquear toques.
     * **Orilla inferior:** **alas de murciélago inferiores aleteando a 60 FPS**, acopladas de forma limpia con la barra flotante de total/ticket en móvil (`pb` calculado) para que nunca se encimen sobre botones ni texto.
     * Soporte automático de `@media (prefers-reduced-motion: reduce)` para pausar el aleteo en dispositivos con reducción de movimiento.
   * **Fondo interior:** textura de **damasco victoriano oscuro** en WebP optimizado/CSS repetible ligero con un **velo lila sutil** (`rgba(167, 139, 250, 0.08)` sobre obsidiana `#09070f`), **sin** `background-attachment: fixed` (evita trabas en iOS Safari y lag de GPU).

3. **Flujo Completo del Cotizador (5 Pasos + Redes)**
   * **Paso 01 — Forma de Punta (`$0 MXN Incluida`):** Almendra, Cuadrada, Estilete y Coffin con los 4 recortes reales optimizados a WebP.
   * **Paso 02 — Servicio Base (Selección Única con Toggle):** pestañas `Uña Natural`, `Soft Gel`, `Acrílico`, `Polygel` y `Press On Kits` (todos los servicios, incluyendo Kits Press On, respetan y requieren fecha + turno en el calendario del Paso 05). Mantiene la tarjeta ataúd escultórica unificada de largo `#1` a `#8` con controles `(-)` / `(+)`, silueta dinámica de uña adaptable a la punta elegida y precio protagónico; arranca en estado limpio (`null` = `$0 MXN`).
   * **Paso 03 — Retiro Previo:** tarjetas ataúd (`Ninguno $0`, `Retiro de gel $50`, `Retiro de acrílico/polygel $100`).
   * **Paso 04 — Decoraciones & Nail Art:** 21 tarjetas ataúd con filtros por categoría (`Todos`, `Efectos`, `Charms`, `Stickers`, `Relieve 3D`, `Hand-Painted`) y títulos íntegros sin recortes.
   * **Paso 05 — Calendario Interactivo, Datos de Cita & Ticket Digital Oficial:**
     * **Calendario Interactivo Gótico** (layout y orientación limpia de botones inspirada en las capturas de referencia `7.00.36 PM.jpeg` y `(1).jpeg`, pero 100% en Obsidiana + Lila Metálico + Plata):
       * Cabecera con selector de mes/año y flechas `<` `>`.
       * Cuadrícula semanal `LUN MAR MIÉ JUE VIE SÁB DOM`.
       * Días configurados como descanso (por defecto **Sábado y Domingo cerrados**, **Lunes a Viernes abiertos**, siempre editables desde Admin) aparecen atenuados y no seleccionables.
       * Al elegir un día hábil, debajo se muestran los **3 horarios fijos configurables**: **`10:00 AM`**, **`1:00 PM`** y **`5:00 PM`** en botones horizontales limpios:
         * **Disponible:** borde lila/plata sutil, seleccionable.
         * **Seleccionado:** relleno lila brillante con glow suave.
         * **Ocupado / No disponible:** marcado claramente en **rojo** (`No disponible`) y bloqueado.
     * **Formulario Vertical de Clienta (estilo limpio debajo/junto al calendario):**
       * `Nombre de la clienta` (obligatorio, validación antispam con al menos una letra).
       * `Tu WhatsApp (10 dígitos)` (obligatorio, validación numérica exacta de 10 dígitos; indispensable para que Google Calendar guarde el contacto y el Admin confirme en 1 clic).
     * **Ticket Digital Oficial:** desglose en vivo en tiempo real, Subtotal, Total a Pagar, caja destacada de **Anticipo Reglamentario Fijo ($50 MXN)** y **Saldo a liquidar en tu cita**, más botón principal **"Enviar cotización a WhatsApp"**, **"Copiar Resumen"** y **"Reiniciar"**.
   * **Sección Instagram Oficial (`@_j.s_nails_`) + Página de Facebook.**

4. **Corrección Garantizada de los 6 Bugs de v1**
   * Estado único centralizado en React (sin desincronización entre DOM, barra móvil y drawer).
   * `resetCotizador()` vuelve todo el estado a limpio (`$0 MXN` en Subtotal, Total, Anticipo y Saldo; barra móvil y drawer actualizados al instante).
   * Deseleccionar el servicio base (toggle haciendo clic de nuevo en el mismo servicio en cualquiera de las 5 pestañas) conserva intactas las decoraciones seleccionadas.
   * Validación en Drawer móvil cierra el drawer automáticamente y hace scroll suave al campo faltante si intenta enviarse incompleto.
   * Un único disparo limpio y ligero de partículas de murciélago donde el usuario hace clic (sin doble disparo al centro de la pantalla).

*(En Fase 1 la disponibilidad del calendario usa una capa de datos local/mock limpia mientras se conecta Supabase en Fase 2 y Google Calendar en Fase 3).*

---

### FASE 2 — Supabase (PostgreSQL + Auth + Storage), Panel Admin Mobile-First & Exportación PNG HD Exclusiva Admin

1. **Modelo de Base de Datos en Supabase (PostgreSQL + RLS)**
   * `services`: catálogo completo sembrado con los 54 conceptos oficiales (`code`, `step`: `'base_natural' | 'base_extension' | 'base_presson' | 'retiro' | 'decor'`, `category`, `sub_category`, `pricing_mode`: `'fixed' | 'per_unit'`, `name`, `price`, `unit`, `description`, `sort_order`, `is_active`).
   * `studio_settings` (registro único de configuración del estudio):
     * `working_days`: por defecto `[1, 2, 3, 4, 5]` (Lunes a Viernes; Sábado `6` y Domingo `0` desactivados por defecto).
     * `time_slots`: por defecto `["10:00", "13:00", "17:00"]` (`10:00 AM`, `1:00 PM`, `5:00 PM`).
     * `slot_duration_minutes`: por defecto `150` (**2.5 horas**, editable libremente en el Admin a 180 min / 3 hrs o cualquier valor).
     * `min_lead_hours`: `3` (mismo día permitido con mínimo **3 horas de anticipación** antes del inicio del turno; editable en el Admin).
     * `booking_horizon_days`: `60` (calendario navegable hasta **60 días hacia adelante**; editable en el Admin).
     * `deposit_amount`: `50` (MXN).
     * `whatsapp_phone`: `"522711045293"`.
   * `blocked_dates`: bloqueos manuales por día completo o por horario específico (`date`, `time_slot nullable`, `reason`).
   * `appointments`: solicitudes y citas (`folio` único secuencial ej. `JSN-001`, `client_name`, `client_phone`, `appointment_date NOT NULL`, `time_slot NOT NULL`, `duration_minutes`, `status`: `'pending_deposit' | 'confirmed' | 'completed' | 'cancelled'`, `breakdown_json`, `subtotal`, `deposit_amount`, `total`, `balance`, `google_event_id`, `notes`, `created_at`). Múltiples clientas pueden enviar solicitud `pending_deposit` para un mismo turno ("la primera en pagar gana"); existe índice único parcial en `(appointment_date, time_slot) WHERE status = 'confirmed'` para impedir cualquier doble confirmación simultánea desde `/admin`.
   * `gallery_photos`: trabajos subidos al Storage de Supabase (`image_url`, `caption`, `sort_order`, `is_visible`).
   * **Seguridad RLS (Row Level Security):**
     * Público (`anon`): puede leer `services` activos, `studio_settings` públicos (sin datos sensibles), `gallery_photos` visibles, e insertar citas nuevas únicamente en estado `pending_deposit` vía Server Route / RPC validada. **Nunca** puede leer filas completas de `appointments` ni ver nombres/teléfonos de otras clientas.
     * Admin (`authenticated` con email autorizado de la administradora): acceso completo de lectura y escritura.

2. **Panel Admin Privado (`/admin`) — Mobile-First con 4 Módulos**
   * Acceso con correo y contraseña mediante Supabase Auth (`/admin/login`) pensado para usarse cómodamente desde el celular:
   * **Módulo 1 — Solicitudes y Citas:**
     * Tabs por estado: *Pendientes de anticipo*, *Confirmadas*, *Historial / Canceladas*.
     * Cada tarjeta muestra folio `#JSN-XXX`, nombre, WhatsApp, fecha y turno, desglose, total/anticipo/saldo.
     * Botones táctiles de 1 clic: **"Confirmar anticipo ($50)"** (marca `confirmed`, bloquea turno en rojo y crea evento en Google Calendar en Fase 3), **"Enviar Confirmación por WhatsApp"**, **"Enviar Recordatorio"**, **"Completar"** o **"Cancelar"** (libera el horario).
     * Botón **"Agendar / Bloquear horario manual"** para clientas de confianza que reservan directo por chat.
   * **Módulo 2 — Catálogo y Precios:**
     * Editar precio, nombre o descripción de cualquiera de los 54 servicios, ocultar temporalmente o agregar un concepto nuevo dentro de **Uña Natural**, **Press On**, **Retiros** y **Decoraciones** (eligiendo categoría y modo de cobro fijo o por uña/pieza); las 4 formas de punta con foto y la escala de largos `#1–#8` mantienen su selector visual dedicado (editables en nombre y tarifa).
   * **Módulo 3 — Horarios y Días Inhábiles:**
     * Switches rápidos por día (`Lun`, `Mar`, `Mié`, `Jue`, `Vie`, **`Sáb`**, **`Dom`**) para activar/desactivar días laborales con 1 toque.
     * Editor de horarios disponibles (agregar, quitar o cambiar las horas de `10:00 AM`, `1:00 PM`, `5:00 PM`).
     * Selector de duración del bloque por cita (ej. `2.5 hrs` / `3 hrs`, etc.) y bloqueo rápido de vacaciones o días festivos.
   * **Módulo 4 — Galería y Configuración:**
     * Subir nuevas fotos de trabajos al estudio y editar anticipo fijo o número de WhatsApp receptor.

3. **Exportación en Imagen PNG HD (2x) — EXCLUSIVA DE ADMIN**
   * Verificación de sesión autenticada en servidor/cliente: **si el visitante es una clienta normal, estos botones NO se renderizan ni existen en pantalla**.
   * Cuando la administradora está logueada y abre el cotizador:
     * **Botón oculto en el Ticket Digital: "Descargar Ticket (PNG HD)"** — genera una tarjeta PNG 2x nítida con la estética gótica de JS Nails, fecha, desglose, total, anticipo y saldo, lista para mandar por Messenger, Instagram DM o WhatsApp cuando cotiza manualmente.
     * **Botón oculto en el Calendario: "Descargar Calendario (PNG HD)"** — genera una imagen PNG 2x vertical/cuadrada en HD optimizada para redes sociales/historias mostrando el mes, los días abiertos y cuáles horarios están disponibles vs ocupados en rojo — **sin mostrar ningún nombre, teléfono ni dato privado de clientas**.

---

### FASE 3 — Integración en Tiempo Real con Google Calendar + WhatsApp Inteligente

1. **Integración Segura Backend con Google Calendar API**
   * Autenticación mediante **Google Service Account** (o OAuth2 con refresh token guardado en variables de entorno de servidor en Netlify — nunca expuesto al navegador). El calendario principal de tu novia (y opcionalmente cualquier calendario secundario configurado en `GOOGLE_CALENDAR_IDS`, default `primary`) se comparte una sola vez con el proyecto para leer eventos personales + eventos de trabajo.
   * **Dirección de sincronización (Decisión del Builder):** lectura en tiempo real vía `freebusy.query` desde Google Calendar → App (de modo que cualquier evento personal o movimiento que la administradora haga directo en su Google Calendar bloquee el hueco correspondiente al instante), y escritura oficial unidireccional `/admin` → Google Calendar al confirmar o cancelar citas de JS Nails (evitando complejidad de webhooks Watch bidireccionales).
   * **`GET /api/availability?month=YYYY-MM` (o fecha específica):**
     1. Lee `studio_settings` (`working_days`, `time_slots`, `slot_duration_minutes`) y `blocked_dates` en Supabase.
     2. Consulta citas `confirmed` en Supabase para el rango de fechas.
     3. Consulta `calendar.freebusy.query` en tiempo real sobre `GOOGLE_CALENDAR_IDS` (zona `America/Mexico_City`).
     4. Para cada día laboral y cada turno configurado (ej. `10:00`, `13:00`, `17:00`), calcula la ventana `[inicio, inicio + duración]` (ej. `10:00–12:30` con `2.5 hrs`). Si se traslapa con cualquier evento ocupado de Google Calendar, bloqueo manual o cita confirmada, lo marca **`unavailable`** (pintado en rojo en el calendario).
     5. Devuelve al navegador **únicamente** la lista de disponibilidad pública sin títulos ni detalles de eventos.
   * **Sincronización Admin → Google Calendar y Regla de Empates:**
     * Al pulsar **"Confirmar anticipo ($50)"** en `/admin`: API Route protegida valida que ese horario siga libre en Supabase + Google Calendar (bloqueando cualquier doble confirmación simultánea), crea el evento en Google Calendar (`summary: "💅 JSN-001 | Mariana López — Soft Gel #3"`, `start`, `end`, `description` con WhatsApp de la clienta, punta, retiro, decoraciones, total, anticipo $50 y saldo por liquidar) y guarda el `google_event_id` en Supabase.
     * Si en `/admin` se cancela una cita confirmada, el backend elimina automáticamente el evento en Google Calendar y el horario vuelve a aparecer disponible.

2. **Flujo de WhatsApp Inteligente (Cero Meta Business)**
   * Al pulsar **"Enviar cotización a WhatsApp"**:
     1. Valida en frontend y backend nombre (con letras), WhatsApp (10 dígitos), servicio base y que el horario elegido siga disponible.
     2. Guarda la solicitud en Supabase con estado `pending_deposit` y genera el folio único `#JSN-XXX` (sin bloquear todavía en Google Calendar; múltiples clientas pueden enviar solicitud para el mismo turno hasta que una pague el anticipo).
     3. Muestra confirmación en pantalla con el folio y abre `https://wa.me/522711045293?text=...` con el ticket oficial limpio incluyendo el folio `#JSN-XXX`, fecha/hora solicitada y recordatorio del anticipo de $50.
   * Desde `/admin`, un clic en **"Confirmar por WhatsApp"** o **"Enviar recordatorio"** abre directo `wa.me/52<tel_clienta>` con mensaje prellenado personalizado con su nombre, fecha, hora y saldo pendiente.

---

## 6. Decisiones Técnicas que Toma el Builder (para Revisión)

1. **Librería de exportación PNG HD:** usar **`html-to-image`** (con plantilla off-screen dedicada en React renderizada a `pixelRatio: 2`) porque respeta fuentes web (`UnifrakturMaguntia`, `Cinzel`, `Plus Jakarta Sans`), SVGs y `clip-path` con mayor fidelidad que `html2canvas`.
2. **Estructura de carpetas en Next.js App Router:** `src/app/` (pública `/` + `/admin` + `/api/availability`, `/api/appointments`, `/api/admin/...`), `src/components/`, `src/lib/` (`supabase/`, `google-calendar.ts`, `pricing.ts`, `availability.ts`), `DESIGN.md`, `tests/`.
3. **Cálculo de zona horaria:** centralizar utilidades de fecha/hora en `America/Mexico_City` (usando `date-fns` / `Intl` con offset explícito `-06:00` en México sin horario de verano) para evitar corrimientos de día/hora entre el servidor de Netlify (UTC) y el celular de la clienta.
4. **Dirección de sincronización con Google Calendar:** `/admin` actúa como fuente de verdad para crear/cancelar eventos de JS Nails hacia Google Calendar, mientras `freebusy.query` lee en tiempo real cualquier evento personal o bloqueo desde Google Calendar hacia la app (sin webhooks Watch bidireccionales).
5. **Catálogo extensible sin romper UX especial:** desde `/admin` se pueden editar los 54 conceptos actuales y añadir nuevos servicios en Uña Natural, Press On, Retiros y Decoraciones (`fixed` o `per_unit`), manteniendo intacta la UI especializada de puntas con foto y largos `#1–#8`.
6. **Calidad y pruebas automatizadas:** suite con **Vitest** verificando cálculo de los 54 conceptos, regla de anticipo de $50, validaciones antispam y lógica de traslapes de horarios (`available` vs `unavailable`), además de `npm run build` / `tsc --noEmit` sin errores antes de cada entrega.
7. **Seguridad y Portafolio GitHub:** `.env.example` documentado, `.gitignore` estricto para `.env*`, y un `README.md` profesional con arquitectura, capturas y guía de setup.

> **Reglas confirmadas de agenda (2026-12-01):** Duración inicial confirmada en **2.5 horas (`150` min)** editable en `/admin`; solicitudes simultáneas en estado `pending_deposit` permitidas con bloqueo exclusivo al confirmar el anticipo; todos los servicios —incluidos **Kits Press On**— requieren fecha y horario válido en el calendario; mismo día habilitado con mínimo **3 horas de anticipación** y **60 días** de horizonte futuro.
