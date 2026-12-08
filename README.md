# Agenda v1.1.0

## GitHub (privado)
1. Abra el repositorio privado agenda-dashboard. En Settings > Pages, desactive Pages si estaba habilitado.
2. Cree una carpeta v1.1.0 en el repositorio y suba los seis archivos de este ZIP (sin el Excel). Puede usar Add file > Upload files dentro de esa carpeta. Confirme el commit. Conserve la version anterior como respaldo.
3. GitHub no hospeda la interfaz de esta version; no hay sincronizacion automatica con Apps Script.

## Google Apps Script
1. Abra el proyecto existente desde Google Sheets > Extensiones > Apps Script. Guarde una copia del Codigo.gs anterior.
2. Sustituya todo el contenido de Codigo.gs por el archivo Codigo.gs del ZIP. Cambie PEGAR_ID_DE_LA_PLANILLA por el ID de su Google Sheets (entre /d/ y /edit en la URL).
3. Sustituya el contenido completo de cada archivo HTML existente: Index, Styles, Scripts y Components por su correspondiente archivo del ZIP. No duplique los archivos ni cambie sus nombres.
4. Guarde. En Implementar > Administrar implementaciones, seleccione la implementacion existente, pulse editar y elija Nueva version. Ejecutar como Yo; acceso Solo yo. Nunca seleccione Cualquier persona. Implemente y autorice si se solicita.
5. Abra la URL /exec con la cuenta propietaria. Compruebe los indicadores, filtros y alertas. Si falla, revise Ejecuciones en Apps Script. Puede volver a la version anterior desde Administrar implementaciones.

## Comportamiento
- Actualizacion al abrir, manual y cada cinco minutos. No escribe en la planilla.
- Identificacion por nombre normalizado y CPF unico asociado en CONTATO. Homonimos o variantes de nombre pueden requerir revision manual. No se envia CPF ni telefono al navegador.
- Duplicados: primera fila segun orden de semanas, una persona; si ventas, pagos o deuda difieren, esos importes se excluyen. Si los estados difieren, la categoria es En revision. Las alertas indican filas y semanas. Comision y lucro previsto conservan valores de la planilla, no se ajustan por duplicados.
- Acertado se unifica con Acertados; estados desconocidos se conservan. Sin estado: Sem Status. Joaçaba usa Status.
- Chart.js se carga de CDN y requiere Internet. No se usa almacenamiento local para los datos.
- Pruebas: sintaxis JavaScript y agregacion con copia Excel; no se ha ejecutado en la cuenta Google ni comprobado visualmente en dispositivos. Las fechas reales de Apps Script pueden diferir de las fechas serializadas de la prueba.
