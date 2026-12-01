# Backend

Oficina usa Next.js para las operaciones web, un proceso Node.js para el trabajo asíncrono y PostgreSQL en Supabase para datos, permisos y cola.

## Puntos de entrada y contratos

| Operación | Implementación |
| --- | --- |
| Abrir la oficina | [`loadOffice`](../apps/web/server/office.ts) comprueba la sesión y trae agentes, encargos y actividad del espacio. El día se calcula en la zona del espacio. |
| Consultar la ficha del agente | [`loadAgentProfile`](../apps/web/server/agent-profile.ts) usa la sesión del usuario y las políticas de la oficina. Carga de diez en diez los encargos, aportaciones, pasos o instrucciones de la sección abierta. |
| Iniciar y cerrar sesión | [Acciones de servidor](../apps/web/server/actions.ts), [cliente de servidor](../apps/web/server/supabase.ts) y [proxy de sesión](../apps/web/proxy.ts). |
| Crear un encargo | `create_office_task` valida el actor y usa el identificador de solicitud para que un reintento no cree otro encargo. PostgreSQL registra la ejecución inicial y la encola. |
| Configurar o probar la rutina | [Acciones de rutinas](../apps/web/server/routines.ts) validan el formulario. PostgreSQL comprueba que el usuario sea operador de esa oficina. `run_office_routine` crea un encargo manual con un identificador de solicitud estable. |
| Arrancar una rutina a su hora | El worker consulta `enqueue_due_office_routines` cada cinco segundos cuando está disponible. PostgreSQL registra la ocurrencia y la encola en la misma transacción. |
| Procesar un paso | [Worker](../apps/worker/index.mjs) reclama trabajo con `claim_office_run` y confirma el resultado con `finish_office_step`. PostgreSQL comprueba la vigencia del bloqueo y programa el siguiente paso o abre la entrega para revisión. |
| Revisar la entrega | `review_office_delivery` comprueba la versión y el estado. Editar crea otra versión, pedir cambios guarda un comentario y aprobar registra la decisión. |
| Personalizar un agente | La acción de la ficha actualiza `agents.nickname`. Las políticas de PostgreSQL aplican los permisos y limitan la escritura a la columna del mote. |

Las funciones SQL viven en [`supabase/migrations/`](../supabase/migrations). El modelo separa el encargo (`tasks`), la ejecución (`runs`, `run_steps`) y la entrega versionada (`artifacts`, `artifact_versions`, `artifact_reviews`).

La ficha reconstruye el historial con esos mismos registros. Los encargos incluyen los que el agente inició y aquellos en los que aparece como participante. Las aportaciones usan la posición de cada paso para mostrar la entrada y el siguiente destinatario. El registro conserva la versión de instrucciones usada en ese paso. **Instrucciones** muestra las versiones guardadas en `agent_versions` y marca la más reciente como vigente.

## Programación e idempotencia

`office_routines` guarda una rutina diaria por oficina. Usa la zona horaria del espacio. El encargo programado conserva la rutina de origen, la fecha local y el instante previsto. Una restricción única por rutina y fecha hace que dos consultas del worker produzcan una sola ocurrencia. El disparador de encargos existente crea el trabajo de cola dentro de la misma transacción.

La pausa detiene futuros encargos automáticos. **Ejecutar ahora** permite probar la plantilla en pausa y conserva su propio identificador de solicitud. Si el worker estuvo apagado, al volver puede recoger la ocurrencia del día en curso. Si se cambia la hora o se activa una rutina después de su hora prevista, se espera a la siguiente fecha. En los cambios de hora se aplica la conversión de PostgreSQL para la zona del espacio.

La [prueba de PostgreSQL](../supabase/tests/editorial_routines.test.sql) comprueba permisos, aislamiento, pausa, las tres etapas y la repetición sin duplicados. Se ejecuta con `pnpm exec supabase test db`.

## Acceso y datos de prueba

- Las políticas RLS aplican la pertenencia al espacio de trabajo. Los roles de la web actuales son `operator` y `reader`. El acceso PostgreSQL para colaboradores usa las vistas `oficina_lectura` y se administra por separado.
- [`supabase/seed.sql`](../supabase/seed.sql) carga oficinas y cuentas ficticias para pruebas. [`initialize-office.sql`](../scripts/sql/initialize-office.sql) prepara la Mesa editorial de una base remota con los tres agentes iniciales.
- [`draft-provider.mjs`](../apps/worker/draft-provider.mjs) usa el simulador por defecto. El adaptador de OpenAI valida la respuesta estructurada y el tamaño del texto. El worker conserva el proveedor y, cuando están disponibles, el modelo y los tokens del paso.

## Operación

La clave del worker vive en su entorno local de servidor. Las migraciones nuevas se versionan en Git. En cambios de esquema, comprueba el arranque desde cero y la actualización desde la migración anterior. En cambios de permisos, usa cuentas de prueba de dos oficinas.

`pnpm local:start` usa la CLI fijada en el proyecto. Supabase guarda las versiones de los servicios en [`supabase.lock`](../supabase/supabase.lock). El servidor web y el worker reciben la URL local y sus credenciales en sus propios archivos de entorno. La instancia asigna puertos por rama y conserva sus datos al detenerse.

Una preview de Vercel puede apuntar a una pasarela HTTPS temporal del Supabase local de pruebas. Configura su URL en `NEXT_PUBLIC_SUPABASE_URL` y la credencial de la pasarela en `SUPABASE_PREVIEW_GATEWAY_KEY` como secreto del entorno Preview de la rama correspondiente. Solo el servidor web usa esa credencial cuando `VERCEL_ENV` es `preview`. La conexión depende de que el túnel y Supabase sigan activos en el Mac.

La [guía para personas](GUIA-PERSONAS.md) explica la configuración local y la consulta de solo lectura.

## Inventario del código

<!-- inventario:inicio -->

Este bloque se genera con `pnpm docs:sync`.

Huella del código `56d4f1c289e6`

- [`apps/web/lib/agent-profile.ts`](../apps/web/lib/agent-profile.ts)
- [`apps/web/lib/office-day.ts`](../apps/web/lib/office-day.ts)
- [`apps/web/lib/tasks.ts`](../apps/web/lib/tasks.ts)
- [`apps/web/proxy.ts`](../apps/web/proxy.ts)
- [`apps/web/server/actions.ts`](../apps/web/server/actions.ts)
- [`apps/web/server/agent-profile.ts`](../apps/web/server/agent-profile.ts)
- [`apps/web/server/database.types.ts`](../apps/web/server/database.types.ts)
- [`apps/web/server/office.ts`](../apps/web/server/office.ts)
- [`apps/web/server/routines.ts`](../apps/web/server/routines.ts)
- [`apps/web/server/supabase.ts`](../apps/web/server/supabase.ts)
- [`apps/worker/draft-provider.mjs`](../apps/worker/draft-provider.mjs)
- [`apps/worker/draft-provider.test.mjs`](../apps/worker/draft-provider.test.mjs)
- [`apps/worker/index.mjs`](../apps/worker/index.mjs)
- [`apps/worker/package.json`](../apps/worker/package.json)
- [`scripts/configure-local.mjs`](../scripts/configure-local.mjs)
- [`scripts/sql/initialize-office.sql`](../scripts/sql/initialize-office.sql)
- [`scripts/sql/provision-reader.sql`](../scripts/sql/provision-reader.sql)
- [`supabase/config.toml`](../supabase/config.toml)
- [`supabase/migrations/20261201100934_oficina_initial.sql`](../supabase/migrations/20261201100934_oficina_initial.sql)
- [`supabase/migrations/20261201101838_editorial_review.sql`](../supabase/migrations/20261201101838_editorial_review.sql)
- [`supabase/migrations/20261201102554_agent_handoffs.sql`](../supabase/migrations/20261201102554_agent_handoffs.sql)
- [`supabase/migrations/20261201103256_agent_display_names.sql`](../supabase/migrations/20261201103256_agent_display_names.sql)
- [`supabase/migrations/20261201110336_collaborator_readonly.sql`](../supabase/migrations/20261201110336_collaborator_readonly.sql)
- [`supabase/migrations/20261201122657_editorial_routines.sql`](../supabase/migrations/20261201122657_editorial_routines.sql)
- [`supabase/seed.sql`](../supabase/seed.sql)
- [`supabase/supabase.lock`](../supabase/supabase.lock)

<!-- inventario:fin -->
