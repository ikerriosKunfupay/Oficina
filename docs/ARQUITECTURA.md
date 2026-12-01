# Arquitectura de Oficina

Oficina convierte un encargo en una entrega editorial. El Analista prepara el material, el Editor redacta y el Revisor devuelve un borrador para revisión humana. PostgreSQL conserva el encargo, las aportaciones y el historial de versiones. [PLAN.md](../PLAN.md) recoge la visión y las funciones pendientes.

## Mapa del repositorio

| Ruta | Responsabilidad |
| --- | --- |
| [`apps/web/app/`](../apps/web/app) | Rutas de Next.js, sesión inicial y composición de pantallas. |
| [`apps/web/ui/`](../apps/web/ui) | Componentes React, formularios, plano isométrico y CSS. |
| [`apps/web/server/`](../apps/web/server) | Sesión, consultas del panel, acciones de servidor y tipos de PostgreSQL. |
| [`apps/web/lib/`](../apps/web/lib) | Funciones puras que usa la web, como fechas, URLs y estados. |
| [`apps/worker/`](../apps/worker) | Consumo de la cola y ejecución de pasos con un proveedor de IA. |
| [`supabase/`](../supabase) | Configuración local, esquema versionado, permisos, cola y datos ficticios. |
| [`scripts/`](../scripts) y [`tests/`](../tests) | Herramientas de arranque y mantenimiento, pruebas unitarias y de navegador. |

```mermaid
flowchart LR
    U["Operador"] --> UI["Rutas y componentes web"]
    UI --> S["Servidor web · sesión, lecturas y acciones"]
    S --> DB["PostgreSQL · datos, permisos y cola"]
    W -->|Consulta de rutinas vencidas| DB
    DB --> W["Worker · Analista, Editor y Revisor"]
    W --> IA["Proveedor simulado u OpenAI"]
    W --> DB
```

## Límites entre partes

- Los formularios invocan acciones de servidor. Los componentes presentan lo que devuelve el servidor y muestran estados de carga, error y acceso de lectura.
- Las consultas de la web conservan el contexto del usuario. PostgreSQL aplica la pertenencia al espacio de trabajo, las reglas de escritura y las transiciones atómicas. El worker usa su propia credencial de servidor.
- Cada paso consume la aportación anterior y conserva su resultado. El Revisor es un agente del flujo. La decisión editorial la toma una persona.
- El nombre del puesto identifica al agente en el flujo. El mote es opcional y tiene efecto en la presentación.

## Estado actual

El producto incluye inicio de sesión, plano y panel móvil, motes, historial por fecha, una rutina editorial diaria, traspaso entre los tres agentes y revisión humana por versiones. La web consulta periódicamente cuando la rutina está activa el día actual o hay trabajo en curso. El entorno de desarrollo arranca con Supabase nativo. La devolución automatizada al Editor y la publicación en Telegram siguen pendientes.

| Si necesitas… | Abre |
| --- | --- |
| Cambiar una pantalla o entender la navegación | [Frontend y UI](FRONTEND.md) |
| Tocar una consulta, un permiso o la ejecución | [Backend](BACKEND.md) |
| Preparar una tarea de desarrollo con IA | [Guía para IA](GUIA-IA.md) |
| Usar Oficina o colaborar en el repositorio | [Guía para personas](GUIA-PERSONAS.md) |
