---
name: oficina-frontend-ui
description: Diseña e implementa el mapa isométrico, el panel móvil y las pantallas de agentes, entregas, aprobaciones y calendario de Oficina.
---

# Frontend de Oficina

Lee [Frontend y UI](../../../docs/FRONTEND.md) para localizar la pantalla y [el plan de Oficina](../../../PLAN.md) para confirmar el alcance futuro.

- Usa una interfaz propia. Mantén el mapa como vista de situación en escritorio y ofrece una lista con las mismas acciones. En móvil prioriza la bandeja de aprobaciones, el chat por agente y el calendario.
- Implementa una escena 2.5D con CSS y HTML para el mapa inicial. Separa las coordenadas del plano de los estados que entrega el servidor. Mantén etiquetas y botones como elementos HTML accesibles y asigna una ruta estable a cada ficha.
- Comparte el modelo de lectura entre mapa, lista y móvil. Al reconectar, vuelve a consultar el servidor. Muestra cuándo se refrescaron los datos si se pierde la conexión.
- Cubre carga, vista vacía, fallo del proveedor, cambios concurrentes y rol de solo lectura. Asocia cada estado a texto e icono. Comprueba navegación con teclado, foco al abrir y cerrar paneles y ancho móvil real.
- En la revisión presenta la versión, el destino, la hora local y la vista previa del envío. Tras guardar una edición pide la aprobación de la versión nueva. Si una acción falla de forma incierta, consulta su estado antes de habilitar otro intento.
