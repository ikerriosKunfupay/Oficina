# Oficina

Oficina de agentes con plano isométrico. El Analista, el Editor y el Revisor se pasan el encargo automáticamente. PostgreSQL guarda sus aportaciones y el historial de revisión de cada entrega.

| Si quieres… | Empieza aquí |
| --- | --- |
| Retomar el trabajo y saber qué sigue | [Estado y tareas](ToDo.md) |
| Usar Oficina, arrancar el proyecto o colaborar | [Guía para personas](docs/GUIA-PERSONAS.md) |
| Entender cómo encajan la web, el worker y la base | [Arquitectura](docs/ARQUITECTURA.md) |
| Trabajar en pantallas, plano, estilos o accesibilidad | [Frontend y UI](docs/FRONTEND.md) |
| Trabajar en consultas, permisos, cola o ejecución | [Backend](docs/BACKEND.md) |
| Dar contexto a un agente que va a modificar el proyecto | [Guía para IA](docs/GUIA-IA.md) |
| Consultar el alcance y las próximas fases | [Plan del proyecto](PLAN.md) |

`pnpm docs:sync` actualiza los inventarios técnicos y la instantánea de `ToDo.md`. GitHub Actions los comprueba en las pull requests y en los cambios de `dev` y `main`.
