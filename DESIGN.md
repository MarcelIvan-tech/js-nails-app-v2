# DESIGN.md — JS Nails System (Obsidiana Gótica & Lila Metálico)

## 1. Identidad Visual
* **Marca:** JS Nails *(sin la palabra "Studio")*.
* **Dirección estética:** Gótico moderno / Victorian Dark Romance — contraste alto, filigrana plateada, acentos lila místicos y siluetas de ataúd. **Prohibido usar estéticas rosas genéricas.**
* **Fondo:** Textura damasco victoriano oscuro (`/assets/bg-damask.webp`) sobre obsidiana `#09070f` con velo lila sutil (`rgba(167, 139, 250, 0.08)`). Sin `background-attachment: fixed`.

## 2. Paleta Oficial (Design Tokens)
| Token | Hex / Valor | Uso |
| :--- | :--- | :--- |
| `--color-goth-950` | `#09070f` | Fondo raíz obsidiana |
| `--color-goth-900` | `#0f0c18` | Superficie de tarjetas base y barra móvil |
| `--color-goth-850` | `#161224` | Inputs, tarjetas secundarias y botones neutros |
| `--color-goth-700` | `#2e2644` | Divisores y bordes sutiles |
| `--color-lilac-300` | `#d8b4fe` | Acentos de texto lila claro, checks y tarifas |
| `--color-lilac-400` | `#c4b5fd` | Bordes activos e iconos destacados |
| `--color-lilac-500` | `#a78bfa` | Botones seleccionados, focus rings y brillo principal |
| `--color-lilac-600` | `#8b5cf6` | CTAs primarios lila |
| `--color-silver-200` | `#e2e8f0` | Texto principal y filigrana plateada del marco |
| `--color-silver-400` | `#94a3b8` | Texto secundario descriptivo |
| `--color-unavailable` | `#fb7185` / `#ef4444` | Horarios ocupados / **No disponible** en el calendario |
| `--color-whatsapp` | `#059669` → `#0d9488` | Botón principal de envío a WhatsApp |

## 3. Tipografía (`next/font/google`)
* **Gótica de Marca (`--font-gothic`):** `UnifrakturMaguntia` (peso `400`) — Logo sticky `"JS Nails"` y nombre del ticket.
* **Lujo / Encabezados (`--font-luxury`):** `Cinzel` (pesos `600`, `700`, `800`) — Títulos de sección (`Paso 01..05`).
* **Interfaz & Números (`--font-sans`):** `Plus Jakarta Sans` (`400..800`) — Precios con `tabular-nums`, calendario, formularios y descripciones.

## 4. Geometría & Componentes Clave
* **Marco Gótico Fijo HD (`GothicFrame`):** SVG vectorial en las 4 orillas. Cabecera superior `sticky top-0` con el logo `"JS Nails"` centrado entre dos alas superiores aleteando a 60 FPS; bordes laterales delgados en móvil (`10px`) y amplios en desktop (`28px`); alas inferiores en espejo acopladas encima/debajo sin tapar la barra móvil.
* **Tarjetas Ataúd (`CoffinCard`):** `clip-path: polygon(18% 0, 82% 0, 100% 24%, 82% 100%, 18% 100%, 0 24%)` usando doble capa (`border` + `inner`) para trazo lila nítido y sin deformar texto ni truncar títulos de 3 renglones.
* **Calendario Interactivo:** orientación vertical limpia (mes + `< >`, cuadrícula `LUN–DOM`, días de descanso atenuados, 3 turnos horizontales `10:00 AM` / `1:00 PM` / `5:00 PM`, estado rojo explícito para ocupados).

## 5. Reglas de Animación & Rendimiento (60 FPS)
1. Animar **únicamente** `transform` y `opacity` (prohibido animar `width`, `height`, `top`, `left` o usar `transition: all`).
2. Toda animación SVG de alas debe ejecutarse sobre un `<g>` con `transform-box: fill-box`.
3. Botones táctiles con `touch-action: manipulation` y feedback `:active` inmediato (`scale(0.97)`).
4. Respetar `@media (prefers-reduced-motion: reduce)` desactivando aleteos y partículas.
5. Cero CDNs runtime (Tailwind compilado, `lucide-react`, `next/font`).
