# Luquing · catálogo y asesor de ropa personal

App de escritorio (Electron + React + SQLite embebido) para clasificar prendas por **lo que son**, organizarlas por **cómo se usan** (estilos y looks) y guardar **conjuntos** que aparecen desde cualquiera de sus prendas.

## Arrancar

```bash
npm install
npm start
```

- `Abrir Luquing.bat` lanza directamente la versión compilada en `dist\win-unpacked\Luquing.exe`.
- `npm run build` genera la interfaz en `dist/`.
- `npm run dist` genera el instalador `dist\Luquing Setup 1.0.0.exe`, con icono y acceso directo en el escritorio.

## Dónde vive la base de datos

```
%APPDATA%\luquing-app\Luquing\luquing.sqlite
%APPDATA%\luquing-app\Luquing\fotos\
```

En este equipo: `C:\Users\vspc\AppData\Roaming\luquing-app\Luquing\`.

No está dentro del proyecto a propósito: la app instalada puede quedar en Archivos de Programa (solo lectura). El botón **Mis datos → Abrir carpeta de datos** muestra la ruta exacta y la abre.

## Estructura en capas

```
Renderer (React)  →  window.api (preload)  →  IPC (main)  →  SQLite (db.cjs)
   src/renderer/       src/main/preload.cjs    src/main/main.cjs   src/main/db.cjs
   vistas, cards,      contextBridge,          ventana, diálogos,   esquema, CRUD,
   formularios,        expone la API IPC       export/import,      seed, persistencia
   store.tsx                                   migración de datos
```

La interfaz nunca ve SQL ni archivos: todo pasa por `window.api`. Cada cambio exporta la base de datos y la escribe con `.tmp` + `rename` para no corromperla.

## Cómo está organizada la idea

- **Categoría** = qué es: `Pantalones largos > Vaqueros`, `Capas > Bomber`, `Calzado > Zapatillas`.
- **Estilo** = dónde la usas: `Casual`, `Formal > Clásico`, `Dominguero > En casa`. Es un árbol y una prenda puede estar en varios.
- **Look** = receta con slots (inferior, superior, capa, calzado, accesorios). Puede existir sin prendas asignadas.
- **Conjunto** = receta materializada con prendas reales y fotos. Se indexa por sus prendas, así que aparece desde cualquiera de ellas.
- **Foto** = archivo en `fotos/`, vinculado a una prenda o conjunto.
- **Uso** = historial para detectar olvidadas y alimentar «Sorpréndeme».

Tablas: `categorias`, `estilos`, `prendas`, `looks`, `conjuntos`, `conjunto_prendas` (N:M con `slot`), `fotos`, `usos`. Los arrays (estilos, temporadas, tags, slots) se guardan como JSON dentro de la fila: añadir etiquetas no requiere migración.

## Añadir cosas sin tocar código

- **Prenda:** botón «Prenda» arriba. Arrastra fotos, elige categoría, marca estilos, temporada, ocasión, formalidad y etiquetas.
- **Estilo:** «Mapa de estilos → Nuevo estilo». *Estilo padre* lo convierte en rama; el color define el acento.
- **Categoría:** «Todas las prendas → Categoría».
- **Look:** botón «Look» arriba y luego «Materializar look».
- **Conjunto:** botón «Conjunto» arriba. Aviso de formalidad distante, nunca bloqueo.

## Funciones

**Sorpréndeme** (prioriza favoritas y poco usadas, guarda el resultado), **Hoy lo usé**, olvidadas (>45 días), looks con huecos, favoritos, filtros, búsqueda global, galería con ← → / Esc, export/import JSON y borrado de ejemplos.

## Mover el proyecto a otra carpeta o disco

El código usa rutas relativas y `__dirname`, así que **copiar o mover la carpeta no rompe el código** si llevas `node_modules` contigo o ejecutas `npm install` en el destino. `Abrir Luquing.bat` usa `%~dp0` (su propia carpeta) y sigue funcionando.

Lo que **no** se mueve es la base de datos: vive en `%APPDATA%`, no en el proyecto. Y un instalador ya ejecutado tiene la ruta de instalación grabada en el registro: si mueves `dist\win-unpacked` a mano, los accesos directos viejos quedarán apuntando al sitio anterior. Lo limpio es mover el proyecto y volver a ejecutar `npm run dist` + instalador en su nueva ubicación.

OpenCode, igual que cualquier terminal, opera sobre el directorio de la sesión: mover archivos no cambia ese directorio. Para trabajar desde la copia nueva hay que abrirla como proyecto (`opencode "D:\...\LUQUING-APP"`) o cambiar el directorio de la sesión.
