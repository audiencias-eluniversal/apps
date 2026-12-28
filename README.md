# apps

Herramientas internas de **Audiencias El Universal** para publicación de banners y generación de native ads.

## Estructura del repositorio

```text
apps/
├── .gitignore
├── README.md
├── subir_html/                 # Web app de Apps Script para publicar banners en GitHub Pages
└── generador-native-ads/
    ├── index.html              # Versión web (GitHub Pages) del generador de native ads
    └── local/                  # Versión local (Node.js) — ignorada en Git (.gitignore)
```

---

## 1. `subir_html/`

Aplicación web de **Google Apps Script** para publicar archivos HTML (visores de banners) en:
`https://audiencias-eluniversal.github.io/banners/<nombre>/`

- **`Code.gs`**: normalización de nombres, detección de duplicados/copias, integración con la API de GitHub y reemplazo opcional de `clickTag`.
- **`Index.html`**: formulario de carga y publicación.
- **`appsscript.json`**: configuración de despliegue como web app.

Consulta los pasos de configuración del token (`GITHUB_TOKEN`) y despliegue en [subir_html/README.md](subir_html/README.md).

---

## 2. `generador-native-ads/`

Genera dos paquetes ZIP listos para **Google Ad Manager (GAM)** en los formatos:
- **`300x150`** (`imagen1.jpeg` recortada a `200×300`)
- **`320x100`** (`imagen1.jpeg` recortada a `168×200`)

Cada ZIP contiene `index.html` (plantilla Google Web Designer con **Google Fonts `Roboto`/`Lora`** y `Enabler.js`) e `imagen1.jpeg`.

### Versión web (`index.html`)
Página estática pensada para ejecutarse en el navegador sin backend. Para leer el artículo y evitar problemas de CORS usa:
- `api.microlink.io` (extracción de `og:title` y `og:image`, con límite diario gratuito)
- `wsrv.nl` (intermediario si el sitio bloquea la descarga directa de la imagen)
- CDN de `JSZip` (generación de los ZIP en el cliente)

### Versión local (`local/`) — *no se sube a Git*
Proyecto en Node.js dentro de `generador-native-ads/local/` (excluido por `.gitignore`) que hace lo mismo sin depender de servicios de terceros:

| Función | Servicio web | Reemplazo local |
| --- | --- | --- |
| Lectura de metadatos (`og:title`, `og:image`) | `api.microlink.io` | `fetch` + `cheerio` (con fallback a **Playwright**) |
| Descarga de imagen | `wsrv.nl` | Endpoint local `/api/image` con `fetch` |
| Recorte y redimensionamiento | Canvas del navegador | `sharp` (`cover`, fondo blanco, JPEG q90) |
| Empaquetado ZIP | CDN de `JSZip` | `jszip` local |

- Reutiliza directamente `PLANTILLAS` desde `generador-native-ads/index.html` (sin duplicar las plantillas GWD).
- Los ZIP generados conservan **Roboto / Lora** (Google Fonts) y `Enabler.js` intactos para GAM.
- Solo requiere internet para acceder a la URL del artículo y su foto (y fuentes en la vista previa); si ingresas el título y la foto manualmente, funciona sin conexión.
- El servidor (`http://127.0.0.1:3456`) incluye **autokill automático tras 3 minutos sin actividad** (configurable con `IDLE_TIMEOUT_MS`).

#### Uso rápido (local)
```powershell
cd d:\workspaces\apps\generador-native-ads\local; npm start
```
*(Solo la primera vez, ejecuta `npm install` y opcionalmente `npm run install-browser` si quieres habilitar el fallback de Playwright.)*

Para detenerlo manualmente: `Ctrl + C` en la terminal.

#### Endpoints locales
- `GET /api/config` — formatos, stub de GWD y plantillas leídas de `../index.html`.
- `GET /api/article?url=<url>&engine=auto|fetch|playwright` — extrae `titulo` y `foto`.
- `GET /api/image?url=<url>` — descarga la imagen localmente.
- `POST /api/generate` — recibe `{ formato, url, titulo, nombre, align, imageBase64 }` y devuelve `<nombre>_<formato>.zip`.

---

## Notas de Git

- `.gitignore` excluye `generador-native-ads/local/` para mantener las dependencias y scripts locales fuera del repositorio.

Herramientas internas de **Audiencias El Universal** para publicación de banners y generación de native ads.

## Estructura del repositorio

```text
apps/
├── .gitignore
├── README.md
├── subir_html/                 # Web app de Apps Script para publicar banners en GitHub Pages
└── generador-native-ads/
    ├── index.html              # Versión web (GitHub Pages) del generador de native ads
    └── local/                  # Versión local (Node.js) — ignorada en Git (.gitignore)
```

---

## 1. `subir_html/`

Aplicación web de **Google Apps Script** para publicar archivos HTML (visores de banners) en:
`https://audiencias-eluniversal.github.io/banners/<nombre>/`

- **`Code.gs`**: normalización de nombres, detección de duplicados/copias, integración con la API de GitHub y reemplazo opcional de `clickTag`.
- **`Index.html`**: formulario de carga y publicación.
- **`appsscript.json`**: configuración de despliegue como web app.

Consulta los pasos de configuración del token (`GITHUB_TOKEN`) y despliegue en [subir_html/README.md](subir_html/README.md).

---

## 2. `generador-native-ads/`

Genera dos paquetes ZIP listos para **Google Ad Manager (GAM)** en los formatos:
- **`300x150`** (`imagen1.jpeg` recortada a `200×300`)
- **`320x100`** (`imagen1.jpeg` recortada a `168×200`)

Cada ZIP contiene `index.html` (plantilla Google Web Designer con **Google Fonts `Roboto`/`Lora`** y `Enabler.js`) e `imagen1.jpeg`.

### Versión web (`index.html`)
Página estática pensada para ejecutarse en el navegador sin backend. Para leer el artículo y evitar problemas de CORS usa:
- `api.microlink.io` (extracción de `og:title` y `og:image`, con límite diario gratuito)
- `wsrv.nl` (intermediario si el sitio bloquea la descarga directa de la imagen)
- CDN de `JSZip` (generación de los ZIP en el cliente)

### Versión local (`local/`) — *no se sube a Git*
Proyecto en Node.js dentro de `generador-native-ads/local/` (excluido por `.gitignore`) que hace lo mismo sin depender de servicios de terceros:

| Función | Servicio web | Reemplazo local |
| --- | --- | --- |
| Lectura de metadatos (`og:title`, `og:image`) | `api.microlink.io` | `fetch` + `cheerio` (con fallback a **Playwright**) |
| Descarga de imagen | `wsrv.nl` | Endpoint local `/api/image` con `fetch` |
| Recorte y redimensionamiento | Canvas del navegador | `sharp` (`cover`, fondo blanco, JPEG q90) |
| Empaquetado ZIP | CDN de `JSZip` | `jszip` local |

- Reutiliza directamente `PLANTILLAS` desde `generador-native-ads/index.html` (sin duplicar las plantillas GWD).
- Los ZIP generados conservan **Roboto / Lora** (Google Fonts) y `Enabler.js` intactos para GAM.
- Solo requiere internet para acceder a la URL del artículo y su foto (y fuentes en la vista previa); si ingresas el título y la foto manualmente, funciona sin conexión.
- El servidor (`http://127.0.0.1:3456`) incluye **autokill automático tras 3 minutos sin actividad** (configurable con `IDLE_TIMEOUT_MS`).

#### Uso rápido (local)
```powershell
cd d:\workspaces\apps\generador-native-ads\local; npm start
```
*(Solo la primera vez, ejecuta `npm install` y opcionalmente `npm run install-browser` si quieres habilitar el fallback de Playwright.)*

Para detenerlo manualmente: `Ctrl + C` en la terminal.

#### Endpoints locales
- `GET /api/config` — formatos, stub de GWD y plantillas leídas de `../index.html`.
- `GET /api/article?url=<url>&engine=auto|fetch|playwright` — extrae `titulo` y `foto`.
- `GET /api/image?url=<url>` — descarga la imagen localmente.
- `POST /api/generate` — recibe `{ formato, url, titulo, nombre, align, imageBase64 }` y devuelve `<nombre>_<formato>.zip`.

---

## Notas de Git

- `.gitignore` excluye `generador-native-ads/local/` para mantener las dependencias y scripts locales fuera del repositorio.
