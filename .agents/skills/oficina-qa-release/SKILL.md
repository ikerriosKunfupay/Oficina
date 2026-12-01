---
name: oficina-qa-release
description: Verifica flujos de Oficina y prepara despliegues de web, worker y PostgreSQL. Úsala al probar permisos, reintentos, publicaciones programadas, migraciones y restauración.
---

# Pruebas y despliegue de Oficina

Usa [la guía para personas](../../../docs/GUIA-PERSONAS.md) para arrancar y probar el flujo actual y [el plan de Oficina](../../../PLAN.md) para los escenarios previstos.

- Ejecuta el flujo que toca el cambio en Supabase local con datos ficticios. Usa un proveedor IA simulado y un emisor Telegram simulado en CI. Reserva el bot real para el canal privado de pruebas del entorno correspondiente.
- Para un cambio en el envío, comprueba doble aprobación, consumidores simultáneos, expiración del bloqueo, reinicio del worker, error confirmado y respuesta externa incierta. Comprueba que cada estado conserva un motivo visible y una acción operativa.
- Para un cambio de autorización, prueba dos organizaciones y cada permiso afectado contra API, Postgres y acceso a adjuntos o Realtime cuando corresponda.
- Para un cambio de esquema, reproduce las migraciones desde cero y desde el estado previo. Prepara cambios compatibles con la versión anterior de web y worker cuando puedan coexistir durante el despliegue.
- Antes de habilitar un destino de producción, comprueba la pausa de envíos, una publicación en el canal de pruebas, su trazabilidad y la restauración de los datos afectados. Separa credenciales y destinos por entorno.
