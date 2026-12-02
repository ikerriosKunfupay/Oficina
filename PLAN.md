# Oficina de agentes de IA

Oficina convierte una conversación con un agente o una rutina programada en una entrega revisable. Desde el móvil o el escritorio, el operador puede ver cómo avanza el trabajo, editar la entrega, aprobar un envío y comprobar qué llegó a Telegram. PostgreSQL en Supabase guarda los estados y el historial de todo el recorrido.

Este plan describe el producto y la arquitectura objetivo. Las próximas tareas y el estado de los entornos están en [todo.md](todo.md). La [arquitectura actual](docs/ARQUITECTURA.md) describe la implementación y dónde está el código.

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
| 00:44–01:50 · Rutina, borradores y programación | La primera rutina diaria ya crea el borrador para revisión. El siguiente tramo del flujo editorial es devolver el comentario al Editor, programar la versión aprobada y llevarla a un canal privado de pruebas. |
| 01:51–02:57 · Análisis y variantes | Empezar con datos deportivos ficticios y conservar la fuente de cada cifra. Añadir formatos por canal, tablas e imágenes cuando la revisión y el envío de texto funcionen. |

El primer recorrido automatizado se prueba localmente con una hora próxima. La [guía para personas](docs/GUIA-PERSONAS.md#probar-una-rutina) indica cómo reproducirlo.

La charla de Impulso IA sirve como referencia complementaria para la visibilidad del trabajo de los agentes, la agenda y el historial de tareas. [Diseña tu oficina de IA](https://www.youtube.com/watch?v=pT3JDL7fQlI&t=41)

## Alcance y entregas

| Entrega | Qué permite hacer |
| --- | --- |
| MVP interno | Entrar por invitación, consultar mapa básico y lista, abrir la ficha de un agente, pedir trabajo por chat, recibir un informe, revisarlo, aprobar una versión y recibirla en un canal privado de Telegram. Flujo inicial con Analista, Editor y Revisor. |
| Piloto editorial | Ejecutar rutinas nocturnas, cargar ejemplos y fuentes, preparar lotes de borradores por canal, generar imágenes, editar enlaces, reprogramar, supervisar fallos y ver costes. Agentes iniciales ampliados con Diseño y Programación editorial. |
| Paridad funcional | Configurar departamentos y agentes, revisar el historial por fecha, calcular indicadores, añadir conectores deportivos autorizados y habilitar flujos para redes, soporte y conciliación de facturación. Los agentes y canales se amplían según su uso real. |

La propuesta móvil es una **web instalable como PWA** que comparte sesiones, componentes y API con escritorio. El primer chat funciona por texto. El gesto de hablar con un agente está confirmado y la modalidad de voz no se puede verificar en el vídeo. Si se requiere voz, se añade dictado con revisión y luego se valora la conversación de audio en directo. La sala de reuniones empieza como una zona del plano y puede convertirse en una vista de encargos compartidos cuando exista ese flujo.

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
    B --> T["Telegram Bot API"]
    P --> R["Supabase Realtime · eventos privados"]
    R --> W
```

- **Web y API** en Next.js App Router, React, TypeScript, Tailwind CSS y validación de entradas con Zod. Los componentes de servidor cargan sesiones y datos iniciales. Los controles interactivos del mapa, el chat y el calendario cargan en cliente. Las mutaciones pasan por operaciones de servidor con contexto de usuario. [Next.js](https://nextjs.org/docs/app/getting-started/project-structure) · [Supabase Auth SSR](https://supabase.com/docs/guides/auth/server-side/nextjs)
- **Supabase** para Auth, Postgres, Storage privado, Queues y Cron. PostgreSQL es la fuente de verdad. Cron materializa trabajo vencido y el worker lo consume. Realtime avisa de cambios en canales privados por organización y el cliente vuelve a consultar al reconectar. El MVP puede empezar con refresco periódico del mismo modelo de lectura. [Queues](https://supabase.com/docs/guides/queues) · [Cron](https://supabase.com/docs/guides/cron) · [Realtime](https://supabase.com/docs/guides/realtime/broadcast)
- **Worker Node.js** en un proceso continuo. Lee identificadores de la cola, ejecuta llamadas a IA, transforma adjuntos y publica. La app web puede reiniciarse mientras el worker sigue procesando encargos. El worker entrega el resultado a Postgres antes de confirmar el trabajo en la cola. [Render Background Workers](https://render.com/docs/background-workers)
- **Despliegue web** en Vercel con Production desde `main` y Preview desde `dev`. El Supabase de producción está en Frankfurt. Render sigue como opción para alojar el worker continuo. Elegir el alojamiento del worker y confirmar la ubicación y las políticas de los proveedores de IA antes del piloto. [Estado de los entornos](todo.md#entornos) · [Regiones de Render](https://render.com/docs/regions) · [Regiones de Supabase](https://supabase.com/docs/guides/platform/regions)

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

**Administrador** configura accesos, agentes, destinos, presupuestos y rutinas. **Operador** crea encargos, revisa y prepara entregas. **Revisor** autoriza una versión y un destino, y programa, reprograma o cancela envíos permitidos. **Lector** consulta las vistas habilitadas. Permitir que una persona tenga varios permisos en un equipo pequeño y registrar quién hizo cada acción.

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
| `channel_destinations`, `approvals`, `publications`, `publication_attempts` | Destino permitido, versión aprobada, revisor, instante previsto, fecha límite de vigencia, resultado por intento y par `chat_id` / `message_id` cuando Telegram confirme. |
| `usage_events`, `audit_events` | Tokens, proveedor, modelo, moneda y coste estimado. El historial de acciones guarda actor, objeto, transición, hora y correlación con la ejecución. |

- Cada fila del negocio lleva `workspace_id`. Usar claves foráneas que impidan asociaciones entre organizaciones, RLS en esquemas expuestos, índices para las consultas de pertenencia y permisos específicos por acción. Conceder al worker acceso a las operaciones internas que necesita. Las claves privilegiadas quedan en servidor. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Restricciones únicas para ocurrencias de rutina, claves de idempotencia de mutaciones, numeración de versiones e intención activa de publicación. Para aprobaciones y cambios de estado concurrentes, hacer la comprobación dentro de la misma transacción que escribe el resultado.
- Índices iniciales en pertenencias, bandeja por estado y fecha, actividad por organización y citas pendientes por hora. Guardar instantes como `timestamptz` y la zona IANA de la recurrencia por separado. Agregar métricas desde estos registros antes de introducir tablas de resumen.
- Guardar archivos en un bucket privado con permisos por organización y URL firmada corta tras comprobar acceso. Validar formato, tamaño y rutas. Renderizar Markdown sanitizado. Los tickets aportados como ejemplo requieren retirar datos personales y añadir solo el contexto necesario a las llamadas de IA. [Acceso a Storage](https://supabase.com/docs/guides/storage/security/access-control) · [Controles de datos de OpenAI](https://developers.openai.com/api/docs/guides/your-data)

## Lógica de los agentes y las publicaciones

1. **Encargar.** El operador escribe en el chat o una rutina llega a su hora. Oficina fija la versión de instrucciones, reúne los adjuntos permitidos y crea el encargo y su trabajo de cola. Al repetir una petición con la misma clave devuelve el mismo resultado. Una rutina ejecutada tarde se rige por su ventana de recuperación.
2. **Analizar.** El agente consulta fichas y archivos permitidos. Los conectores devuelven fuentes con hora de captura, cobertura y vigencia. El servidor calcula cuotas agregadas, importes y métricas deterministas con funciones probadas cuando correspondan. Una cifra debe tener fuente o identificarse como estimación. Si falta información esencial, el informe indica qué falta y queda pendiente de revisión.
3. **Producir.** El Analista crea un informe estructurado. El Editor lo transforma en borrador por canal. Diseño puede producir una tarjeta a partir de una plantilla con cifras verificables. Programación editorial propone horas y destinos. Validar la salida JSON, sanear el texto y guardar cada entrega, referencias e imágenes con la versión que las generó. Una validación fallida queda registrada y puede dar lugar a una corrección acotada.
4. **Revisar.** El revisor ve el material preparado tal como se enviará. Editar el texto, los adjuntos o los enlaces crea otra versión. Aprobar fija esa versión y el destino. Un cambio de destino también exige otra aprobación. Guardar la aprobación, el estado y la publicación asociada de forma atómica si se programan juntos.
5. **Despachar.** Cron encola publicaciones vencidas. El worker reclama la fila con una condición sobre estado y versión, comprueba la aprobación, el canal permitido, la vigencia y la pausa, y registra el intento antes del envío. Telegram devuelve el mensaje enviado en caso de éxito. Oficina registra el identificador de Telegram y actualiza la actividad del panel. Para un inicio simple, cada publicación equivale a una llamada de envío. [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage)
6. **Resolver fallos.** Las tareas internas se pueden reintentar con espera progresiva y límite. Un intento anterior que perdió su bloqueo ya no puede guardar el resultado como actual. En Telegram, un rechazo explícito reintentable respeta `retry_after` cuando exista. Si se perdió la respuesta tras enviar o el worker cayó en ese punto, la publicación queda **por confirmar**. Un operador verifica el canal y registra el mensaje existente o autoriza un nuevo intento tras conciliar. Telegram y Postgres son sistemas separados y ese caso necesita su propio estado. [Límites de Telegram](https://core.telegram.org/bots/faq#how-can-i-message-all-of-my-bots-subscribers-at-once)

| Entidad | Estados principales |
| --- | --- |
| Encargo | Nuevo, en curso, en revisión, cambios solicitados, aprobado, cancelado. |
| Ejecución | En cola, en curso, completada, esperando reintento, fallida, cancelada. |
| Publicación | Programada, enviando, enviada, por confirmar, fallida, cancelada o caducada. |

**Concurrencia y horario.** La cola puede volver a entregar trabajo si un consumidor cae. El token de posesión protege la transición en base de datos. Para envíos, una publicación que quedó en «enviando» tras caducar su bloqueo pasa a «por confirmar». La UI ofrece cancelar o reprogramar hasta que el worker la reclama. Definir qué hacer en horas duplicadas o inexistentes por el cambio de hora, y qué horario sigue siendo útil después de una caída.

**IA y memoria.** Empezar con un adaptador de texto con salidas estructuradas y un proveedor, con un simulador para pruebas. OpenAI Responses es la primera opción propuesta, con Anthropic Messages como segundo adaptador si un rol lo necesita. Dar a cada agente herramientas tipadas y acotadas. Recuperar plantillas, documentos y correcciones aprobadas mediante búsqueda con filtros. Probar una nueva versión de instrucciones con ejemplos antes de activarla y conservar la anterior para volver a ella. En el piloto, una rutina nocturna encadena pasos versionados y publica sus resultados en la bandeja de revisión. Los resultados del modelo se validan antes de cualquier acción. [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) · [Claude Messages](https://platform.claude.com/docs/en/api/messages)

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
| 0. Preparar | Recoger tres ejemplos de entregas y una jornada tipo. Elegir responsables, primer agente, canal privado piloto y datos autorizados. Inicializar el workspace pnpm, Next.js y Supabase local con datos ficticios. | Un colaborador puede levantar todo desde un clon con la guía y crear un encargo de ejemplo. |
| 1. Base de trabajo | Migrar organizaciones, miembros, agentes y encargos. Configurar Auth por invitación, RLS, layout adaptable, mapa básico, directorio y ficha por agente. | Un usuario entra y navega en móvil y escritorio. Las pruebas SQL impiden ver filas de otra organización. |
| 2. Primera entrega | Conectar el plano a la cola y al registro por agente. Encadenar Analista, Editor y Revisor con el simulador inicial y un adaptador de IA configurable. | El plano identifica quién está trabajando. Se puede consultar la aportación de cada agente y el borrador final pasa a revisión humana. |
| 3. Revisión y Telegram | Añadir editor, aprobaciones, calendario, el bot de pruebas y conciliación. Verificar zonas horarias, cancelación, límites y carreras. | Una versión aprobada llega al canal privado y aparece con su `message_id`. La doble aprobación o el fallo de red siguen el estado previsto. |
| 4. Rutina y operación | Programar la rutina nocturna, pasar informes a edición y diseño, incorporar tarjetas, costes, fuentes, filtros por fecha y notificaciones internas. | El operador abre por la mañana el lote esperado, puede corregirlo y ve el estado de cada publicación. |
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
| Telegram | Bot dedicado de pruebas, canal privado y derechos de publicación. Bot y destinos separados para producción. Comprobar `getMe`, acceso al canal y un envío de prueba. |
| Publicación web | Cuenta de hosting, dominio HTTPS, gestor de secretos, CI con acceso al entorno correspondiente y notificaciones operativas. |

En fase 0, inicializar el workspace y la app, preparar el arranque en localhost con Supabase nativo y versionar las migraciones y los datos ficticios. Mantener `pnpm dev` y `pnpm test:e2e` como comandos reproducibles. En CI, recrear la base local, ejecutar las pruebas de PostgreSQL, regenerar y comparar tipos, verificar web y worker y correr Playwright con proveedores simulados. [Desarrollo local en Supabase](https://supabase.com/docs/guides/local-development/database-migrations) · [Playwright](https://playwright.dev/docs/intro)

**Presupuesto.** Supabase Pro parte de **25 USD al mes** según la tarifa consultada el 1 de diciembre de 2026. Añadir el servicio web, el worker, staging, dominio, correo y las licencias de datos que correspondan. Para IA, estimar por separado tokens de entrada, salida, imágenes y reintentos. Como ejemplo de volumen, 300 ejecuciones mensuales de 10.000 tokens de entrada y 2.000 de salida representan 3 millones de entrada y 600.000 de salida antes de imágenes y reintentos. Poner topes por ejecución y por organización, registrar costes estimados y conciliarlos con el proveedor. [Supabase Pricing](https://supabase.com/pricing) · [Render Pricing](https://render.com/pricing) · [OpenAI Pricing](https://developers.openai.com/api/docs/pricing)

Las decisiones de arranque con más impacto son el primer entregable y el canal de prueba. Voz en directo, canales públicos, datos deportivos de pago e integración de facturación pueden decidirse cuando el circuito privado funcione y se conozcan sus requisitos.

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
