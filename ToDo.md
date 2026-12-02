# ToDo

Oficina convierte encargos y rutinas en entregas revisables. El objetivo del piloto es completar el recorrido desde una rutina hasta una publicación aprobada y confirmada en un canal privado de Telegram. El [plan de producto](PLAN.md) conserva la evidencia del vídeo, el alcance y las alternativas de diseño.

## Qué está hecho en `dev`

- [x] Desarrollo en localhost con Supabase nativo, migraciones versionadas y datos ficticios.
- [x] Inicio de sesión, permisos por espacio con RLS y roles de operador y lector.
- [x] Plano isométrico, navegación móvil, selector de fecha y actividad. Fichas de Analista, Editor y Revisor con entregas, encargos, registro e instrucciones.
- [x] Encargos manuales y rutina diaria con horario local, pausa y ejecución manual. El worker encadena Analista, Editor y Revisor y guarda sus aportaciones. Hay un proveedor simulado y un adaptador para OpenAI.
- [x] Edición, solicitud de cambios y aprobación de versiones de texto. La solicitud de cambios queda registrada para revisión.
- [x] Proyecto en Vercel con Production desde `main` y Preview desde `dev`. Comprobación documental en GitHub Actions y suites locales de pruebas unitarias, Playwright y PostgreSQL.

## Entornos

Última comprobación operativa el **2 de diciembre de 2026**.

| Entorno | Qué está disponible |
| --- | --- |
| [Production](https://oficina-murex.vercel.app) | Vercel publicó `main` en `f1a7396`. `/login` responde y el panel exige sesión. Supabase remoto tiene las cinco migraciones de esa versión, un espacio y tres agentes. Hay cero usuarios de Auth y cero operadores. |
| [Preview de `dev`](https://oficina-git-dev-ikerrios-3912s-projects.vercel.app) | Preview protegida por Vercel con Supabase local y datos ficticios. Se verificaron el inicio de sesión y los tres puestos tras renovar el túnel. Depende de Supabase y del túnel temporal de Cloudflare en el Mac. Si Cloudflare retira el túnel, hay que renovar la conexión de Preview y verificar el inicio de sesión otra vez. |
| [Localhost](http://127.0.0.1:3000) | La [guía de arranque](docs/GUIA-PERSONAS.md#desarrollo-local) explica cómo iniciar Supabase, la web y el worker de prueba. |

## Próximas tareas en orden

### 1. Abrir la oficina de producción al primer operador

- [ ] Acordar la identidad del primer operador, crear su acceso en Supabase Auth y asignarlo al espacio con rol `operator`. La cuenta debe acceder al plano desde el dominio de Production y ver los tres puestos con sus permisos.
- [ ] Documentar el alta y la recuperación de acceso. Comprobar que una cuenta sin membresía queda fuera de los datos del espacio.

### 2. Cerrar el alcance y preparar el entorno del piloto

- [ ] Acordar el alcance del piloto y sus criterios de aceptación en [PLAN.md](PLAN.md#alcance-y-entregas). La propuesta es un informe breve de fútbol con una jornada ficticia. El lote con tablas e imágenes es la alternativa si hace falta ese formato desde el primer día.
- [ ] Reunir ejemplos anonimizados de entregas y una jornada tipo. Acordar quién revisa, el canal privado de pruebas y sus horarios de publicación.
- [ ] Decidir cómo mantener una base de pruebas accesible de forma estable. La cuota gratuita de Supabase impidió crear el segundo proyecto en el último intento. La preview actual utiliza el túnel temporal como solución de pruebas.
- [ ] Elegir y validar un alojamiento continuo para el worker. Probar primero el simulador, el reinicio y la recuperación de encargos. Verificar que la cola avanza con el Mac apagado antes de habilitar una rutina real.
- [ ] Ampliar CI a tipado, build, unitarias, migraciones, permisos SQL y Playwright. Verificar el aislamiento entre espacios y ejecutar las integraciones con proveedores simulados.

### 3. Completar el recorrido hasta Telegram

- [ ] Hacer que la devolución al Editor produzca una nueva versión revisable. Conservar comentario, autor y versiones anteriores.
- [ ] Añadir destino, calendario y registro de intentos. Vincular aprobación, versión exacta, canal y hora local. Cubrir reprogramación, cancelación y cambios de hora.
- [ ] Integrar un bot en un canal privado de pruebas. Un encargo manual y otro de rutina deben generar una entrega aprobable desde el móvil. El worker debe enviar la versión autorizada a la hora indicada y guardar el `message_id` o un motivo de fallo visible.
- [ ] Verificar dobles aprobaciones, workers simultáneos, reinicios y envío con resultado incierto. El operador necesita poder conciliar el resultado antes de reenviar.

### 4. Preparar la operación en producción

- [ ] Probar la instalación desde cero y la actualización desde el esquema desplegado. Ensayar copias y restauración en un entorno separado. Incluir los adjuntos cuando se introduzca Storage.
- [ ] Completar una jornada de prueba con web, worker y Supabase. Verificar la revisión desde un móvil real, reintentos, reconexión y los permisos del operador y del lector. Registrar alertas de cola parada y de envíos pendientes de confirmación.
- [ ] Acordar el presupuesto de alojamiento, fuentes e IA. Con el simulador como referencia, medir consumo y coste y fijar límites cuando el piloto use un modelo.
- [ ] Promover a `main` las migraciones y la versión probadas. Separar credenciales y destinos por entorno. Arrancar con los envíos reales pausados, activar los canales de uno en uno y comprobar que el operador puede pausar, conciliar y reanudar. [Criterios de puesta en producción](PLAN.md#pruebas-y-puesta-en-producción)

### 5. Ampliar la jornada editorial y la supervisión

- [ ] Añadir lotes, adjuntos, tablas, imágenes, enlaces y plantillas por canal. Verificar cobertura y condiciones de uso de las fuentes antes de publicar cifras externas.
- [ ] Mostrar el trabajo del espacio en el plano y el panel móvil. El estado actual del plano sigue el encargo seleccionado. Añadir bandeja de aprobaciones, errores de despacho, antigüedad de sincronización y consumo cuando existan datos fiables.
- [ ] Incorporar la configuración de departamentos, agentes, miembros, rutinas y destinos desde la interfaz según los flujos que se confirmen. Valorar la instalación como PWA y la actualización en tiempo real cuando la supervisión móvil lo requiera.
- [ ] Confirmar el alcance de chat, voz, Redes, Soporte y Facturación antes de incorporarlos. Las integraciones con Kunfupay y KunfuApps se evalúan cuando exista un flujo concreto con entradas, permisos y resultados definidos.

## Cómo retomar y actualizar este archivo

1. Lee este archivo al empezar y localiza el trabajo en la [arquitectura](docs/ARQUITECTURA.md), la [guía para IA](docs/GUIA-IA.md) o la documentación del área.
2. Con cada cambio, mueve las tareas terminadas, revisa el siguiente paso y registra cualquier decisión, bloqueo o resultado que afecte al trabajo futuro. Para los despliegues, anota el entorno, el resultado y la fecha de comprobación. Mantén el detalle técnico en la documentación correspondiente.
3. Ejecuta `pnpm docs:sync` y `pnpm docs:check` antes de integrar. La instantánea inferior se genera a partir de los archivos versionables. Las tareas y las comprobaciones operativas se actualizan con evidencia humana o de las herramientas. GitHub Actions detecta una instantánea desfasada.

## Instantánea del repositorio

<!-- inventario:inicio -->

Este bloque se genera con `pnpm docs:sync`.

- Huella del repositorio `de0582d35aaf`.
- Migraciones de Supabase versionadas **6**.
- Última migración [20261201122657_editorial_routines.sql](supabase/migrations/20261201122657_editorial_routines.sql).

<!-- inventario:fin -->
