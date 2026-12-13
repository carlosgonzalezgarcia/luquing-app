# Luquing · catálogo y asesor de ropa personal

App de escritorio (Electron + React + SQLite embebido) para clasificar prendas por **lo que son**, organizarlas por **cómo se usan** (estilos y looks) y guardar **conjuntos** que aparecen desde cualquiera de sus prendas.

![Vista principal de Luquing](docs/luquing-home.png)

![Pantone vertical y matrices de capas](docs/luquing-pantone.png)

## Descargar

La versión para Windows está en [Releases](https://github.com/carlosgonzalezgarcia/luquing-app/releases): descarga `Luquing Setup 1.1.0.exe` y ejecútalo. No necesita cuenta ni conexión; los datos se quedan en tu equipo.

## Requisitos para desarrollo

- Node.js 20 o superior
- Windows 10/11 (la app está empaquetada para Windows)

## Arrancar

```bash
npm install
npm start
```

- `Abrir Luquing.bat` lanza directamente la versión compilada en `dist\win-unpacked\Luquing.exe`.
- `npm run build` genera la interfaz en `dist/`.
- `npm run dist` genera el instalador `dist\Luquing Setup 1.1.0.exe`, con icono y acceso directo en el escritorio.

## Dónde vive la base de datos

```
%APPDATA%\luquing-app\Luquing\luquing.sqlite
%APPDATA%\luquing-app\Luquing\fotos\
```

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
- **Matriz** = receta de capas reutilizable (`suéter` debajo de `sobre camisa`, chaqueta o abrigo encima). Se usa como menú visual y puede asociarse a cualquier conjunto.
- **Conjunto** = receta materializada con prendas reales, una matriz opcional y fotos. Se indexa por sus prendas, así que aparece desde cualquiera de ellas.
- **Foto** = archivo en `fotos/`, vinculado a una prenda, conjunto o matriz.
- **Uso** = historial para detectar olvidadas y alimentar «Sorpréndeme».

Tablas: `categorias`, `estilos`, `prendas`, `looks`, `conjuntos`, `matrices`, `conjunto_prendas` (N:M con `slot`), `fotos`, `usos`. Los arrays (estilos, temporadas, tags, capas) se guardan como JSON dentro de la fila: añadir etiquetas no requiere migración.

## Pantone, matrices y estrellas

![Menú de matrices en formato galería](docs/luquing-matrices.png)

- **Pantone vertical**: columna de colores con blancos, negros, grises y neutros mezclados con tonos chillones. Al elegir un color se ven sus prendas y los conjuntos que lo combinan.
- **Matrices**: 18 recetas de ejemplo, en formato de galería vertical. Incluyen `suéter + sobre camisa + pantalón`, la misma con chaqueta o abrigo, variantes sin sobre camisa, con camiseta, camiseta larga y versiones Formal/Kid con **chaqueta con gorro** y **sin gorro**.
- **Capas**: el suéter va debajo de la sobre camisa; la chaqueta o el abrigo van por fuera. La matriz se puede guardar sin completar todas las prendas.
- **Estrellas**: cada prenda, conjunto y matriz tiene valoraciones de **frío**, **calor** y **estética**. Se muestran **abajo** en la tarjeta y se editan con un clic, en los formularios o en la ficha. No clasifican ni ordenan nada: solo describen.
- En invierno se priorizan las estrellas de frío; en verano, las de calor y estética. El botón «Calcular según capas» sugiere `5★` para suéter + sobre camisa + chaqueta y baja a `4★` o `3★` al quitar capas.
- **Usar una matriz** abre un conjunto precargado con esa receta para elegir las prendas reales.

## Añadir cosas sin tocar código

- **Prenda:** botón «Prenda» arriba. Arrastra fotos, elige categoría, marca estilos, temporada, ocasión, formalidad y etiquetas.
- **Estilo:** «Mapa de estilos → Nuevo estilo». *Estilo padre* lo convierte en rama; el color define el acento.
- **Categoría:** «Todas las prendas → Categoría».
- **Look:** botón «Look» arriba y luego «Materializar look».
- **Conjunto:** botón «Conjunto» arriba. Aviso de formalidad distante, nunca bloqueo.

## Funciones

**Sorpréndeme** (prioriza favoritas y poco usadas, guarda el resultado), **Hoy lo usé**, olvidadas (>45 días), looks con huecos, favoritos, filtros, búsqueda global, galería con ← → / Esc, export/import JSON y borrado de ejemplos. La sección **Pantone y matrices** añade el menú de colores y capas, y las **estrellas editables** de frío, calor y estética.

## Mover el proyecto a otra carpeta o disco

El código usa rutas relativas y `__dirname`, así que **copiar o mover la carpeta no rompe el código** si llevas `node_modules` contigo o ejecutas `npm install` en el destino. `Abrir Luquing.bat` usa `%~dp0` (su propia carpeta) y sigue funcionando.

Lo que **no** se mueve es la base de datos: vive en `%APPDATA%`, no en el proyecto. Y un instalador ya ejecutado tiene la ruta de instalación grabada en el registro: si mueves `dist\win-unpacked` a mano, los accesos directos viejos quedarán apuntando al sitio anterior. Lo limpio es mover el proyecto y volver a ejecutar `npm run dist` + instalador en su nueva ubicación.

## Detalles técnicos

- Electron 45 + React 19 + TypeScript, interfaz construida con Vite 8.
- SQLite embebido con `sql.js` (WASM): ni servidor ni instalación de base de datos.
- `contextIsolation: true` y `nodeIntegration: false`; el renderer solo ve la API mínima expuesta por `preload.cjs`.
- Persistencia atómica (`.tmp` + `rename`); la base existente se carga al arrancar y las columnas nuevas se añaden con migración automática.
- Export/import completo en JSON (incluye matrices y valoraciones).
- Sin cuentas, sin telemetría y sin llamadas de red: todo funciona en local.
- Datos de demostración sembrados en el primer arranque para poder probarla sin crear nada.

## Licencia

Este proyecto es **código propietario**. Puedes verlo para evaluar mi trabajo, pero no puedes copiarlo, modificarlo, distribuirlo ni usarlo sin permiso escrito. Consulta [LICENSE](LICENSE).
