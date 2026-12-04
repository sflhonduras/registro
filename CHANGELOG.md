# Historial de versiones — Sistema SFL FIHNEC

v1.10.0 — 3 de diciembre de 2026
Informe anual: ahora cuenta por edición (nivel + fecha del evento) en lugar de por ciclo; los ciclos históricos ya no inflan las cifras de 2026
Informe anual: la tabla muestra la fecha de cada edición, y "Registrados" incluye a quienes ya tienen fecha de graduación
Informe anual: la deserción se calcula por edición (graduados de la edición anterior del nivel previo que no se inscribieron) y el total es ponderado, no un promedio simple
Informe anual: encabezado más claro y formal (fondo blanco, filete turquesa) y una leyenda bajo cada cifra que explica qué significa

v1.9.0 — 3 de diciembre de 2026
Participantes: los filtros de tipo y departamento ahora aparecen solo en la pestaña "Todos los participantes"
Participantes: el botón "Escanear QR" pasó junto a la pestaña "Cumpleañeros" y la casilla "Imprimir etiqueta" a la esquina superior derecha
Participantes: botones Editar y Eliminar con colores más suaves y apilados
Fecha de nacimiento (y demás fechas de día/mes/año): recuadro destacado con campos más claros, igual en todos los formularios (editar participante, agregar menor/extranjero, inscripción pública, servidores)
Formulario público: el botón elegido (Sí/No) se resalta con fondo de color, no solo el borde
Formulario público: el botón "Cancelar inscripción" ahora está dentro del formulario, junto a "Atrás", en todos los pasos (antes era un enlace suelto abajo)
Nueva paleta de colores en todo el sistema: grafito y turquesa (reemplaza café y dorado)
Formulario público: botón Continuar, barra de avance y Sí/No en turquesa; la franja de la bandera conserva sus colores
Texto pequeño en turquesa oscuro (mejor lectura sobre fondo claro)
Excel, PDF y PPTX del sistema (inventario, servidores, transporte, reportes, cumpleañeros, informes) con la paleta nueva
Informe anual: enlace público permanente por año (resumen por nivel, graduados, estado civil, cargo, mapa y departamento, con y sin requisito), descargable en Excel y PPTX; se ve en vivo y se congela solo al terminar el año. Entrada en el Dashboard. Lleva la migración 026

## v1.8.0 — 18 de noviembre de 2026
- Formulario público de inscripción al Nivel I rediseñado como asistente de 6 pasos (identificación,
  datos personales, ubicación, datos FIHNEC, contacto de emergencia y revisión), con barra de progreso,
  selector Hondureño/Extranjero y los mismos campos de siempre
- Participantes: nuevo diseño (pestañas de colores, buscador con botones Buscar/Limpiar, tarjeta del
  evento actual con "N / M registrados", botones Editar y Eliminar)
- Participantes: nueva pestaña "🎂 Cumpleañeros" con quienes cumplen años durante el evento actual,
  agrupados por día, con PDF para descargar o imprimir (opción en MAYÚSCULAS)
- Nueva fecha de nacimiento del participante: se pide en el formulario público del Nivel I y se
  puede editar en el panel (Cumpleañeros solo incluye a quienes la tienen guardada)
- Participantes: filtros por tipo (Nacional, Menor, Extranjero) y por departamento; la columna de
  identificación indica el tipo (DNI, Pasaporte, Código interno); mensaje de confirmación al eliminar
- Dashboard rediseñado y más compacto: franja oscura con Promoción actual, Total graduados, Sin requisitos,
  Informe de cierre y Registro en vivo (al final); cifras de niveles en una sola fila; Menores y Extranjeros
  juntos; graduados por promoción en barras (últimas 10) con selector "Otra promoción" y buscador
- Eventos: el registro se abre y cierra con un interruptor claro ("Registro abierto" / "Registro cerrado")
- Formularios: el orden ahora es Departamento, Municipio y Zona (se habilitan en cadena); botón
  "Cancelar inscripción" en el formulario público
- Corregido: el código interno de menores (MEN-00002) se reconoce en la Autoconsulta y en los
  formularios (se perdía el guion)

## v1.7.0 — 18 de noviembre de 2026
- Participantes: ahora se pueden registrar menores de edad (sin DNI obligatorio; se les asigna un
  código interno MEN-00001, con fecha de nacimiento y responsable) y extranjeros (identificados
  con pasaporte), desde el panel y, en el caso de extranjeros, también desde el formulario público
- Los formularios públicos y el portal de autoconsulta aceptan pasaporte; el Dashboard muestra
  tarjetas de Menores y Extranjeros
- Eventos: nuevo botón "Finalizar evento" (cierra el registro y genera el informe de cierre)
- Zonas por Departamento: al elegir el departamento, la zona y el municipio muestran solo lo que
  le corresponde; nueva columna "Procedencia" (Departamento, Municipio) en Participantes y Diplomas
- Selector de fecha de tres listas (día / mes / año) en Servidores y Portal del Servidor
- Todo botón de guardar o cancelar (panel, portal y formularios públicos) pide confirmación en un
  modal; la graduación ahora se guarda con un botón explícito "Guardar graduación"

## v1.6.0 — 18 de noviembre de 2026
- Corregido: la "Promoción actual" del Dashboard ahora sigue al ciclo en curso (al abrir un nuevo
  ciclo de Nivel IV se actualiza sola) y la tarjeta "Informe de cierre" muestra el informe del
  Nivel IV más reciente; el informe se genera y congela al abrir el nuevo ciclo

## v1.5.0 — 18 de noviembre de 2026
- Página principal: actualizada la imagen del hero

## v1.4.1 — 5 de septiembre de 2026
- Corregido bug real: el Informe de Cierre podía quedar apuntando a datos de prueba
  viejos si nunca se le daba "Nuevo Ciclo" al nivel
- Corregido bug de orden de operaciones en "marcar-actual"
- Restaurado el permiso de Eventos como exclusivo del Súper Administrador
- Agregado "Cache-Control: no-store" en los endpoints de estadísticas y de
  evento-actual-resumen

## v1.4.0 — 4 de septiembre de 2026
- Auditoría del panel: las acciones sobre un participante (marcar Registrado, editar,
  eliminar, etc.) ahora muestran el nombre completo y el DNI de esa persona directo en el
  detalle, en vez de solo su ID — ya no hace falta ir a Neon a traducir el ID a un nombre

## v1.3.1 — 4 de septiembre de 2026
- Corregido bug real: "Exportar lista para llamadas" dejaba descargar el Excel en
  producción aunque nadie estuviera registrado físicamente — el navegador estaba
  reutilizando una respuesta vieja guardada en caché (Status 304) en vez de consultar al
  servidor de nuevo. Se agregó "cache: no-store" en el frontend y el encabezado
  "Cache-Control: no-store" en el backend, para que esta respuesta nunca quede guardada

## v1.3.0 — 3 de septiembre de 2026
- Panel administrativo: nuevo navbar fijo arriba (iniciales, nombre, rol, logo, menú de
  engranaje con Vista horizontal/vertical, Sitio Principal y Olvidar Dispositivos
  Confiables) — y una nueva vista horizontal (menú agrupado por categorías, se despliega al
  pasar el mouse) como alternativa al sidebar clásico, elegible por cada usuario
- 2FA: nuevo sistema de "dispositivo confiable" — ya no pide el código cada vez que entras
  desde el mismo navegador, solo cada 7 días o si es un navegador nuevo; botón para "olvidar"
  todos los dispositivos de golpe
- Nuevo módulo: Registro en Vivo — enlace público (sin login, vence solo a las 72 horas) con
  el conteo de participantes en tiempo real y el mapa de Honduras clicable, con desglose de
  cargos en FIHNEC por departamento; accesible desde una tarjeta nueva en el Dashboard
- Corregido bug real en "Exportar lista para llamadas": exportaba a todos los inscritos en
  vez de solo a los registrados físicamente (misma población que Diplomas)
- La tarjeta "Exportar lista para llamadas" se mudó de Participantes a Reportería
- Participantes: la tabla ahora resalta a los ya registrados, los ordena al final de la
  lista automáticamente, y muestra un mensaje de confirmación breve al marcar/desmarcar a
  alguien
- Diplomas, Participantes Sin Requisitos y las tarjetas de Estadísticas generales: color
  consistente en botones, tablas y tarjetas en toda la paleta de marca
- Eventos ahora es exclusivo del Súper Administrador (antes cualquier admin con el permiso
  concedido podía entrar)
- Corregido bug real de datos viejos: los números del panel (Inscritos/Registrados/Sin
  Requisitos/TP) ahora se refrescan solos al navegar o al marcar/desmarcar a alguien, en vez
  de quedarse con el dato de cuando entraste al panel

## v1.2.0 — 19 de agosto de 2026
- Módulo de cumpleaños en el Portal del Servidor: pantalla de celebración de pantalla
  completa el día exacto, más 4 efectos ambientales sutiles durante todo el mes
  (confeti, cajas de regalo, destellos, globos) y badge en la credencial
- Versículos bíblicos rotativos: banco general (todos, cada día) y banco especial de
  cumpleaños, con rotación automática por fecha — sin tarea programada
- Diplomas: el conteo ahora suma Participantes Sin Requisitos del mismo nivel/ciclo al
  total, sin afectar las exportaciones (Excel/PDF/Imprimir)
- Panel lateral: desglose "Inscritos | Registrados" (con el detalle de cuántos son
  Con y Sin Requisitos), reemplaza el contador único anterior
- Reportería: nueva opción para incluir Participantes Sin Requisitos del nivel/ciclo
  actual en cualquier reporte, con secciones separadas y total general
- Nuevo módulo: Informes de Cierre de Nivel — se genera automáticamente al cambiar
  cuál nivel es el actual; página pública (enlace permanente, sin login) con KPIs,
  perfil demográfico, mapa de Honduras, y descarga como PPTX con diseño de marca,
  pensado para compartir con la Junta Directiva de FIHNEC
- Deserción: nuevo criterio basado en fecha de graduación individual (antes esperaba
  el cierre de todo el ciclo) — aplicado en Estadísticas generales, Reportería y el
  Informe de Cierre, para que las 3 pantallas siempre coincidan
- Nueva dependencia de backend: pptxgenjs (generación de PowerPoint)

## v1.1.0 — 13 de agosto de 2026
- Módulo "Participantes Sin Requisitos": registro manual de asistentes sin cumplir el
  requisito previo (extranjeros o casos atípicos incluidos), verificación de identidad
  existente, seguimiento de niveles con evidencia real, traslado autorizado a Participantes
- Días de asistencia por servidor (Viernes/Sábado/Domingo), con interruptor maestro
  "Participará en el evento" y reinicio masivo por ciclo
- Departamento y Municipio agregados a Servidores SFL (formulario, reportes y ficha)
- Portal del Servidor — nuevo portal público (DNI + PIN): panel de estadísticas
  personales, gestión de días de asistencia y datos de contacto, transporte (unirse/salir
  de un vehículo), inventario (solo para categorías asignadas como responsable), con
  diseño de marca propio
- Historial de participación de servidores por ciclo (arranca a partir de esta versión)
- Refuerzo de seguridad del PIN: bloqueo tras 3 intentos fallidos (30 min), cambio de PIN
  obligatorio en el primer ingreso — aplica tanto a Participantes como a Servidores
- PIN oculto en el panel — solo Administrador y Super Administrador pueden verlo o
  regenerarlo
- Recordatorio de cambio de contraseña cada 90 días para usuarios del panel (excepto
  Super Administrador)
- Reporte PDF de Servidores rediseñado (mismo estilo de marca que la Ficha individual)
- Autocompletado del navegador deshabilitado en todos los formularios de acceso

## v1.0.0 — 9 de agosto de 2026
- Sistema de 2FA (doble autenticación) configurable por usuario, obligatorio para Super Administrador
- Portal de autoconsulta público (DNI + PIN): estatus, código QR, medallas
- Escaneo de QR desde el panel para marcar asistencia
- Mejoras al mapa de Estadísticas: clic para filtrar, exportar como imagen, 4 vistas (histórico, ciclo actual, por nivel, deserción)
- Papelera: cualquier eliminación se puede restaurar
- Restaurar desde respaldo (modo aditivo y modo reemplazo completo, con PIN de seguridad)
- Sistema de permisos dinámico por módulo, para todos los roles
- Ajustes en Servidores: foto, fechas, checkboxes de testimonio, edad en cumpleaños
