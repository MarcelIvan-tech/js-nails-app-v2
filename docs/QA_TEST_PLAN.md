# Plan Maestro de Pruebas QA — JS Nails v2

**Proyecto:** JS Nails v2 (Cotizador Interactivo, Agenda Privada en Tiempo Real & Panel Admin)  
**Rol QA:** Validación Funcional End-to-End, Pruebas Negativas, Seguridad/RBAC, Exportación PNG HD y Mobile Responsive  
**Zona horaria oficial bajo prueba:** `America/Mexico_City` (`UTC-06:00`)

---

## 1. Estrategia de Cobertura (Automatizada vs. Manual)

### Cobertura Automatizada (Vitest — 11 archivos / APIs, Lógica & Seguridad)
Las pruebas unitarias, de contrato API, seguridad RBAC, cálculos financieros y concurrencia se ejecutan de forma automatizada en CI/local mediante `npm test`:
* `tests/pricing-and-validation.test.ts` — Los 54 servicios, puntas `$0`, anticipo fijo `$50`, normalización telefónica `+52` y antispam.
* `tests/availability.test.ts` — Bloques de `2.5 hrs`, regla de mínimo `3 hrs` el mismo día, `60 días` de horizonte y traslapes.
* `tests/admin-auth-security.test.ts` — Lista blanca fail-closed `ADMIN_ALLOWED_EMAILS`, cierre de sesión `403` a intrusos.
* `tests/appointments-and-availability-api.test.ts` — Cero PII en `GET /api/availability`, recálculo financiero en servidor y `409` en horario ocupado.
* `tests/admin-api-routes.test.ts` — Protección `401/403` en los 9 endpoints Admin, `23505 -> 409` y validación MIME/tamaño (`5 MB`) en uploads.
* `tests/security-hardening.test.ts` — Inyección de propiedades (`constructor`/`toString`), fechas imposibles (`2026-02-30`), vacaciones `workingDays: []` y fail-closed `503`.
* `tests/google-calendar-sync.test.ts` — Firma JWT `RS256`, `FreeBusy` multipunto sin PII, creación/cancelación/rollback de eventos en Google Calendar.
* `tests/cotizador-ui.test.tsx`, `tests/admin-ui-and-png.test.tsx`, `tests/admin-dashboard.test.tsx`, `tests/schema-seed-consistency.test.ts`.

### Cobertura Manual Funcional & Mobile (Tu ejecución QA)
Validación en navegador real (Desktop y Celular en red 4G/WiFi) sobre la URL pública de Netlify para confirmar experiencia de usuario, persistencia real en Supabase, apertura nativa de WhatsApp, exportación visual `AdminPngExporter` y eventos en Google Calendar.

---

## 2. Matriz de Casos de Prueba Funcionales (`TC-01` a `TC-24`)

### A. Cotizador Público & Cálculos (Smoke + Funcional + Negativo)

| ID | Título | Precondiciones | Pasos de Ejecución | Resultado Esperado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Estado inicial limpio | Abrir `/` sin caché | Verificar Total, Anticipo, Saldo, Ticket y barra inferior móvil | Todo inicia en `$0 MXN`; ningún servicio base preseleccionado; barra móvil sincronizada | `[ ]` |
| **TC-02** | Selección de punta gratis | Ninguna | Tocar **Almendra**, revisar Ticket y volver a tocar **Almendra** | Muestra `$0 MXN (Incluida)`; segundo toque desmarca | `[ ]` |
| **TC-03** | Toggle de Base conservando extras | Agregar `1` charm (`$25`) | 1. Elegir **Gel semipermanente** (`$150`)<br>2. Volver a tocar la misma tarjeta para desmarcar | Sube a `$175 MXN`; al desmarcar vuelve a `$25 MXN` conservando el charm | `[ ]` |
| **TC-04** | Largo dinámico #1–#8 y recálculo | Ninguna | Abrir pestaña **Soft Gel**, subir con `(+)` hasta **Largo #3** (`$300`), agregar `4x` Cat Eye (`$20`), Retiro acrilico (`$100`) y `2x` Nail Art peq (`$50`) | Subtotal `$470 MXN`, Total `$470 MXN`, Anticipo fijo `$50 MXN`, Saldo `$420 MXN` | `[ ]` |
| **TC-05** | Total menor a `$50 MXN` (Regla límite) | Ticket en `$0` | Agregar únicamente `1x` **Par de charms chicos** (`$25 MXN`) | Total `$25 MXN`, Anticipo `$25 MXN`, Saldo `$0 MXN` (nunca saldo negativo) | `[ ]` |
| **TC-06** | Reinicio completo (`RESET_ALL`) | Cotización llena con fecha y nombre | Tocar **Reiniciar** | Todos los pasos, fecha/hora, nombre, teléfono y barra móvil regresan a `$0 MXN` y vacío | `[ ]` |

---

### B. Calendario Público, Validación Negativa & Reserva WhatsApp

| ID | Título | Precondiciones | Pasos de Ejecución | Resultado Esperado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-07** | Días de descanso por defecto | Config default Lun–Vie | Abrir calendario y tocar un Sábado o Domingo | Días atenuados/deshabilitados; no permiten selección ni muestran turnos activos | `[ ]` |
| **TC-08** | Regla de mismo día (`min 3 hrs`) | Hoy día hábil en CDMX | Ver turnos de la fecha de hoy cerca de la hora de corte (`10:00 AM`, `1:00 PM`, `5:00 PM`) | Turnos con menos de 3 horas de margen aparecen bloqueados como `No disponible` en rojo | `[ ]` |
| **TC-09** | Validación negativa antispam | Base elegida, fecha/turno elegidos | Intentar enviar con nombre `12345` o teléfono `271104` (6 dígitos) | Bloquea envío, enfoca campo con error y muestra recuadro rojo con mensaje claro; no registra cita | `[ ]` |
| **TC-10** | Kits Press On también exigen cita | Elegir `Kits de Press On - Cortas` | Intentar enviar sin seleccionar fecha/horario en el calendario | Bloquea envío indicando elegir fecha y turno válido | `[ ]` |
| **TC-11** | Creación de solicitud + Folio `#JSN-XXX` + WhatsApp | Horario libre | Llenar set, fecha, hora, nombre real, WhatsApp 10 dígitos y pulsar **Enviar cotización a WhatsApp** | Registra folio `#JSN-XXX`, muestra tarjeta verde con botón **Abrir WhatsApp ahora** y abre `wa.me/522711045293` con el folio incluido (sin la palabra "Studio") | `[ ]` |

---

### C. Seguridad, RBAC & Acceso Privado

| ID | Título | Precondiciones | Pasos de Ejecución | Resultado Esperado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-12** | Visitante público NO ve controles Admin ni PNG | Navegador incógnito sin sesión | Visitar `/`, intentar visitar `/admin` directo | En `/` no existen botones PNG ni barra Admin; `/admin` redirige inmediatamente a `/admin/login` | `[ ]` |
| **TC-13** | Bloqueo a correo no autorizado (`403`) | Cuenta ajena creada en Auth fuera de `ADMIN_ALLOWED_EMAILS` | Intentar entrar en `/admin/login` con correo ajeno | Rechaza con mensaje de acceso denegado; sesión se destruye | `[ ]` |
| **TC-14** | Login válido de 2 administradores | Cuentas en `ADMIN_ALLOWED_EMAILS` | Entrar en `/admin/login` con `darkreach14@gmail.com` y luego probar con `cyriseth@gmail.com` | Ambos entran a `/admin`; al volver a `/` aparece barra **`Modo Admin activo • Ir al Panel • Salir`** | `[ ]` |

---

### D. Panel `/admin` — Los 4 Módulos y Regla de Empates

| ID | Título | Precondiciones | Pasos de Ejecución | Resultado Esperado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-15** | Confirmar anticipo (`$50`) + bloqueo público en rojo | Cita `#JSN-001` en Pendientes | En **Solicitudes y Citas**, pulsar **Confirmar anticipo ($50)** y luego recargar `/` en incógnito | Pasa a Confirmadas; en `/` ese horario se pinta rojo **No disponible** sin mostrar nombre ni teléfono de la clienta | `[ ]` |
| **TC-16** | Empate entre dos solicitudes (`409 Conflict`) | Enviar 2 solicitudes pendientes al mismo día/hora (`#JSN-002` y `#JSN-003`) | Confirmar `#JSN-002` y luego intentar confirmar `#JSN-003` | `#JSN-002` confirma; `#JSN-003` se bloquea con error claro de horario ya ocupado (`409`) | `[ ]` |
| **TC-17** | WhatsApp Confirmación & Recordatorio 1-clic | Cita confirmada | Pulsar **Confirmar por WhatsApp** y **Enviar recordatorio** | Abren `wa.me/52<tel_clienta>` con su nombre, folio `#JSN-XXX` y saldo exacto | `[ ]` |
| **TC-18** | Edición de precios y creación de servicio | Sesion Admin en `/admin` | En **Catálogo y Precios**, editar tarifa de un servicio y agregar un servicio nuevo; revisar `/` | Los cambios aparecen inmediatamente en el cotizador público tras recargar | `[ ]` |
| **TC-19** | Habilitar Sábado/Domingo y bloque manual de vacaciones | Sesión Admin en `/admin` | En **Horarios y Días**, encender **Sáb**, cambiar duración a `180` min y guardar; agregar fecha bloqueada manual | El Sábado queda habilitado en `/` con leyenda `Bloques de 3 hrs`; la fecha bloqueada aparece en rojo no disponible | `[ ]` |

---

### E. Pruebas Manuales Exclusivas: `AdminPngExporter` & Google Calendar (Fase 3)

| ID | Título | Precondiciones | Pasos de Ejecución | Resultado Esperado | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-20** | **Manual PNG HD: Ticket Digital** | Sesión Admin en `/` | 1. Armar cotización completa + clienta + fecha/hora<br>2. Pulsar **Descargar Ticket (PNG HD)**<br>3. Abrir imagen descargada en PC y celular | Descarga `js-nails-ticket-*.png` nítida (ancho `1080px` 2x); fuentes `JS Nails` gótica y números bien alineados sin cortes ni texto montado | `[ ]` |
| **TC-21** | **Manual PNG HD: Calendario Semanal & Mensual (0% PII)** | Sesión Admin en `/`, con al menos 1 cita confirmada | 1. Seleccionar **Vista Semanal** → pulsar **Descargar Calendario (PNG HD)**<br>2. Cambiar a **Vista Mensual** → pulsar **Descargar Calendario (PNG HD)**<br>3. Auditar visualmente ambas imágenes | Muestran `Disponible` / `No disponible` (rojo) / `Descanso` en estética gótica HD y **CERO** nombres, teléfonos o folios de clientas | `[ ]` |
| **TC-22** | Bloqueo automático desde evento personal en Google Calendar | Fase 3 conectada | Crear evento personal `"Dentista"` en el Google Calendar de tu novia de `1:00 PM` a `2:30 PM` en un día hábil; recargar `/` | El turno `1:00 PM` aparece rojo **No disponible** al instante y `/` no revela la palabra `"Dentista"` en HTML ni en Network (`/api/availability`) | `[ ]` |
| **TC-23** | Creación de evento morado al confirmar en `/admin` | Fase 3 conectada | Confirmar una cita `#JSN-XXX` en `/admin` | Aparece insignia `Google Calendar ✓` en la tarjeta y en Google Calendar de tu novia se crea evento morado (`colorId 3`) con título `💅 #JSN-XXX \| Nombre — Base` y todo el desglose | `[ ]` |
| **TC-24** | Liberación al cancelar en `/admin` | Cita sincronizada del TC-23 | Pulsar **Cancelar** en esa cita dentro de `/admin` | El evento morado desaparece del Google Calendar de tu novia y el horario vuelve a quedar **Disponible** en `/` | `[ ]` |

---

## 3. Plantilla de Reporte de Defectos (Bug Report Template)

Usa este formato cuando encuentres un problema durante las pruebas funcionales/móviles:

```markdown
### [BUG-XX] Título corto del problema
- **Caso de prueba relacionado:** TC-XX
- **Severidad:** Crítica / Alta / Media / Baja
- **Dispositivo y Navegador:** (Ej. iPhone Safari / Android Chrome / Desktop Brave)
- **Pasos para reproducir:**
  1. ...
  2. ...
- **Resultado Actual:** Qué ocurrió o captura de error
- **Resultado Esperado:** Qué debía pasar
- **Evidencia (Console / Network / Screenshot):** ...
```
