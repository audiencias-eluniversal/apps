# subir_html

Aplicación web de Apps Script para publicar HTML de artefactos de Claude (visores de banners)
en https://audiencias-eluniversal.github.io/banners/ sin entrar a GitHub.

Cada archivo se publica en su propia carpeta: `banners/<nombre>/index.html`
→ `https://audiencias-eluniversal.github.io/banners/<nombre>/`

## Archivos
- `Code.gs`: servidor (normalización de nombres, detección de duplicados/copias, API de GitHub, reemplazo de clickTag).
- `Index.html`: formulario.
- `appsscript.json`: despliegue como web app, ejecutada con la cuenta de quien despliega, acceso "Cualquier persona".

## Configurar el token (una sola vez)
1. En GitHub crea un **fine-grained personal access token**:
   - Resource owner: `audiencias-eluniversal`
   - Repository access: solo `banners`
   - Permisos: **Contents → Read and write** (nada más)
   - Con fecha de vencimiento (anótala para renovarlo).
2. En el editor de Apps Script: **Configuración del proyecto → Propiedades de la secuencia de comandos → Añadir**:
   - Propiedad: `GITHUB_TOKEN`
   - Valor: el token
3. Nunca pongas el token en el código ni en este repositorio.

## Desplegar
Implementar → Nueva implementación → Tipo: Aplicación web →
Ejecutar como: **Yo** · Quién tiene acceso: **Cualquier persona**.
Autoriza los permisos la primera vez. Si cambias el código, crea una **nueva versión** de la implementación.

## Reglas
- Nombre: minúsculas, sin acentos, `ñ→n`, espacios y símbolos → `-`. Es editable antes de subir.
- Se reconocen nombres de copia de Windows, macOS, Linux, Drive y navegadores (`(1)`, `- copia`, `copy 2`, `Copia de ...`).
- Si la carpeta existe o hay una parecida, se pide decidir: reemplazar, crear otra o cancelar.
- Nombres reservados: `index`, `assets`, `404`, `cname`, `pruebas`, `readme`, `github`.
- Peso: aviso desde 5 MB, bloqueo desde 20 MB.
- clickTag (opcional): reemplaza `var/let/const/window.clickTag = "..."` (también dentro de textos escapados) por la URL indicada (solo http/https).
- Pages tarda 1–2 minutos en reflejar los cambios.
