# Frontend y UI

La interfaz está en Next.js y React. Usa CSS y un lienzo para dibujar el plano. Los puestos del mapa son enlaces HTML accesibles que abren la ficha de cada agente.

## Dónde cambiar cada cosa

| Área | Código |
| --- | --- |
| Composición del panel y rutas | [Pantalla de Oficina](../apps/web/app/page.tsx) y [acceso](../apps/web/app/login/page.tsx). |
| Plano y posiciones | [Componente del plano](../apps/web/ui/office-floor.tsx), [geometría](../apps/web/ui/floor-plan.ts) y [estilos del plano](../apps/web/ui/office-floor.css). |
| Navegación móvil y diseño general | [Estilos del panel](../apps/web/ui/office-shell.css) y [estilos globales](../apps/web/ui/globals.css). |
| Fecha, actividad y actualización | [Barra superior](../apps/web/ui/office-topbar.tsx), [actividad](../apps/web/ui/office-activity.tsx), [refresco](../apps/web/ui/task-refresh.tsx) y [funciones de fecha](../apps/web/lib/office-day.ts). |
| Encargos, motes y revisión | [Nuevo encargo](../apps/web/ui/task-form.tsx), [motes](../apps/web/ui/agent-nickname.tsx) y [controles de revisión](../apps/web/ui/review-controls.tsx). |
| Rutina diaria | [Panel de rutina](../apps/web/ui/office-routine.tsx) con hora, plantilla, pausa, ejecución manual y enlace al encargo de la fecha. |

## Comportamiento que hay que conservar

- La fecha filtra encargos y aportaciones según la zona horaria del espacio, también en días con cambio de hora. La URL conserva fecha, agente y encargo al navegar.
- El mapa, la lista y el flujo muestran los estados que devuelve el servidor. El mote aparece junto al puesto. El formulario puede asignarlo o quitarlo.
- La entrega muestra la versión más reciente y su historial. Si otra persona cambia la entrega mientras se revisa, el formulario pide cargar la versión actual.
- El panel ofrece estados de lectura, vacío, fallo y trabajo pendiente. En móvil, la navegación baja a Plano, Agentes, Entregas o Actividad.
- El historial etiqueta los encargos de rutina como programados o manuales. Una rutina activa del día actual refresca el panel para que aparezca el encargo generado por el worker.

Verifica el cambio con teclado y en móvil. [Pruebas de navegador](../tests/e2e/first-delivery.spec.ts) cubre el flujo editorial, la fecha, los motes y el acceso de lectura. [Guía para personas](GUIA-PERSONAS.md) recoge los comandos.

## Inventario del código

<!-- inventario:inicio -->

Este bloque se genera con `pnpm docs:sync`.

Huella del código `08f4969dfac4`

- [`apps/web/app/error.tsx`](../apps/web/app/error.tsx)
- [`apps/web/app/layout.tsx`](../apps/web/app/layout.tsx)
- [`apps/web/app/login/page.tsx`](../apps/web/app/login/page.tsx)
- [`apps/web/app/page.tsx`](../apps/web/app/page.tsx)
- [`apps/web/lib/office-day.ts`](../apps/web/lib/office-day.ts)
- [`apps/web/lib/tasks.ts`](../apps/web/lib/tasks.ts)
- [`apps/web/next.config.ts`](../apps/web/next.config.ts)
- [`apps/web/package.json`](../apps/web/package.json)
- [`apps/web/ui/agent-nickname.tsx`](../apps/web/ui/agent-nickname.tsx)
- [`apps/web/ui/floor-plan.ts`](../apps/web/ui/floor-plan.ts)
- [`apps/web/ui/globals.css`](../apps/web/ui/globals.css)
- [`apps/web/ui/login-form.tsx`](../apps/web/ui/login-form.tsx)
- [`apps/web/ui/office-activity.tsx`](../apps/web/ui/office-activity.tsx)
- [`apps/web/ui/office-floor.css`](../apps/web/ui/office-floor.css)
- [`apps/web/ui/office-floor.tsx`](../apps/web/ui/office-floor.tsx)
- [`apps/web/ui/office-routine.tsx`](../apps/web/ui/office-routine.tsx)
- [`apps/web/ui/office-shell.css`](../apps/web/ui/office-shell.css)
- [`apps/web/ui/office-topbar.tsx`](../apps/web/ui/office-topbar.tsx)
- [`apps/web/ui/review-controls.tsx`](../apps/web/ui/review-controls.tsx)
- [`apps/web/ui/task-form.tsx`](../apps/web/ui/task-form.tsx)
- [`apps/web/ui/task-refresh.tsx`](../apps/web/ui/task-refresh.tsx)

<!-- inventario:fin -->
