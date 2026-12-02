# Oficina de agentes de IA

Oficina convierte un único encargo o una rutina programada en una entrega revisable. Desde el móvil o el escritorio, el operador puede ver cómo se mueve el trabajo entre puestos, revisar lo que deja cada agente, editar la entrega y comprobar qué llegó a sus Mensajes guardados de Telegram o a un canal autorizado. PostgreSQL en Supabase guarda los estados y el historial de todo el recorrido.

Este plan describe el producto y la arquitectura objetivo. Las próximas tareas y el estado de los entornos están en [ToDo.md](ToDo.md). La [arquitectura actual](docs/ARQUITECTURA.md) describe la implementación y dónde está el código.

## Qué muestra la referencia

| Vídeo | Comportamiento observado |
| --- | --- |
| 00:00–00:29 | Oficina isométrica en escritorio con puestos, departamentos, estados, selector de fecha y actividad reciente. Se distinguen áreas de datos, apuestas, programación, redes, dinero, soporte y dirección, además de una sala de reuniones. |
| 00:30–00:43 | Panel móvil con indicadores y fichas de agentes. La del analista muestra entregas, encargos, registro e instrucciones. La narración confirma que se puede hablar con cada agente para pedirle trabajo. |
| 00:44–01:50 | Canales de Telegram con borradores y programación editorial. El operador aporta una base, ejemplos, comentarios y horarios. Los agentes preparan textos, imágenes y tablas, y el operador revisa y puede completar los enlaces. |
| 01:51–02:57 | Análisis de fútbol y NBA con estadísticas, argumentos y propuestas editoriales para canales distintos. Se mencionan FootyStats y Flashscore como referencias. La narración describe incorporar correcciones y ejemplos con el uso. |

El vídeo permite reconstruir la experiencia y los flujos. El esquema, los proveedores de IA, la implementación de los envíos y el tipo de app móvil son decisiones de este plan. Los textos visibles en Telegram y las instrucciones de los agentes de la grabación son ejemplos del producto. Oficina tendrá su propio diseño, su propia marca y sus propias plantillas.

### De la referencia al código

| Momento del vídeo | Implementación en Oficina |
| --- | --- |
| 00:00–00:29 · Plano y estados | El plano muestra los tres puestos, sus estados y la actividad de la fecha elegida. Los encargos programados aparecen junto a los manuales y usan la misma cadena de agentes. |
| 00:30–00:43 · Panel móvil y ficha | El panel abre el puesto y su ficha de entregas, encargos, registro e instrucciones. En las entregas se puede abrir la aportación recibida y la producida por el agente. El chat por agente queda para un paso posterior. |
| 00:44–01:50 · Rutina, borradores y programación | La primera rutina diaria ya crea el borrador para revisión. El siguiente tramo es que el agente Revisor lo apruebe o lo devuelva a Redacción y el Publicador entregue la versión aprobada en Mensajes guardados. La publicación a un canal tiene su propio destino y aprobación. |
| 01:51–02:57 · Análisis y variantes | Probar con datos ficticios. El primer piloto editorial incorpora una fuente autorizada, texto y una tarjeta de plantilla. |

El primer recorrido automatizado se prueba localmente con una hora próxima. La [guía para personas](docs/GUIA-PERSONAS.md#probar-una-rutina) indica cómo reproducirlo.

La charla de Impulso IA sirve como referencia complementaria para la visibilidad del trabajo de los agentes, la agenda y el historial de tareas. [Diseña tu oficina de IA](https://www.youtube.com/watch?v=pT3JDL7fQlI&t=41)

## Alcance y entregas

| Entrega | Qué permite hacer |
| --- | --- |
| MVP interno | Entrar por invitación, consultar el mapa y las fichas y crear un encargo manual o de rutina. Seguir la cadena Analista, Editor y Revisor con datos ficticios y aprobar una versión en Oficina. |
| Piloto editorial | Pedir encuentros de fútbol en un encargo manual o programado. Resolverlos con la fuente autorizada y generar texto y una tarjeta cuando proceda. El agente Revisor valida el contenido y el Publicador entrega la versión aprobada en Mensajes guardados. Ver el historial y el coste por paso. |
| Oficina completa | Coordinar los puestos, sus mensajes y reuniones. Añadir inspiración de fuentes permitidas, informes de ventas y enlaces de Kunfupay, publicación a canales autorizados, alertas, formatos de entrega y un mapa que refleje movimientos e intercambios reales. |

La propuesta móvil es una **web instalable como PWA** que comparte sesiones, componentes y API con escritorio. El primer chat funciona por texto. Si se requiere voz, se añade dictado con revisión y luego se valora la conversación de audio en directo. La sala de reuniones agrupa el resumen de cada reunión y los encargos que salen de ella.

## Agentes de la oficina ampliada

| Agente | Qué recibe y qué entrega |
| --- | --- |
| Coordinador de Oficina | Recibe el prompt o la rutina y crea el encargo con deporte, fecha, formato y ámbito. Reparte pasos, reúne los resultados y convoca reuniones para revisar estado, bloqueos y próximos responsables. |
| Buscador de encuentros | Consulta una fuente autorizada por competición y ventana. Entrega encuentros con identificador, equipos, competición, hora, zona, estado y evidencia. |
| Inspiración | Revisa periódicamente nuevas referencias permitidas y propone un breve de temas, formatos y enfoques para Redacción y Diseño. |
| Ayudante de Inspiración | Recibe referencias permitidas, elimina duplicados y las clasifica con origen y permiso de uso. Pasa un lote depurado a Inspiración. |
| Redacción | Recibe encuentros verificados, guía de voz, ideas y productos aprobados cuando correspondan. Entrega el texto del canal con referencias y una llamada a la acción si se pidió. |
| Diseño | Interviene si la publicación lleva imagen. Recibe los hechos y las especificaciones del canal y entrega una tarjeta de plantilla o una pieza creativa con sus archivos y referencias. |
| Revisor | Contrasta datos, vigencia, texto, imagen y enlaces. Registra el resultado por comprobación, aprueba la versión para Guardados o se la devuelve al puesto que debe corregirla. Redacción y Revisión se asignan a agentes distintos. |
| Publicador | Recibe la versión aprobada por el Revisor y la entrega en Mensajes guardados cuando el encargo autoriza ese destino. Para publicar en un canal usa la autorización de ese canal. Registra identificadores y avances para el operador. |
| Supervisor de errores | Vigila bloqueos, cola, presupuesto, fuentes y despachos. Notifica con enlace al encargo y conserva la causa, la acción disponible y el resultado del reintento o conciliación. |
| Enlaces Kunfupay | Recibe identificador de un producto autorizado y el contexto de la entrega. Emite el enlace con la integración de Kunfupay, registra el resultado y reutiliza la misma operación al reintentar. |
| Analista de ventas | Calcula qué productos venden más a partir de ventas agregadas. Entrega periodo, moneda, unidades e importe neto, y sugiere productos o enfoques similares al coordinador. |

En `dev` existen **Analista, Editor y Revisor**. La tabla describe los puestos previstos. Buscador asume la obtención de evidencia deportiva y Redacción amplía el rol de Editor.

### Fuentes y acceso

- **Informe actual.** El ejemplo local de jornada usa el encargo y las plantillas del simulador. Se encadenan objetivo, análisis, propuesta de borrador y puntos pendientes de verificación.
- **Encuentros reales.** La revisión del código de Metrika confirma que tiene una capa interna de consulta de encuentros que incluye identificador, competición, equipos, inicio, estado y resultado cuando está disponible. Queda acordar con su responsable una interfaz de solo lectura para Oficina y el uso autorizado por su proveedor de datos. Validar ligas, cobertura, zona horaria, vigencia y límites con una muestra. Para ensayar el flujo se usa un conjunto ficticio con los mismos campos.
- **Inspiración.** Las referencias iniciales proceden de briefs propios, ejemplos que el operador produce para Oficina y fuentes externas licenciadas para ese tratamiento. Telegram restringe la recopilación y el uso de sus datos para IA. Un canal visible o accesible por API no acredita ese permiso. Cualquier excepción requiere comprobar las condiciones aplicables y el consentimiento exigido en el contexto concreto antes de activar la revisión. [Condiciones de licencia de contenidos de Telegram](https://telegram.org/tos/content-licensing)
- **Kunfupay.** El conector disponible permite consultar productos y crear un enlace de pago por identificador con una clave de idempotencia. Crear el enlace prepara la URL y el comprador realiza el pago al usarla. Para el análisis de ventas queda confirmar una consulta agregada de solo lectura o una exportación autorizada que permita agrupar por producto y moneda, con periodos y reembolsos definidos. La aprobación controla qué producto y enlace entran en la entrega.

### Encargos, traspasos y reuniones

Un prompt manual o programado inicia la misma versión del flujo en el worker. Por ejemplo, «Prepara los partidos de Primera División de mañana en hora de Madrid, con texto y tarjeta para el canal, y déjame el borrador en Guardados». La rutina guarda plantilla, zona, competición y destino. La fecha se resuelve respecto a su ocurrencia. El coordinador pide una aclaración si la liga, la fecha o el destino quedan ambiguos.

```mermaid
flowchart LR
    P["Prompt manual o rutina"] --> C["Coordinador"]
    C --> B["Buscador"]
    B --> E["Evidencia de encuentros"]
    E --> R["Redacción"]
    E --> D["Diseño"]
    I["Inspiración y ayudante"] -.-> R
    I -.-> D
    K["Ventas y enlaces Kunfupay"] -.-> R
    R --> V["Revisor"]
    D --> V
    V -->|Aprueba| G["Publicador · Mensajes guardados"]
    V -->|Pide cambios| R
```

El worker ejecuta cada paso al quedar listas sus dependencias. Registra encargo, paso emisor y receptor, referencia y versión de la entrega, evidencias, estado y hora. Redacción y Diseño pueden trabajar en paralelo con la misma evidencia. El revisor reúne sus salidas y dirige una devolución al puesto correspondiente. Los pasos se pueden reanudar a partir de resultados persistidos. Los datos externos se tratan como entradas del encargo y pasan por validación antes de cualquier envío.

El mapa y la bandeja leen estos eventos. Una asignación muestra actividad en el puesto, un traspaso anima el movimiento o intercambio entre puestos y un clic abre la aportación exacta. Cada agente puede dejar al operador un mensaje con referencia al encargo. El coordinador usa el estado y los bloqueos del worker para crear un resumen de reunión periódico o ante una incidencia. Guarda asistentes, acuerdos, responsables y acciones vinculadas.

### Entrega en Telegram

**Mensajes guardados es el destino privado solicitado.** Cuando el agente Revisor aprueba la versión y el encargo autoriza Guardados, el Publicador deja allí el texto revisado, la imagen si existe y una referencia a la revisión y a sus fuentes. La bandeja de Oficina conserva notas, traspasos y alertas. La vía elegida para el piloto es la API de Telegram sobre MTProto, con una sesión de usuario autorizada y el destino propio `inputPeerSelf`. Probar con una cuenta de prueba y mantener la sesión como secreto revocable del worker. El procedimiento del equipo en Telegram Web sirve de referencia para validar la entrega. [Mensajes guardados](https://core.telegram.org/api/saved-messages) · [Autorización de usuario](https://core.telegram.org/api/auth)

**Publicar en un canal** lleva una aprobación distinta que fija la versión, el canal y el momento. Para ese destino se puede usar un bot con permiso de publicar. Un chat privado con el bot también es una opción de pruebas si el operador la elige. Registrar el identificador de cada mensaje enviado. Cuando se corta la conexión y el resultado es incierto, conciliar la entrega antes de volver a enviar. [Telegram Bot API](https://core.telegram.org/bots/api)

**Programar por adelantado.** Telegram envía a la hora indicada lo que ya ha confirmado en su cola de mensajes programados. Si Oficina solo guarda el horario en su base de datos, el worker debe estar disponible a esa hora para despachar. Generar o corregir contenido con el Mac apagado requiere que el worker y sus dependencias, incluida la base de datos, sigan accesibles en remoto. Para un canal que publica cada 20–30 minutos, separar la preparación por lotes de las horas de envío. [Mensajes programados en Telegram](https://core.telegram.org/api/scheduled-messages)

### Primer envío de prueba

Reutilizar Analista, Editor y Revisor para producir en localhost un borrador de fútbol ficticio con el simulador. El Revisor aprueba la versión redactada por el Editor o la devuelve con el motivo. El Publicador procesa la versión aprobada automáticamente para un encargo con destino autorizado y el worker conserva quién aprobó, la versión, el destino, el estado y el identificador de Telegram tras la confirmación.

Probar primero con un envío simulado. Una devolución vuelve al Editor y la nueva versión vuelve al Revisor antes de poder enviarse. Después validar la entrega de texto a Guardados con una cuenta de prueba autorizada. El resultado esperado es un único mensaje con la versión que aprobó el Revisor y un registro visible en Oficina. Ensayar una aprobación repetida y la pérdida de confirmación. Tras ese recorrido se incorporan la rutina y los adjuntos. La selección de modelos se retoma con los criterios del [estudio de IA](docs/ESTUDIO-IA.md).

## Arquitectura

```mermaid
flowchart LR
    U["Operador en escritorio o móvil"] --> W["Next.js · UI y API"]
    W --> A["Supabase Auth"]
    W --> P["Supabase Postgres · datos, estados y auditoría"]
    W --> S["Supabase Storage · archivos privados"]
    P --> Q["Supabase Queues · trabajos pendientes"]
    C["Supabase Cron · rutinas y despachos vencidos"] --> P
    Q --> B["Worker Node.js · IA, medios y envíos"]
    B --> P
    B --> S
    B --> I["Proveedor de IA y fuentes autorizadas"]
    B --> T["Telegram · Guardados y publicación autorizada"]
    P --> R["Supabase Realtime · eventos privados"]
    R --> W
```

- **Web y API** en Next.js App Router, React, TypeScript, Tailwind CSS y validación de entradas con Zod. Los componentes de servidor cargan sesiones y datos iniciales. Los controles interactivos del mapa, el chat y el calendario cargan en cliente. Las mutaciones pasan por operaciones de servidor con contexto de usuario. [Next.js](https://nextjs.org/docs/app/getting-started/project-structure) · [Supabase Auth SSR](https://supabase.com/docs/guides/auth/server-side/nextjs)
- **Supabase** para Auth, Postgres, Storage privado, Queues y Cron. PostgreSQL es la fuente de verdad. Cron materializa trabajo vencido y el worker lo consume. Realtime avisa de cambios en canales privados por organización y el cliente vuelve a consultar al reconectar. El MVP puede empezar con refresco periódico del mismo modelo de lectura. [Queues](https://supabase.com/docs/guides/queues) · [Cron](https://supabase.com/docs/guides/cron) · [Realtime](https://supabase.com/docs/guides/realtime/broadcast)
- **Worker Node.js** en un proceso continuo. Lee identificadores de la cola, ejecuta llamadas a IA, transforma adjuntos y publica. La app web puede reiniciarse mientras el worker sigue procesando encargos. El worker entrega el resultado a Postgres antes de confirmar el trabajo en la cola. [Render Background Workers](https://render.com/docs/background-workers)
- **Despliegue web** en Vercel con Production desde `main` y Preview desde `dev`. El Supabase de producción está en Frankfurt. Render sigue como opción para alojar el worker continuo. Elegir el alojamiento del worker y confirmar la ubicación y las políticas de los proveedores de IA antes del piloto. [Estado de los entornos](ToDo.md#entornos) · [Regiones de Render](https://render.com/docs/regions) · [Regiones de Supabase](https://supabase.com/docs/guides/platform/regions)

### Estructura prevista del repositorio

```text
apps/web/            Next.js, PWA, pantallas y API
apps/worker/         procesos de IA, archivos y Telegram
packages/domain/     contratos, validación y reglas puras
packages/db/         tipos generados de Supabase y acceso a datos
supabase/migrations/ cambios SQL versionados
supabase/tests/      autorización e invariantes SQL
tests/e2e/           flujos de navegador
.github/workflows/   CI y promoción entre entornos
.agents/skills/      guías de Codex para Oficina
```

Aquí «skill» significa una guía que lee Codex al desarrollar. Un agente del producto se ejecuta con una configuración versionada en Oficina, con su rol, instrucciones, herramientas permitidas y límites.

## Pantallas y permisos

| Pantalla | Diseño propuesto |
| --- | --- |
| Oficina | Mapa isométrico 2.5D con HTML y CSS, puestos seleccionables y panel de actividad. Lista equivalente con foco de teclado y enlaces por agente. Los estados se leen del servidor y el plano tiene sus propias coordenadas. |
| Inicio móvil | Estado del día, entregas, aprobaciones pendientes, próximos envíos y acceso a agentes. Navegación corta, acciones cómodas con una mano y estado visible si la conexión es antigua. |
| Ficha y chat | Rol, última actividad, entregas, encargos, registro e instrucciones según permiso. Chat por agente con adjuntos. El operador convierte una petición en encargo confirmado y recibe un enlace a su ejecución. |
| Revisión y calendario | Vista previa del mensaje y sus adjuntos, edición de enlaces, motivo de devolución, destino, zona horaria, hora local, aprobación, reprogramación y registro de envíos. |
| Administración | Miembros, departamentos, configuración de agentes, rutinas, fuentes, destinos, pausas, límites y métricas. |

**Administrador** configura accesos, agentes, destinos, presupuestos y rutinas. **Operador** crea encargos, consulta las decisiones del agente Revisor y prepara entregas. Quien tenga permiso de publicación de canal autoriza la versión y el canal y puede programar, reprogramar o cancelar esos envíos. **Lector** consulta las vistas habilitadas. Permitir que una persona tenga varios permisos en un equipo pequeño y registrar quién hizo cada acción.

El panel cuenta agentes activos por ejecuciones con bloqueo vigente, entregas por primera disponibilidad para revisión, envíos por confirmación de Telegram y errores por fallo terminal. El día se calcula en la zona de la organización. La actividad «hoy» desaparece con el cambio de día y la vista histórica se consulta por fecha. Mostrar tokens y coste estimado por proveedor, distinguiéndolos de los importes facturados.

## Modelo de datos en PostgreSQL

| Tablas | Datos y relaciones |
| --- | --- |
| `workspaces`, `memberships` | Identidad de organización, zona IANA y relación entre usuario de Auth, organización y permisos. Arrancar con una organización y probar el aislamiento con dos. |
| `departments`, `agents`, `agent_versions` | Jerarquía, posición de puestos, rol, modelo, instrucciones, esquema de salida, capacidades, presupuesto y versión activa. Cada ejecución apunta a la versión que usó. |
| `conversations`, `messages`, `tasks` | Historial de chat, mensaje que origina el pedido, agente asignado, prioridad, vencimiento y estado editorial. |
| `workflow_versions`, `schedules`, `runs`, `run_steps` | Pasos, dependencias, recurrencia, fecha lógica, intentos, token de posesión, vencimiento del bloqueo y tiempos. Una rutina genera una ejecución por ocurrencia. |
| `sources`, `source_snapshots`, `run_sources` | Proveedor, identificador y hora de consulta, vigencia y vínculo entre informe y evidencia. Guardar solo la información cuya conservación esté autorizada. |
| `artifacts`, `artifact_versions`, `artifact_files` | Identidad de la entrega, versiones inmutables de texto y datos estructurados y referencias a las imágenes o archivos privados de cada versión. |
| `channel_destinations`, `approvals`, `publications`, `publication_attempts` | Tipo de destino (Guardados o canal), referencia a la cuenta o canal permitido, versión aprobada, revisor, instante previsto, vigencia e identificadores de mensajes confirmados por Telegram. |
| `usage_events`, `audit_events` | Tokens, proveedor, modelo, moneda y coste estimado. El historial de acciones guarda actor, objeto, transición, hora y correlación con la ejecución. |

- Cada fila del negocio lleva `workspace_id`. Usar claves foráneas que impidan asociaciones entre organizaciones, RLS en esquemas expuestos, índices para las consultas de pertenencia y permisos específicos por acción. Conceder al worker acceso a las operaciones internas que necesita. Las claves privilegiadas quedan en servidor. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Restricciones únicas para ocurrencias de rutina, claves de idempotencia de mutaciones, numeración de versiones e intención activa de publicación. Para aprobaciones y cambios de estado concurrentes, hacer la comprobación dentro de la misma transacción que escribe el resultado.
- Índices iniciales en pertenencias, bandeja por estado y fecha, actividad por organización y citas pendientes por hora. Guardar instantes como `timestamptz` y la zona IANA de la recurrencia por separado. Agregar métricas desde estos registros antes de introducir tablas de resumen.
- Guardar archivos en un bucket privado con permisos por organización y URL firmada corta tras comprobar acceso. Validar formato, tamaño y rutas. Renderizar Markdown sanitizado. Los tickets aportados como ejemplo requieren retirar datos personales y añadir solo el contexto necesario a las llamadas de IA. [Acceso a Storage](https://supabase.com/docs/guides/storage/security/access-control) · [Controles de datos de OpenAI](https://developers.openai.com/api/docs/guides/your-data)

## Lógica de los agentes y las publicaciones

1. **Encargar.** El operador escribe en el chat o una rutina llega a su hora. Oficina fija la versión de instrucciones, reúne los adjuntos permitidos y crea el encargo y su trabajo de cola. Al repetir una petición con la misma clave devuelve el mismo resultado. Una rutina ejecutada tarde se rige por su ventana de recuperación.
2. **Analizar.** El agente consulta fichas y archivos permitidos. Los conectores devuelven fuentes con hora de captura, cobertura y vigencia. El servidor calcula cuotas agregadas, importes y métricas deterministas con funciones probadas cuando correspondan. Una cifra debe tener fuente o identificarse como estimación. Si falta información esencial, el informe indica qué falta y queda pendiente de revisión.
3. **Producir.** El Analista crea un informe estructurado. El Editor lo transforma en borrador por canal. Diseño puede producir una tarjeta a partir de una plantilla con cifras verificables. Programación editorial propone horas y destinos. Validar la salida JSON, sanear el texto y guardar cada entrega, referencias e imágenes con la versión que las generó. Una validación fallida queda registrada y puede dar lugar a una corrección acotada.
4. **Revisar.** El agente Revisor recibe el material preparado por otro agente y deja una decisión con el motivo y la versión exacta. La aprobación habilita el envío privado autorizado. Editar texto, adjuntos o enlaces crea otra versión que pasa otra vez por revisión. Destinarla a un canal exige la autorización de ese envío. Guardar aprobación, estado y publicación asociada de forma atómica si se programan juntos.
5. **Despachar.** Cron encola envíos vencidos. El worker reclama cada envío con su estado y versión, comprueba aprobación, destino permitido, vigencia y pausa, y registra el intento antes de llamar a Telegram. La confirmación vincula cada parte del paquete a sus identificadores de mensaje y actualiza la actividad del panel. Siempre que el formato lo permita, enviar texto e imagen en una sola operación. [Mensajes guardados](https://core.telegram.org/api/saved-messages) · [Telegram Bot API](https://core.telegram.org/bots/api)
6. **Resolver fallos.** Las tareas internas se pueden reintentar con espera progresiva y límite. Un intento que perdió su bloqueo deja de poder confirmar la tarea. Ante un rechazo reintentable de Telegram, respetar el tiempo de espera que indique el adaptador. Si la respuesta se perdió tras enviar o el worker cayó en ese punto, la entrega queda **por confirmar**. Conciliar las partes existentes en el destino y registrar los mensajes recibidos antes de autorizar un nuevo intento. Telegram y Postgres son sistemas separados y ese caso necesita su propio estado.

| Entidad | Estados principales |
| --- | --- |
| Encargo | Nuevo, en curso, en revisión, cambios solicitados, aprobado, cancelado. |
| Ejecución | En cola, en curso, completada, esperando reintento, fallida, cancelada. |
| Publicación | Programada, enviando, enviada, por confirmar, fallida, cancelada o caducada. |

**Concurrencia y horario.** La cola puede volver a entregar trabajo si un consumidor cae. El token de posesión protege la transición en base de datos. Para envíos, una publicación que quedó en «enviando» tras caducar su bloqueo pasa a «por confirmar». La UI ofrece cancelar o reprogramar hasta que el worker la reclama. Definir qué hacer en horas duplicadas o inexistentes por el cambio de hora, y qué horario sigue siendo útil después de una caída.

**IA y memoria.** Comparar la plantilla y los modelos del estudio antes de elegir el modelo del piloto. Permitir publicaciones solo de texto, tarjetas de plantilla e ilustraciones cuando se pidan. Usar código para consultas, reglas, coordinación y envíos. Dar a cada agente herramientas tipadas, con permisos y presupuesto por paso. Recuperar plantillas y correcciones aprobadas con filtros. Probar cada versión de instrucciones antes de activarla y conservar la anterior para poder volver a ella. [Estudio de modelos y consumo](docs/ESTUDIO-IA.md)

**Datos deportivos y medios.** El MVP usa archivos de ejemplo o CSV autorizados. Para el piloto, conectar una API con licencia para el uso y la difusión previstos, y resolver la correspondencia de equipos, liga, hora, evento y cobertura. Revisar expresamente los términos si se va a divulgar material procedente de una fuente de pago. Empezar con tarjetas PNG de plantilla para cifras y tablas, y añadir generación de imágenes para piezas creativas según necesidad. Las propuestas deportivas son contenido editorial para revisión. Cualquier activación en canales públicos depende de los destinos, el mercado y los derechos confirmados. [Condiciones de FootyStats API](https://footystats.org/api/documentations/terms-of-use-and-legal) · [Generación de imágenes](https://developers.openai.com/api/docs/guides/image-generation)

### Contratos iniciales

| Operación | Resultado esperado |
| --- | --- |
| `POST /api/conversations/{id}/messages` | Guarda el mensaje y los adjuntos validados. Si el usuario confirma un encargo, registra la relación con el mensaje. |
| `POST /api/tasks` | Devuelve `202` con `taskId` y `runId` después de crear el encargo y encolarlo. |
| `GET /api/office?date=AAAA-MM-DD` | Devuelve mapa, estados e indicadores autorizados en la fecha local. La actividad detallada tiene paginación. |
| `POST /api/artifacts/{id}/versions` | Crea una versión con referencia a la versión base. Si otro usuario ya guardó cambios, devuelve conflicto para revisar. |
| `POST /api/publications` | Aprueba y programa una versión y destino concretos en una transacción. Registra revisor, hora y clave de idempotencia. |
| `POST /api/publications/{id}/cancel`, `/reschedule`, `/reconcile` | Aplica la transición autorizada desde un estado válido y registra actor y motivo. |

## Orden de implementación

| Fase | Trabajo | Criterio de aceptación |
| --- | --- | --- |
| 0. Preparar | Recoger ejemplos de entregas y una jornada tipo. Preparar datos ficticios y una cuenta de prueba para Guardados. Confirmar acceso a Metrika y sus derechos de uso antes de añadir encuentros reales. | Un colaborador puede levantar el entorno desde un clon. La entrega de prueba tiene formato y destino definidos. |
| 1. Base de trabajo | Migrar organizaciones, miembros, agentes y encargos. Configurar Auth por invitación, RLS, layout adaptable, mapa básico, directorio y ficha por agente. | Un usuario entra y navega en móvil y escritorio. Las pruebas SQL impiden ver filas de otra organización. |
| 2. Primera entrega | Conectar el plano a la cola y al registro por agente. Encadenar Analista, Editor y Revisor con el simulador inicial y un adaptador de IA configurable. | El plano identifica quién está trabajando. Se puede consultar la aportación de cada agente y el borrador final pasa a revisión humana. |
| 3. Revisión y Telegram | Completar el recorrido de encuentros a texto, tarjeta opcional, aprobación por el agente Revisor y entrega por el Publicador. Probar la sesión de usuario y la conciliación. Incorporar el bot para canales cuando se habilite la publicación. | Un encargo manual y otro de rutina dejan en Guardados el paquete aprobado por el agente Revisor y sus identificadores de mensaje. Las pruebas cubren devoluciones, texto solo, adjuntos, cambios de hora, dobles aprobaciones y fallos de red. |
| 4. Rutina y operación | Programar la rutina nocturna, pasar informes a edición y diseño, incorporar tarjetas, costes, fuentes, filtros por fecha y notificaciones internas. Retomar la prueba de modelos tras validar el primer envío. | El operador abre por la mañana el lote esperado, puede corregirlo y ve el estado de cada publicación. |
| 5. Experiencia completa | Completar el mapa original, PWA instalable, Realtime privado y métricas operativas. Añadir conectores y módulos restantes por uso. | Mapa, lista y móvil reflejan el mismo estado tras reconexión. Aprobaciones y calendario funcionan con teclado y en un móvil real. |
| 6. Producción | Promover migraciones, desplegar web y worker, ensayar restauración, observar una jornada en staging, habilitar destinos por separado y formar al operador. | Checklist de operación superado y primera jornada trazada de la rutina a los mensajes. Se puede pausar, conciliar y reanudar. |

El mapa y la navegación pueden empezar con datos ficticios durante la fase 1. La primera demostración que valida el producto es la de la fase 3. Una estimación orientativa para un ingeniero a tiempo completo es **2–3 semanas para el MVP privado y 5–8 semanas en total para un piloto operativo**, suponiendo acceso a ejemplos y un único proveedor de IA. La paridad ampliada depende de licencias de datos, número de flujos y alcance de voz, soporte y facturación. Medir el tiempo tras validar la primera rutina.

Para extender la oficina, cada departamento usa los mismos contratos de encargo, evidencia y entrega. Datos prepara informes de partidos. Apuestas y estadística revisan métricas y argumentos. Programación y Redes preparan lotes y adaptaciones por canal. Soporte clasifica tickets y propone respuestas para un operador. Facturación importa movimientos autorizados y presenta conciliaciones; los importes se calculan y contrastan con los registros de origen.

## Qué hace falta para montarlo

| Área | Requisito |
| --- | --- |
| Desarrollo local | Git, Node LTS compatible con Next.js, pnpm y Supabase CLI con runtime nativo. Versionar runtime, lockfile, migraciones y datos ficticios. |
| Operación | Un administrador, uno o varios revisores, zona horaria y ventanas de publicación. Tres ejemplos anonimizados, lista de destinos, formatos de entrega y volumen aproximado por día. |
| Supabase | Instancia local, proyecto de staging y proyecto de producción separados. Configurar Auth, correo de invitación, buckets, secretos, permisos, copias y alertas. |
| IA y fuentes | Una cuenta API habilitada, presupuesto, política de tratamiento de archivos y muestras de calidad. La fuente deportiva de producción necesita cobertura y uso autorizado. |
| Telegram | Aplicación y sesión de una cuenta de prueba para Mensajes guardados. Bot y permisos de canal para la publicación autorizada. Separar credenciales y destinos por entorno y comprobar recepción y revocación. |
| Publicación web | Cuenta de hosting, dominio HTTPS, gestor de secretos, CI con acceso al entorno correspondiente y notificaciones operativas. |

En fase 0, inicializar el workspace y la app, preparar el arranque en localhost con Supabase nativo y versionar las migraciones y los datos ficticios. Mantener `pnpm dev` y `pnpm test:e2e` como comandos reproducibles. En CI, recrear la base local, ejecutar las pruebas de PostgreSQL, regenerar y comparar tipos, verificar web y worker y correr Playwright con proveedores simulados. [Desarrollo local en Supabase](https://supabase.com/docs/guides/local-development/database-migrations) · [Playwright](https://playwright.dev/docs/intro)

**Presupuesto.** Supabase Pro parte de **25 USD al mes** según la tarifa consultada el 1 de diciembre de 2026. El presupuesto de operación incluye el servicio web, el worker, staging, dominio, correo y licencias de datos cuando correspondan. El presupuesto de IA cubre texto, imágenes y reintentos. [Supabase Pricing](https://supabase.com/pricing) · [Render Pricing](https://render.com/pricing) · [Estudio de modelos y consumo](docs/ESTUDIO-IA.md)

Los primeros requisitos de validación son la fuente autorizada de encuentros, el formato de texto y la tarjeta opcional, el gasto medido y la entrega en una cuenta de prueba de Telegram. La publicación pública y las operaciones de Kunfupay se incorporan después del circuito privado.

## Pruebas y puesta en producción

- **Reglas y datos.** Probar transición de estados, permisos, organización cruzada, versión obsoleta, adjuntos inaccesibles, horas duplicadas o inexistentes, datos vencidos y costes. Usar migraciones compatibles con el código que puede seguir corriendo durante un despliegue.
- **Integración.** Reconstruir la base desde cero y migrar desde la versión anterior. Probar dos workers, mensajes repetidos, expiración del bloqueo, reinicio, 429, respuesta ambigua y una rutina que llega fuera de ventana. Probar el mismo flujo con canales de prueba y de producción simulados.
- **Navegador.** Automatizar encargo, entrega, devolución, nueva versión, aprobación, calendario y registro de envío. Verificar pantalla pequeña, foco, accesibilidad, error, reconexión y rol de solo lectura.
- **Observabilidad.** Correlacionar logs con `workspace_id`, `run_id` y `publication_id`. Mostrar antigüedad de cola, heartbeat del worker, fuentes caducadas, publicaciones sin confirmación y presupuesto. Excluir secretos y contenido sensible de los logs. Definir qué alerta recibe el operador de guardia.
- **Salida a producción.** Ejecutar migraciones revisadas, desplegar web y worker con envíos de producción pausados, pasar una prueba con datos controlados y confirmar una jornada en staging. Activar destinos de uno en uno. Ante una incidencia, pausar los despachos, conciliar los intentos inciertos y volver al despliegue anterior si el esquema lo permite.
- **Recuperación.** Probar una restauración en un entorno dedicado. Respaldar también los objetos de Storage, que requieren su propio procedimiento. Acordar la pérdida tolerable de datos y el tiempo de recuperación antes de la activación general. [Copias de Supabase](https://supabase.com/docs/guides/platform/backups)

## Skills instaladas en Oficina

| Skill | Aplicación |
| --- | --- |
| [oficina-arquitectura](.agents/skills/oficina-arquitectura/SKILL.md) | Responsabilidades, cambios entre capas y documentación del proyecto. |
| [oficina-frontend-ui](.agents/skills/oficina-frontend-ui/SKILL.md) | Mapa 2.5D, interfaz móvil, accesibilidad y estados de revisión. |
| [supabase](.agents/skills/supabase/SKILL.md) | Backend, Auth, Storage, Realtime, funciones y herramientas de Supabase. |
| [supabase-postgres-best-practices](.agents/skills/supabase-postgres-best-practices/SKILL.md) | Esquema, RLS, migraciones, índices y concurrencia. |
| [oficina-logica](.agents/skills/oficina-logica/SKILL.md) | Encargos, ejecución, versiones, aprobaciones y publicaciones. |
| [oficina-qa-release](.agents/skills/oficina-qa-release/SKILL.md) | Pruebas de flujos, permisos, reintentos, despliegue y restauración. |

Las dos skills de Supabase proceden de su repositorio oficial, fijadas al tag `v0.1.9`. Las skills con prefijo `oficina-` están escritas para este proyecto. [Supabase Agent Skills](https://github.com/supabase/agent-skills/releases/tag/v0.1.9)
