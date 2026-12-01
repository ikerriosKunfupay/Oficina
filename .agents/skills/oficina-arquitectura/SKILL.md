---
name: oficina-arquitectura
description: Organiza los cambios de Oficina según las responsabilidades de frontend, servidor web, worker y PostgreSQL. Úsala al diseñar un flujo, cambiar un contrato entre capas o mantener la documentación del proyecto.
---

# Arquitectura de Oficina

1. Empieza por la [guía para IA](../../../docs/GUIA-IA.md) y sigue sus enlaces al código y a las skills del área afectada. Consulta [Arquitectura](../../../docs/ARQUITECTURA.md) para ubicar la responsabilidad y [PLAN](../../../PLAN.md) para confirmar el alcance futuro.
2. Pon rutas y composición en `apps/web/app`, componentes y estilos en `apps/web/ui`, y acceso a sesión, lecturas y mutaciones en `apps/web/server`. Los formularios pueden invocar acciones de servidor. Las transiciones que deben ser atómicas y los permisos viven en PostgreSQL. El worker procesa pasos asíncronos y usa adaptadores para proveedores externos.
3. Si cambias un contrato, sigue el flujo desde su entrada hasta la persistencia y sus consumidores. Conserva el comportamiento de encargos existentes, los límites del espacio de trabajo y la idempotencia en operaciones reintentables. Extrae módulos compartidos cuando haya consumidores reales.
4. Actualiza la sección afectada de [Frontend y UI](../../../docs/FRONTEND.md) o [Backend](../../../docs/BACKEND.md) en la misma rama. Actualiza las guías cuando cambien un comando, una responsabilidad o el flujo que sigue el lector. Ejecuta `pnpm docs:sync` para regenerar el inventario y `pnpm docs:check` para verificarlo. Prueba el flujo con los datos ficticios del entorno local.
