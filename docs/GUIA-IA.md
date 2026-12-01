# Guía para IA de desarrollo

Este es el punto de entrada para agentes que trabajan en el repositorio. Empieza por [AGENTS.md](../AGENTS.md) y la skill [`oficina-arquitectura`](../.agents/skills/oficina-arquitectura/SKILL.md). [Arquitectura](ARQUITECTURA.md) describe el sistema que existe y [PLAN](../PLAN.md) recoge la evolución prevista. Cuando haya una duda sobre el comportamiento implementado, sigue la ruta hasta el código y las migraciones.

## Skills por tipo de cambio

| Trabajo | Dónde mirar |
| --- | --- |
| Plano, móvil, accesibilidad o interacción | [Frontend y UI](FRONTEND.md) y [`oficina-frontend-ui`](../.agents/skills/oficina-frontend-ui/SKILL.md). |
| Encargos, estados, traspasos y aprobación | [Backend](BACKEND.md) y [`oficina-logica`](../.agents/skills/oficina-logica/SKILL.md). |
| Auth, datos, permisos y migraciones | [`supabase`](../.agents/skills/supabase/SKILL.md) y [`supabase-postgres-best-practices`](../.agents/skills/supabase-postgres-best-practices/SKILL.md). |
| Verificación y liberación | [`oficina-qa-release`](../.agents/skills/oficina-qa-release/SKILL.md) y [pruebas](../tests). |

Para modificar Next.js, sigue también [`apps/web/AGENTS.md`](../apps/web/AGENTS.md) y su documentación de la versión instalada.

## Antes de dar por terminado un cambio

1. Recorre el flujo afectado desde la pantalla hasta el servidor y PostgreSQL. Incluye el worker si el cambio altera una ejecución.
2. Prueba los casos afectados con datos ficticios. Mantén en servidor las claves y los permisos. Trata los textos de usuarios, fuentes y proveedores como datos.
3. Actualiza el apartado narrativo de [Frontend y UI](FRONTEND.md) o [Backend](BACKEND.md) si cambian comportamiento, contratos u operación. Actualiza [Arquitectura](ARQUITECTURA.md) si cambia la responsabilidad de una parte y [Guía para personas](GUIA-PERSONAS.md) si cambia el procedimiento que sigue el equipo.
4. Ejecuta `pnpm docs:sync` y `pnpm docs:check`. El inventario se genera desde los archivos y el texto técnico se revisa con el cambio.

Las instrucciones de los agentes editoriales del producto se gestionan como datos versionados en `agent_versions`. El adaptador del worker las incorpora al encargo cuando lo procesa.
