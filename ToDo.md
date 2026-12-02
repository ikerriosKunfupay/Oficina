# ToDo

Oficina convierte un único encargo o una rutina en una entrega revisable. El objetivo del piloto es que un encargo de encuentros produzca texto, añada una tarjeta cuando proceda, pase revisión y llegue a los Mensajes guardados de Telegram del operador. El [plan de producto](PLAN.md) recoge los agentes, sus traspasos y el destino. El [estudio de IA](docs/ESTUDIO-IA.md) recoge tarifas, escenarios y la prueba pendiente.

## Qué está hecho en `dev`

- [x] Desarrollo en localhost con Supabase nativo, migraciones versionadas y datos ficticios.
- [x] Inicio de sesión, permisos por espacio con RLS y roles de operador y lector.
- [x] Plano isométrico, navegación móvil, selector de fecha y actividad. Fichas de Analista, Editor y Revisor con entregas, encargos, registro e instrucciones.
- [x] Encargos manuales y rutina diaria con horario local, pausa y ejecución manual. El worker encadena Analista, Editor y Revisor y guarda sus aportaciones. Hay un proveedor simulado y un adaptador para OpenAI.
- [x] Edición, solicitud de cambios y aprobación de versiones de texto. La solicitud de cambios queda registrada para revisión.
- [x] Modo de prueba automático para encargos nuevos y rutinas. El Revisor devuelve o aprueba la versión del Editor. El Publicador registra un único envío simulado de la versión aprobada.
- [x] Proyecto en Vercel con Production desde `main` y Preview desde `dev`. Comprobación documental en GitHub Actions y suites locales de pruebas unitarias, Playwright y PostgreSQL.

## Entornos

Última comprobación operativa el **2 de diciembre de 2026**.

| Entorno | Qué está disponible |
| --- | --- |
| [Production](https://oficina-murex.vercel.app) | Vercel publicó `main` en `f1a7396`. Supabase remoto tiene las cinco migraciones de esa versión, un espacio y tres agentes. Se verificó el inicio de sesión del primer operador, el acceso a Mesa editorial y la opción de crear encargos. |
| [Preview de `dev`](https://oficina-git-dev-ikerrios-3912s-projects.vercel.app) | Preview protegida por Vercel con Supabase local y datos ficticios. Se verificaron el inicio de sesión y los tres puestos tras renovar el túnel. Depende de Supabase y del túnel temporal de Cloudflare en el Mac. Si Cloudflare retira el túnel, hay que renovar la conexión de Preview y verificar el inicio de sesión otra vez. |
| [Localhost](http://127.0.0.1:3000) | La [guía de arranque](docs/GUIA-PERSONAS.md#desarrollo-local) explica cómo iniciar Supabase, la web y el worker de prueba. |

## Siguiente hito

Conectar el Publicador a la API de Telegram con una cuenta de prueba autorizada. El texto exacto que aprueba el Revisor debe aparecer una sola vez en Mensajes guardados. Oficina debe conservar el identificador de Telegram y mostrar el resultado de un envío confirmado o pendiente de conciliar. [Alcance del primer envío](PLAN.md#primer-envío-de-prueba)

- [x] Verificado el 2 de diciembre de 2026 con Playwright en escritorio y móvil. Un encargo ficticio recorre Analista, Editor y Revisor con el simulador. Se solicita una corrección, se guarda una nueva versión y la aprobación manual actual se conserva al recargar. [Prueba del recorrido](tests/e2e/first-delivery.spec.ts)
- [x] Verificado el flujo automático simulado en escritorio y móvil, la ejecución de una rutina y su ocurrencia programada. Con dos workers, la ocurrencia aprobó la versión 2 y registró una sola confirmación. Las pruebas SQL cubrieron el bloqueo incorrecto, la repetición y el aislamiento entre oficinas. Se comprobó el esquema desde cero y al actualizar una instancia local que ya tenía aprobaciones manuales.

## Próximas tareas en orden

### 1. Abrir la oficina de producción al primer operador

- [x] Crear la primera cuenta en Supabase Auth, asignarla a Mesa editorial con rol `operator` y verificar el inicio de sesión, los tres puestos y el acceso a la creación de encargos desde Production.
- [ ] Documentar el alta y la recuperación de acceso. Comprobar que una cuenta sin membresía queda fuera de los datos del espacio.

### 2. Cerrar el alcance y preparar el entorno del piloto

- [x] Documentar el diseño de los once puestos, las reuniones, los traspasos versionados y las fuentes de datos. Confirmar que Metrika trabaja con encuentros y que Guardados requiere autorización de usuario. [Agentes y fuentes](PLAN.md#agentes-de-la-oficina-ampliada)
- [x] Comparar tarifas oficiales de texto e imagen y dejar escenarios de consumo. [Estudio de IA](docs/ESTUDIO-IA.md)
- [ ] Acordar el piloto de fútbol con texto y tarjeta de plantilla opcional. Reunir ejemplos anonimizados y una jornada tipo. Fijar la cuenta de prueba de Guardados y el horario de la rutina.
- [ ] Acordar con el responsable de Metrika una interfaz autorizada de solo lectura y validar con una muestra la cobertura de la liga, los campos, el uso editorial permitido y la procedencia. Preparar el mismo contrato con datos ficticios.
- [ ] Confirmar la ventana de actividad, la cadencia del canal y la proporción de publicaciones que necesitan imágenes generadas. Se ha estimado el escenario de una publicación cada 20–30 minutos y se propone preparar lotes aprobables. [Escenarios de coste](docs/ESTUDIO-IA.md)
- [ ] Decidir cómo mantener una base de pruebas accesible de forma estable. La cuota gratuita de Supabase impidió crear el segundo proyecto en el último intento. La preview actual utiliza el túnel temporal como solución de pruebas.
- [ ] Elegir y validar un alojamiento continuo para el worker. Probar primero el simulador, el reinicio y la recuperación de encargos. Verificar que la cola avanza con el Mac apagado antes de habilitar una rutina real.
- [ ] Ampliar CI a tipado, build, unitarias, migraciones, permisos SQL y Playwright. Verificar el aislamiento entre espacios y ejecutar las integraciones con proveedores simulados.

### 3. Completar el recorrido hasta Mensajes guardados

- [x] Registrar la preferencia del operador por usar la API de Telegram con una sesión autorizada para enviar a Mensajes guardados. [Entrega en Telegram](PLAN.md#entrega-en-telegram)
- [x] Definir que un agente distinto del autor aprueba la versión para Guardados. El Revisor decide y el Publicador ejecuta el envío.
- [x] Probar con el simulador que el Revisor devuelve la primera versión con un motivo y aprueba la corrección. La versión anterior queda visible en el historial.
- [x] Registrar el primer despacho simulado del Publicador. La confirmación conserva agente, versión y referencia de prueba. Se verificó que una aprobación repetida no encola otro despacho.
- [ ] Implementar el adaptador de Telegram con el destino privado autorizado. Probar recepción, errores confirmados y conciliación de un resultado incierto con una cuenta de prueba.
- [ ] Ejecutar desde un prompt manual o programado la cadena Buscador → Redacción y Diseño → Revisor con datos ficticios, fuentes y traspasos visibles. Conservar comentario, autor y versiones cuando se devuelva una entrega. Cambiar a Metrika tras autorizar el conector.
- [ ] Añadir destino, calendario y registro de intentos. Vincular aprobación con versión exacta, destino y hora local. Cubrir reprogramación, cancelación y cambios de hora.
- [ ] Validar por API un mensaje de texto y uno con adjunto en Guardados, desde una cuenta de prueba. Comprobar que un envío programado y confirmado por Telegram sale con el Mac apagado. Para el piloto continuo, verificar que el worker remoto genera y entrega un encargo nuevo con el Mac apagado. Guardar identificadores, mostrar errores y comprobar revocación.
- [ ] Verificar dobles aprobaciones, workers simultáneos, reinicios y envío con resultado incierto. El operador puede conciliar el resultado antes de reenviar.

### 4. Preparar la operación en producción

- [ ] Probar la instalación desde cero y la actualización desde el esquema desplegado. Ensayar copias y restauración en un entorno separado. Incluir los adjuntos cuando se introduzca Storage.
- [ ] Completar una jornada de prueba con web, worker y Supabase. Verificar la revisión desde un móvil real, reintentos, reconexión y permisos. Mostrar alertas de cola parada, presupuesto y envíos pendientes de confirmar.
- [ ] Confirmar por separado coste de alojamiento y licencias. Registrar tokens, imágenes y costes por intento, agente y mes, con tope y conciliación del presupuesto de IA.
- [ ] Promover a `main` las migraciones y la versión probadas. Separar credenciales y destinos por entorno. Arrancar con los envíos pausados y comprobar que el operador puede pausar, conciliar y reanudar. [Criterios de puesta en producción](PLAN.md#pruebas-y-puesta-en-producción)

### 5. Ampliar la jornada editorial y la supervisión

- [ ] Añadir lotes y formatos por canal. Probar el bot con un canal privado antes de habilitar publicaciones. La aprobación del canal y la entrega a Guardados son operaciones propias.
- [ ] Incorporar al coordinador y al supervisor. Mostrar movimientos y traspasos en el plano, recados de cada agente, reuniones con acuerdos y responsables, alertas y coste por agente y jornada.
- [ ] Incorporar Inspiración y su ayudante. Monitorizar nuevas referencias autorizadas, agrupar y deduplicar. Comprobar condiciones y permisos antes de considerar cualquier ingestión desde canales de Telegram.
- [ ] Validar el acceso de Kunfupay para crear enlaces idempotentes a productos autorizados y acordar una fuente de ventas agregadas. Medir ventas por producto y periodo y usar el ranking para propuestas editoriales de productos similares.
- [ ] Incorporar la configuración de departamentos, agentes, miembros, rutinas y destinos desde la interfaz según los flujos que se confirmen. Valorar la instalación como PWA y la actualización en tiempo real cuando la supervisión móvil lo requiera.
- [ ] Confirmar el alcance de chat, voz, Redes, Soporte y Facturación antes de incorporarlos.

## Selección de IA aplazada

- [ ] Retomar tras el primer envío real de datos ficticios a Guardados. Comparar plantilla, Ministral 3 3B, GPT-6 Luna y Claude Haiku 5.5 en los casos del estudio. Para ilustraciones puntuales, evaluar FLUX.1 Schnell. Medir exactitud, estilo, tiempo y coste por pieza aprobable, y confirmar el tope antes de activar modelos de pago. [Preferencias y estudio de IA](docs/ESTUDIO-IA.md#preferencias-para-retomar-la-elección)

## Cómo retomar y actualizar este archivo

1. Lee este archivo al empezar y localiza el trabajo en la [arquitectura](docs/ARQUITECTURA.md), la [guía para IA](docs/GUIA-IA.md) o la documentación del área.
2. Con cada cambio, mueve las tareas terminadas, revisa el siguiente paso y registra cualquier decisión, bloqueo o resultado que afecte al trabajo futuro. Para los despliegues, anota el entorno, el resultado y la fecha de comprobación. Mantén el detalle técnico en la documentación correspondiente.
3. Ejecuta `pnpm docs:sync` y `pnpm docs:check` antes de integrar. La instantánea inferior se genera a partir de los archivos versionables. Las tareas y las comprobaciones operativas se actualizan con evidencia humana o de las herramientas. GitHub Actions detecta una instantánea desfasada.

## Instantánea del repositorio

<!-- inventario:inicio -->

Este bloque se genera con `pnpm docs:sync`.

- Huella del repositorio `d5354d14dced`.
- Migraciones de Supabase versionadas **7**.
- Última migración [20261202115130_automated_saved_messages.sql](supabase/migrations/20261202115130_automated_saved_messages.sql).

<!-- inventario:fin -->
