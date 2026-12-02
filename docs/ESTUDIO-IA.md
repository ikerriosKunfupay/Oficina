# Estudio de modelos y consumo de IA

Precios oficiales consultados el **2 de diciembre de 2026**. El objetivo es que un flujo editorial diario funcione con unos pocos euros al mes en llamadas a modelos. Las cifras siguientes estiman el consumo a partir de tarifas publicadas. El coste real y la calidad en español se comprobarán con una prueba comparativa.

## Qué delegar a un modelo

| Trabajo | Diseño para el piloto |
| --- | --- |
| Entender el encargo | Formulario, identificadores conocidos y configuración fija para la rutina. Usar un modelo con salida estructurada si hay un prompt manual que necesita extraer deporte, competición y fecha. Pedir aclaración cuando haya varias interpretaciones. |
| Buscar, verificar y ordenar encuentros | Consultar la fuente autorizada por competición y fecha. Resolver identificadores, horas y duplicados en código. Entregar a Redacción una lista acotada de partidos con sus referencias. |
| Redactar | Usar una plantilla como referencia de coste y calidad. Una llamada breve transforma los datos verificados en texto en español para el canal. El worker comprueba que las referencias de los partidos y sus datos coinciden con la entrada. |
| Inspiración y revisión de estilo | Clasificar y agrupar por lotes solo cuando haya ejemplos nuevos permitidos. Usar reglas para duplicados y comprobaciones obligatorias. Una revisión de estilo por modelo se justifica si mejora el resultado en la prueba. |
| Diseñar | Renderizar las tarjetas de encuentros a partir de una plantilla con texto, cifras y recursos propios o licenciados. Evaluar un modelo de imagen por separado para fondos e ilustraciones creativas. |
| Reuniones, alertas, pagos y envíos | Resumir el estado con los eventos de Oficina. Calcular ventas, coordinar pasos, crear enlaces, conciliar reintentos y entregar en Telegram mediante código y permisos explícitos. |

El worker de `dev` ya tiene un simulador, un adaptador OpenAI Responses que valida un JSON de entrega, un límite de salida por llamada y registro de tokens de entrada y salida cuando el proveedor los devuelve. El piloto mediría una o dos llamadas de texto por encargo típico en lugar de presupuestar una llamada por cada puesto. Las reuniones rutinarias se preparan a partir de eventos persistidos.

## Tarifas de texto y escenarios

La entrada es lo enviado al modelo y la salida incluye los tokens facturables de razonamiento cuando el proveedor los cobra. Cada encargo presupone **5.000 tokens de entrada y 1.500 de salida en total**, sumados entre sus llamadas. El caso diario son **30 encargos al mes** y la prueba de volumen son **300**. Las cifras usan tarifas estándar, sin descuentos, caché ni herramientas de búsqueda de pago.

| Modelo | USD por millón de tokens de entrada / salida | 30 encargos, USD | 300 encargos, USD | Qué probar |
| --- | ---: | ---: | ---: | --- |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 0,10 / 0,50 | 0,0375 | 0,375 | Ya encaja en el adaptador de Responses con salida estructurada. Comparar razonamiento desactivado y bajo solo si mejora los casos difíciles. |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 0,10 / 0,50 | 0,0375 | 0,375 | Misma tarifa para entradas de hasta 100.000 tokens. Comparar tono y fidelidad con un adaptador de prueba. |
| [DeepSeek Flash](https://api-docs.deepseek.com/quick_start/pricing/) | 0,15 / 0,60 en valle · 0,30 / 1,20 en punta | 0,0495–0,099 | 0,495–0,99 | Probar si justifica otra integración. La tarifa sin caché depende de la hora y el modo de razonamiento se puede configurar. |
| [Gemini 3.1 Flash-Lite](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) | 0,25 / 1,50 | 0,105 | 1,05 | Alternativa de extracción y redacción si aporta calidad al comparar con la misma entrada. |

Usando el cambio de referencia de **1 EUR = 1,0907 USD** del 1 de diciembre de 2026, 300 encargos con Luna o Haiku rondarían **0,34 €/mes de texto**, antes de impuestos, comisiones y reintentos. A 30 encargos son **0,03 €** redondeados. Estos importes dependen del volumen, los tokens facturables y el precio vigente. Vercel, Supabase, el alojamiento del worker y las licencias o cuotas de datos deportivos van en el presupuesto de operación. [Tipo de cambio del BCE](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html)

**Imágenes.** Una tarjeta de plantilla consume cero tokens de imagen. Gemini 3.1 Flash Lite Image sirve de referencia para arte creativo a **0,0336 USD** por salida de aproximadamente 1K. Treinta imágenes sumarían **1,01 USD** y trescientas **10,08 USD** solo en imagen de salida, antes de entradas, otras salidas y regeneraciones. La cantidad de imágenes generadas pesa más en estos escenarios que la redacción. [Precios de Gemini para imágenes](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite-image)

### Cadencia del canal

Para una publicación cada **20–30 minutos** durante las 24 horas, la tabla estima el coste de generar un encargo nuevo por envío. Se mantienen los 30 días, los tokens por encargo y el cambio a euros del escenario anterior.

| Cadencia | Publicaciones por día | Publicaciones al mes | Texto al mes |
| --- | ---: | ---: | ---: |
| Cada 30 minutos | 48 | 1.440 | 1,65 € |
| Cada 20 minutos | 72 | 2.160 | 2,48 € |

Con una imagen generada por publicación, el mismo volumen añade **44–67 € al mes** solo en salida de imagen a la tarifa de referencia. La cadencia de publicación puede ser independiente de la redacción. Preparar lotes aprobables, usar tarjetas de plantilla y consumir IA al crear o cambiar contenido mantiene el coste ligado al trabajo editorial. Enviar una pieza ya preparada consume cero tokens de IA. La ventana de actividad y el volumen real de redacción quedan por confirmar.

## Prueba comparativa antes de activar modelos

1. Preparar 20 encargos ficticios con resultado esperado y muestras anonimizadas del estilo del canal. Incluir ambigüedad entre equipos, zona horaria, aplazamientos, datos sin confirmar, duplicados, páginas incompletas, mensajes que desbordan una tarjeta y correcciones del operador.
2. Ejecutar la plantilla, GPT-6 Luna y Claude Haiku 5.5 con las mismas entradas y al menos una repetición. Usar datos ficticios para comparar. Probar DeepSeek o Gemini si los primeros candidatos dejan una carencia concreta. Confirmar disponibilidad, condiciones de tratamiento de datos, región, retención y autenticación antes de usar datos reales de cada fuente.
3. Medir JSON válido, coincidencia de hechos y referencias, tono, claridad, porcentaje de textos utilizables con pocos cambios, latencia y coste mediano y percentil 95 por encargo. Para el piloto, exigir **cero hechos inventados y cero enlaces no autorizados** en el conjunto de prueba. Una salida inválida queda bloqueada y pasa a revisión. Si la plantilla ya alcanza la calidad acordada, puede quedarse en ese paso.
4. Propuesta de tope inicial de **2 €/mes de IA por espacio**, pendiente de acordar con el operador. Reservar un máximo antes de llamar, sumar reintentos e imágenes y conciliar contra el dato devuelto por el proveedor. En el límite, generar con plantilla o dejar el paso pendiente para revisión, según la tarea.
5. Registrar por intento el proveedor, modelo y tarifa, tokens de entrada, caché, salida y razonamiento que reporte, imágenes, coste estimado y resultado. Evitar contar de nuevo los subtotales incluidos en la salida o entrada. Mostrar por agente, encargo y mes el coste estimado, los consumos desconocidos y el total facturado cuando se pueda conciliar.

La primera comparación prioriza **plantilla, Luna y Haiku**. Luna reutiliza el adaptador disponible en Oficina y Haiku ofrece el mismo precio publicado en estos tamaños. La selección final depende de las muestras y el uso real. Las llamadas a modelos para esta comparación siguen pendientes.
