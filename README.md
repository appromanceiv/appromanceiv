# Dashboard Agenda

Dashboard responsive (celular, tablet y escritorio) conectado a Google Sheets mediante una API de Google Apps Script.

## Seguridad y privacidad

- GitHub Pages es un sitio público: cualquier persona con la URL puede abrirlo.
- El frontend no recibe nombres, CPF, teléfonos ni observaciones.
- Apps Script lee la planilla como propietario y devuelve solamente totales agregados.
- No publiques la hoja original con acceso general si contiene datos personales. Mantén la hoja restringida.
- La URL del endpoint será visible en el código del navegador; no la uses para enviar datos sensibles ni acciones de escritura.

## 1. Crear la API de Google Apps Script

1. Abre https://script.google.com/ con la cuenta que tiene acceso a la planilla.
2. Crea un proyecto nuevo.
3. Abre `apps-script.gs` de este paquete, copia todo su contenido y pégalo en `Código.gs`.
4. Guarda el proyecto.
5. Selecciona **Implementar > Nueva implementación**.
6. Tipo: **Aplicación web**.
7. Ejecutar como: **Yo**.
8. Quién tiene acceso: **Cualquier persona**.
9. Implementa y autoriza los permisos solicitados.
10. Copia la URL que termina en `/exec`.

La aplicación devuelve estadísticas agregadas, no filas personales.

## 2. Conectar el dashboard

1. Abre `js/config.js`.
2. Reemplaza `PEGAR_AQUI_URL_WEB_APP` por la URL `/exec`.
3. Guarda el archivo.

## 3. Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub, por ejemplo `agenda-dashboard`.
2. Sube todos los archivos y carpetas de este proyecto, conservando su estructura.
3. En el repositorio entra en **Settings > Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)`.
6. Guarda. GitHub mostrará la URL pública del sitio.

## 4. Actualización automática

El dashboard consulta la API al abrirse y luego cada 5 minutos. También tiene un botón de actualización manual.

## Alcance y notas de los datos

- Las pestañas semanales no tienen exactamente la misma estructura. El script busca encabezados conocidos y combina los campos disponibles.
- El total de consultoras representa registros con nombre en las seis pestañas; no deduplica nombres repetidos entre semanas.
- La comisión se lee del valor contiguo a la etiqueta `Comisão` en cada pestaña semanal. El lucro previsto se lee de la columna `Lucro Previsto` de la pestaña `DASHBOARD`. No se recalculan ni se sustituyen esos valores; no equivalen necesariamente al lucro neto después de gastos.
- Las deudas se suman únicamente en columnas tituladas `Debe`; los estados de pago se cuentan aparte.
- La evolución mensual usa `Data Acerto`. Fechas sin año reciben el año actual.
- Revisa los datos de la API después de la primera implementación para validar si los nombres de ciudades y estados están escritos de forma uniforme.

## Archivos

- `index.html`: estructura de la aplicación.
- `css/style.css`: diseño oscuro responsive.
- `js/config.js`: URL del endpoint.
- `js/app.js`: carga de datos y gráficos.
- `apps-script.gs`: API agregada y segura para la planilla.
