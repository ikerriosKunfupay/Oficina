# Arquitectura de Oficina

Oficina convierte un encargo en una entrega editorial. El Analista prepara el material, el Editor redacta y el Revisor comprueba el borrador. En el recorrido automático de prueba, el Revisor decide y el Publicador registra un envío simulado. PostgreSQL conserva el encargo, las aportaciones y el historial de versiones. [PLAN.md](../PLAN.md) recoge la visión y las funciones pendientes.

## Mapa del repositorio

| Ruta | Responsabilidad |
| --- | --- |
| [`apps/web/app/`](../apps/web/app) | Rutas de Next.js, sesión inicial y composición de pantallas. |
| [`apps/web/ui/`](../apps/web/ui) | Componentes React, formularios, plano isométrico y CSS. |
| [`apps/web/server/`](../apps/web/server) | Sesión, consultas del panel, acciones de servidor y tipos de PostgreSQL. |
| [`apps/web/lib/`](../apps/web/lib) | Funciones puras que usa la web, como fechas, URLs y estados. |
| [`apps/worker/`](../apps/worker) | Consumo de la cola, ejecución de los pasos y despacho simulado de versiones aprobadas. |
| [`supabase/`](../supabase) | Configuración local, esquema versionado, permisos, cola y datos ficticios. |
| [`scripts/`](../scripts) y [`tests/`](../tests) | Herramientas de arranque y mantenimiento, pruebas unitarias y de navegador. |

```mermaid
flowchart LR
    U["Operador"] --> UI["Rutas y componentes web"]
    UI --> S["Servidor web · sesión, lecturas y acciones"]
    S --> DB["PostgreSQL · datos, permisos y cola"]
    W -->|Consulta de rutinas vencidas| DB
    DB --> W["Worker · Analista, Editor, Revisor y Publicador"]
    W --> IA["Proveedor simulado u OpenAI"]
    W --> DB
```

## Límites entre partes

- Los formularios invocan acciones de servidor. Los componentes presentan lo que devuelve el servidor y muestran estados de carga, error y acceso de lectura.
- Las consultas de la web conservan el contexto del usuario. PostgreSQL aplica la pertenencia al espacio de trabajo, las reglas de escritura y las transiciones atómicas. El worker usa su propia credencial de servidor.
- Cada paso consume la aportación anterior y conserva su resultado. El modo manual presenta un borrador al operador. En el modo automático simulado, el Revisor aprueba o devuelve la versión redactada por el Editor.
- El nombre del puesto identifica al agente en el flujo. El mote es opcional y tiene efecto en la presentación.

## Estado actual

El producto incluye inicio de sesión, plano y panel móvil, motes, historial por fecha, una rutina editorial diaria y revisión por versiones. Los encargos manuales y de rutina pueden usar aprobación entre agentes y despacho simulado. La web consulta periódicamente cuando hay trabajo pendiente o una rutina activa. El entorno de desarrollo arranca con Supabase nativo. El envío real a Telegram es el siguiente hito de la integración.

| Si necesitas… | Abre |
| --- | --- |
| Cambiar una pantalla o entender la navegación | [Frontend y UI](FRONTEND.md) |
| Tocar una consulta, un permiso o la ejecución | [Backend](BACKEND.md) |
| Preparar una tarea de desarrollo con IA | [Guía para IA](GUIA-IA.md) |
| Usar Oficina o colaborar en el repositorio | [Guía para personas](GUIA-PERSONAS.md) |
