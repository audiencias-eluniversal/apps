/**
 * Publicador de banners · El Universal
 * Sube el HTML de un artefacto de Claude a GitHub Pages:
 *   banners/<nombre>/index.html
 * El token de GitHub vive en Propiedades del script (GITHUB_TOKEN).
 */

const REPO_OWNER = 'audiencias-eluniversal';
const REPO_NAME = 'banners';
const BRANCH = 'main';

const MAX_BYTES = 20 * 1024 * 1024; // bloqueo
const WARN_BYTES = 5 * 1024 * 1024; // aviso
const MAX_SLUG = 60;
const RESERVADOS = ['index', 'assets', '404', 'cname', 'pruebas', 'readme', 'github', 'static'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Publicador de Banners · El Universal');
}

/* ───────────── API para el formulario ───────────── */

/**
 * Calcula el nombre sugerido y revisa duplicados/parecidos.
 * @param {string} texto  nombre del archivo o nombre escrito a mano
 * @param {boolean} manual  true si lo escribió el usuario (no se quitan sufijos de copia)
 */
function verificarNombre(texto, manual) {
  const original = String(texto || '');
  const base = manual ? original : quitarCopia_(original);
  const slug = limpiarNombre_(base);
  const recortado = !manual && limpiarNombre_(original) !== slug;

  if (!slug) {
    return { valido: false, slug: '', mensaje: 'Escribe un nombre válido (letras o números).' };
  }
  if (RESERVADOS.indexOf(slug) !== -1) {
    return { valido: false, slug: slug, mensaje: 'El nombre «' + slug + '» está reservado. Elige otro.' };
  }

  const carpetas = listarCarpetas_();
  const existe = carpetas.indexOf(slug) !== -1;
  const baseSlug = baseFuerte_(slug);
  const similares = carpetas.filter(function (c) {
    return c !== slug && baseFuerte_(c) === baseSlug;
  });

  let libre = slug;
  if (existe) {
    let n = 2;
    while (carpetas.indexOf(slug + '-' + n) !== -1) n++;
    libre = slug + '-' + n;
  }

  return {
    valido: true,
    slug: slug,
    recortado: recortado,
    existe: existe,
    similares: similares,
    siguienteLibre: libre
  };
}

/**
 * Publica el HTML.
 * payload: { slug, html, clickTag, modo: 'crear' | 'reemplazar' }
 */
function publicarBanner(payload) {
  if (!payload || typeof payload.html !== 'string' || !payload.html.trim()) {
    throw new Error('El archivo está vacío o no se pudo leer.');
  }
  if (!/<html|<!doctype/i.test(payload.html)) {
    throw new Error('El archivo no parece un HTML válido.');
  }

  const slug = limpiarNombre_(payload.slug);
  if (!slug) throw new Error('Escribe un nombre válido.');
  if (RESERVADOS.indexOf(slug) !== -1) throw new Error('El nombre «' + slug + '» está reservado.');

  const bytes = Utilities.newBlob(payload.html, 'text/html').getBytes();
  if (bytes.length > MAX_BYTES) {
    throw new Error('El archivo pesa ' + mb_(bytes.length) + ' y el máximo es ' + mb_(MAX_BYTES) + '.');
  }

  let html = payload.html;
  let clickTags = null;
  const nuevaUrl = String(payload.clickTag || '').trim();
  if (nuevaUrl) {
    if (!/^https?:\/\/\S+$/i.test(nuevaUrl) || nuevaUrl.length > 2000) {
      throw new Error('El enlace de destino debe empezar por http:// o https:// y no tener espacios.');
    }
    const r = reemplazarClickTag_(html, nuevaUrl);
    html = r.html;
    clickTags = r.cantidad;
  }

  const contenido = Utilities.base64Encode(Utilities.newBlob(html, 'text/html').getBytes());
  const ruta = 'contents/' + slug + '/index.html';
  const modo = payload.modo === 'reemplazar' ? 'reemplazar' : 'crear';

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let actualizado = false;
  try {
    let publicado = false;
    for (let intento = 0; intento < 2 && !publicado; intento++) {
      const ex = gh_('get', ruta + '?ref=' + BRANCH);
      let sha = null;
      if (ex.code === 200 && ex.json && !Array.isArray(ex.json)) {
        sha = ex.json.sha;
      } else if (ex.code !== 404) {
        errorGh_(ex);
      }
      if (sha && modo !== 'reemplazar') {
        throw new Error('La carpeta «' + slug + '» ya existe. Vuelve a verificar el nombre.');
      }

      const cuerpo = {
        message: (sha ? 'Actualizar ' : 'Publicar ') + slug,
        content: contenido,
        branch: BRANCH
      };
      if (sha) cuerpo.sha = sha;

      const put = gh_('put', ruta, cuerpo);
      if (put.code === 200 || put.code === 201) {
        publicado = true;
        actualizado = Boolean(sha);
      } else if ((put.code === 409 || put.code === 422) && intento === 0) {
        Utilities.sleep(1500); // conflicto: reintenta una vez con el sha actual
      } else {
        errorGh_(put);
      }
    }
  } finally {
    lock.releaseLock();
  }

  return {
    url: 'https://' + REPO_OWNER + '.github.io/' + REPO_NAME + '/' + slug + '/',
    actualizado: actualizado,
    peso: mb_(bytes.length),
    pesado: bytes.length >= WARN_BYTES,
    clickTags: clickTags
  };
}

/* ───────────── Nombres ───────────── */

/** Quita sufijos/prefijos de "copia" que añaden Windows, macOS, Linux, Drive y navegadores. */
function quitarCopia_(nombre) {
  let s = String(nombre || '').replace(/\.html?$/i, '').trim();
  const reglas = [
    /^(copia de|copy of)\s+/i,                                    // Drive
    /\s*\((?:\d+(?:st|nd|rd|th)?\s+|another\s+)?(?:copy|copia)\)\s*$/i, // Linux
    /\s*[-–—]\s*(?:copia|copy)(?:\s*\(\d+\))?\s*$/i,              // Windows: "- copia", "- Copy (2)"
    /\s+(?:copia|copy)(?:\s+\d+)?\s*$/i,                          // macOS: "copy", "copy 2"
    /\s*\(\d+\)\s*$/                                              // Navegadores: "(1)"
  ];
  let previo;
  do {
    previo = s;
    for (let i = 0; i < reglas.length; i++) s = s.replace(reglas[i], '').trim();
  } while (s !== previo && s);
  return s || String(nombre || '');
}

/** Minúsculas, sin acentos, ñ→n, símbolos→"-". */
function limpiarNombre_(nombre) {
  let s = String(nombre || '').replace(/\.html?$/i, '').toLowerCase()
    .replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe')
    .replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ł/g, 'l');
  s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s.substring(0, MAX_SLUG).replace(/-+$/, '');
}

/** Para detectar "parecidos": quita -2, -v2, -final, -nuevo, -copia... del final. */
function baseFuerte_(slug) {
  const b = slug.replace(/(?:-(?:v?\d+|final|nuevo|definitivo|copia|copy))+$/, '');
  return b || slug;
}

/* ───────────── clickTag ───────────── */

/**
 * Reemplaza var/let/const/window.clickTag = "..." tanto en código normal
 * como dentro de textos escapados (\"...\"). La URL se codifica para no romper el HTML.
 */
function reemplazarClickTag_(html, url) {
  const seguro = url
    .replace(/\\/g, '%5C').replace(/"/g, '%22').replace(/'/g, '%27')
    .replace(/</g, '%3C').replace(/>/g, '%3E');
  let cantidad = 0;
  const re = /(\b(?:(?:var|let|const)\s+|window\.)clickTag\s*=\s*)(\\?)(["'])[^"'\\]*\2\3/g;
  const out = html.replace(re, function (m, pre, barra, comilla) {
    cantidad++;
    return pre + barra + comilla + seguro + barra + comilla;
  });
  return { html: out, cantidad: cantidad };
}

/* ───────────── GitHub ───────────── */

function listarCarpetas_() {
  const r = gh_('get', 'contents?ref=' + BRANCH);
  if (r.code === 404) return [];
  if (r.code !== 200 || !Array.isArray(r.json)) errorGh_(r);
  return r.json
    .filter(function (x) { return x.type === 'dir'; })
    .map(function (x) { return String(x.name).toLowerCase(); })
    .filter(function (n) { return RESERVADOS.indexOf(n) === -1; });
}

function gh_(metodo, ruta, cuerpo) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) {
    throw new Error('Falta configurar GITHUB_TOKEN en las propiedades del proyecto. Avisa al administrador.');
  }
  const opciones = {
    method: metodo,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    muteHttpExceptions: true
  };
  if (cuerpo) {
    opciones.contentType = 'application/json';
    opciones.payload = JSON.stringify(cuerpo);
  }
  const resp = UrlFetchApp.fetch(
    'https://api.github.com/repos/' + REPO_OWNER + '/' + REPO_NAME + '/' + ruta, opciones);
  const texto = resp.getContentText();
  let json = null;
  try { json = JSON.parse(texto); } catch (e) { /* respuesta sin JSON */ }
  return { code: resp.getResponseCode(), json: json, texto: texto };
}

/** Guarda el detalle técnico en el registro y lanza un mensaje corto para el usuario. */
function errorGh_(r) {
  console.error('GitHub ' + r.code + ': ' + String(r.texto).substring(0, 800));
  const mensajes = {
    401: 'El token de GitHub venció o no es válido. Avisa al administrador.',
    403: 'GitHub rechazó la operación (permisos del token o límite de uso). Avisa al administrador.',
    404: 'No se encontró el repositorio o la rama, o el token no tiene acceso. Avisa al administrador.',
    409: 'Conflicto al guardar. Intenta de nuevo en unos segundos.',
    422: 'GitHub no pudo procesar el archivo. Intenta de nuevo.'
  };
  throw new Error(mensajes[r.code] || 'No se pudo publicar (error ' + r.code + '). Avisa al administrador.');
}

function mb_(bytes) {
  return (bytes / 1048576).toFixed(bytes >= 1048576 ? 1 : 2) + ' MB';
}
