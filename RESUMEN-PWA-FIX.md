# 🔧 Resumen: Por qué no aparecía "Añadir a pantalla de inicio"

---

## Errores encontrados (3)

---

### Error 1 — El Service Worker fallaba silenciosamente al instalar

**Dónde:** `service-worker.js`

**Qué pasaba:**
El SW intentaba cachear 6 archivos al instalarse. Si cualquiera de ellos no existía en Netlify (como `icon-192.png` o `icon-512.png`, que se añadieron recientemente), la instalación del SW fallaba completamente.

Además, en el `index.html`, los errores del SW estaban silenciados:
```js
// ❌ Antes — errores invisibles
navigator.serviceWorker.register('./service-worker.js').catch(()=>{})
```

Chrome no muestra la opción de instalar si el Service Worker no está activo. Al fallar en silencio, Chrome simplemente no ofrecía la instalación sin dar ninguna pista.

**Solución aplicada — dos cambios:**

1. `index.html` — errores visibles en consola del navegador:
```js
// ✅ Ahora — errores visibles en DevTools
navigator.serviceWorker.register('./service-worker.js').catch(e=>console.warn('SW:',e))
```

2. `service-worker.js` — separar archivos obligatorios de opcionales:
```js
// ✅ Ahora — dos listas separadas
const MUST_CACHE = ['./','./index.html','./manifest.webmanifest'];  // nunca fallan
const TRY_CACHE  = ['./icon-trophy.svg','./icon-192.png','./icon-512.png']; // si faltan, se salta

self.addEventListener('install', e=>{
  e.waitUntil(
    caches.open(CACHE).then(async c=>{
      await c.addAll(MUST_CACHE);           // esto SÍ debe funcionar
      for(const url of TRY_CACHE){
        try{ await c.add(url); }
        catch(err){ console.warn('Cache skip:', url); } // si falta, continúa
      }
    })
  );
  self.skipWaiting();
});
```

---

### Error 2 — `apple-touch-icon` apuntaba a un SVG

**Dónde:** `index.html`, línea del `<head>`

**Qué pasaba:**
```html
<!-- ❌ Antes — iOS Safari no acepta SVG como icono de pantalla de inicio -->
<link rel="apple-touch-icon" href="./icon-trophy.svg" />
```

iOS Safari requiere obligatoriamente un PNG para el icono que aparece al hacer "Añadir a pantalla de inicio". Con un SVG simplemente ignora el icono y usa una captura de pantalla de la web.

**Solución aplicada:**
El icono PNG de 192×192 se embebe directamente como base64 en el HTML, eliminando la dependencia de un archivo externo:
```html
<!-- ✅ Ahora — PNG embebido, no depende de ningún archivo externo -->
<link rel="apple-touch-icon" href="data:image/png;base64,iVBORw0KGgo..." />
```

---

### Error 3 — Archivos PNG no subidos a Netlify

**Qué pasaba:**
Los archivos `icon-192.png` y `icon-512.png` se generaron en una sesión reciente pero probablemente no se incluyeron en el último despliegue a Netlify. El manifest los referenciaba pero no existían en el servidor, lo que causaba el fallo del Error 1.

**Solución aplicada:**
Se incluyen ahora como archivos descargables independientes en el paquete de despliegue.

---

## Archivos que componen la carpeta final

Sube estos **6 archivos** a Netlify. Todos son necesarios:

| Archivo | Cambios en esta versión |
|---|---|
| `index.html` | SW error visible · apple-touch-icon PNG embebido |
| `service-worker.js` | MUST_CACHE / TRY_CACHE · nunca falla si falta un icono |
| `manifest.webmanifest` | Sin cambios · iconos 192 y 512 referenciados |
| `icon-192.png` | Nuevo · obligatorio para manifest |
| `icon-512.png` | Nuevo · obligatorio para manifest |
| `icon-trophy.svg` | Sin cambios · icono vectorial de respaldo |

```
porra-mundial-2026/
├── index.html           ← actualizado
├── service-worker.js    ← actualizado
├── manifest.webmanifest
├── icon-192.png         ← nuevo, incluir
├── icon-512.png         ← nuevo, incluir
└── icon-trophy.svg
```

---

## Cómo verificar que funciona tras subir

1. Abre la URL en Chrome Android
2. Espera que la página cargue completamente
3. Pulsa el menú `⋮` → debe aparecer **"Instalar aplicación"**
4. Si no aparece en la primera visita, cierra y vuelve a abrir — Chrome a veces espera una segunda visita

> **Nota sobre Netlify:** Los archivos estáticos (drag & drop sin build process) **no consumen build minutes**. Solo se cuenta el ancho de banda (100 GB/mes gratis), que con una app de 90 KB equivale a más de un millón de visitas mensuales.
