# Flujo de trabajo de Oficina

- Usa `dev` como rama de integración y `main` como rama estable. La creación inicial de `dev` la hace el usuario.
- Crea las ramas de trabajo desde `dev` actualizada. Integra cada cambio probado en `dev` y pasa `dev` a `main` cuando toque publicar.
- Un hotfix puede hacerse en una rama que salga de `main` o directamente en `main`. Integra después `main` en `dev` para incorporar la corrección al trabajo en curso.
- Desarrolla y prueba Oficina en localhost sin depender de Docker. Valida primero cada flujo con datos de prueba. A medida que el flujo se concrete, prepara y versiona sus consultas y migraciones para PostgreSQL en Supabase.

## Arquitectura y documentación

- Empieza cada conversación o trabajo en Oficina leyendo [`todo.md`](todo.md). Antes de modificar el proyecto, lee también la [guía para IA](docs/GUIA-IA.md) y aplica [`oficina-arquitectura`](.agents/skills/oficina-arquitectura/SKILL.md) junto a las skills del área afectada.
- En cada cambio revisa [`todo.md`](todo.md). Actualiza las tareas, decisiones, bloqueos y verificaciones afectados junto con el cambio. Registra también los cambios de despliegue o configuración externa cuando alteren el estado operativo. Mantén las credenciales fuera del repositorio.
- Actualiza en la misma rama la documentación de [Frontend y UI](docs/FRONTEND.md) o [Backend](docs/BACKEND.md) si cambian comportamiento, contratos u operación. Ejecuta `pnpm docs:sync` y `pnpm docs:check` antes de integrar.
