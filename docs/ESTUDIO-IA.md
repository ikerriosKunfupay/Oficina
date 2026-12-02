# Estudio de modelos y consumo de IA

Precios oficiales consultados el **2 de diciembre de 2026**. El objetivo es que un canal con publicaciones frecuentes funcione con unos pocos euros al mes en llamadas a modelos. Las cifras estiman el consumo. La calidad en español y el coste por pieza utilizable se comprobarán con una prueba comparativa.

## Preferencias para retomar la elección

- **Ministral 3 3B** interesa como candidato económico para redactar textos breves en español.
- **GPT-6 Luna y Claude Haiku 5.5** son las referencias de texto que el operador quiere conservar en la comparación por su precio estimado y la confianza que le inspiran.
- **FLUX.1 Schnell** interesa por el coste de las ilustraciones puntuales. Las publicaciones pueden ser solo texto y las tarjetas pueden componerse con plantilla.

La elección y las pruebas de modelos se retoman después del primer envío desde el simulador a Mensajes guardados. Las tarifas, alternativas y escenarios de volumen quedan recogidos en este estudio.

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

## Texto para un canal que publica cada 20–30 minutos

Una publicación cada 30 minutos, durante las 24 horas y 30 días, equivale a **1.440 al mes**. Cada 20 minutos equivale a **2.160**. Para comparar, se presupuesta un encargo nuevo para cada publicación con **5.000 tokens de entrada y 1.500 tokens facturables de salida** en total, incluido el razonamiento cuando se cobra. El volumen real será menor si hay una ventana más corta o si parte del contenido se prepara con plantilla. La tabla usa tarifas estándar sin caché ni herramientas de pago.

| Modelo | USD por millón de tokens de entrada / salida | 1.440 piezas | 2.160 piezas | Encaje en Oficina |
| --- | ---: | ---: | ---: | --- |
| [Amazon Nova Micro, Bedrock Europa](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrock/current/eu-west-1/index.json) | 0,04 / 0,16 | 0,58 € | 0,87 € | Candidato de menor tarifa de esta tabla. El worker debe validar su respuesta contra el esquema porque la ficha de Nova Micro marca la salida JSON estricta como no soportada. |
| [Ministral 3 3B](https://docs.mistral.ai/inference/pricing) | 0,10 / 0,10 | 0,86 € | 1,29 € | Candidato económico con salida estructurada. Probar textos breves y formatos repetibles. |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 0,10 / 0,50 | 1,65 € | 2,48 € | Referencia con el adaptador y el esquema ya disponibles en el worker. |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | 0,10 / 0,50 | 1,65 € | 2,48 € | Alternativa de redacción a idéntica tarifa para entradas de hasta 100.000 tokens. |
| [GPT-OSS 20B en Groq](https://console.groq.com/docs/models) | 0,17 / 0,36 | 1,84 € | 2,75 € | Alternativa si muestra una ventaja en latencia o calidad. Groq es el proveedor de inferencia. |
| [DeepSeek Flash](https://api-docs.deepseek.com/quick_start/pricing/) | 0,15 / 0,60 en valle · 0,30 / 1,20 en punta | 2,18–4,36 € | 3,27–6,54 € | A esta mezcla, la tarifa sin caché es mayor que la de Luna. Medir caché real y el horario de generación antes de atribuir ahorro. |
| [Gemini 3.1 Flash-Lite](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) | 0,25 / 1,50 | 4,62 € | 6,93 € | Alternativa si el formato o el uso de entrada multimodal lo requiere. |
| [Grok 4.3](https://docs.grok.com/developers/pricing) | 1,25 / 2,50 | 13,20 € | 19,80 € | Tarifa superior para redacción rutinaria. Los identificadores anteriores de Grok Fast redirigen a Grok 4.3 con su tarifa. |

El cálculo multiplica los tokens de entrada y salida por sus tarifas y divide los dólares por **1,0907**, el cambio del BCE del 1 de diciembre de 2026. A modo de referencia, 30 y 300 encargos con Luna o Haiku salen por **0,03 €** y **0,34 €**. Los importes excluyen impuestos, comisiones, correcciones y reintentos. Hosting y licencias deportivas tienen presupuesto propio. [BCE](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html) · [Nova Micro](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-micro.html) · [Migración de Grok](https://docs.x.ai/developers/migration/may-15-retirement)

**Preparación por lotes.** Una publicación lista para enviar consume cero tokens. Con antelación, es posible preparar varias publicaciones juntas y programarlas por separado. La modalidad asíncrona Batch de Luna o Haiku cuesta **0,83–1,24 €/mes** con el volumen de la tabla y deja las piezas para otro turno de publicación. La ventana de Batch de OpenAI es de hasta 24 horas, así que los cambios de última hora necesitan generación inmediata o plantilla. Ministral tiene Batch al 50 % (**0,43–0,64 €**) y el catálogo de Bedrock publica tarifas Batch de Nova Micro al 50 % en la región consultada (**0,29–0,44 €**). Validar los plazos, los mínimos y la disponibilidad antes de usar esa modalidad. Si se reduce el contexto y la respuesta a 2.000 tokens de entrada y 500 de salida por post, Luna síncrono rondaría **0,59–0,89 €** al mismo volumen. El ahorro de acortar prompts se valida junto a la fidelidad al dato. [OpenAI Batch](https://developers.openai.com/api/docs/guides/batch) · [Claude Batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing) · [Mistral Batch](https://docs.mistral.ai/inference/batch-processing)

## Imágenes según la pieza

Las publicaciones pueden ser solo texto, llevar una tarjeta de plantilla o incorporar una ilustración generada. Una tarjeta de plantilla deja los nombres, horas, resultados y marca bajo control de Oficina y consume cero tokens de imagen. El porcentaje de ilustraciones generadas se elige con el editor. Estos ejemplos suman únicamente la salida de una imagen por pieza que la requiere.

| Modelo | USD por salida | 30 imágenes/mes | Imágenes en el 5 % de las publicaciones (72–108) |
| --- | ---: | ---: | ---: |
| [FLUX.1 Schnell en fal](https://fal.ai/models/fal-ai/flux/schnell) | 0,003 por megapíxel facturado | 0,08 € | 0,20–0,30 € |
| [Gemini 3.1 Flash Lite Image en Batch](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite-image) | 0,0168 por salida 1K | 0,46 € | 1,11–1,66 € |
| [Grok Imagine Image](https://docs.grok.com/developers/pricing) | 0,0200 por salida 1K | 0,55 € | 1,32–1,98 € |
| [Gemini 3.1 Flash Lite Image estándar](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite-image) | 0,0336 por salida 1K | 0,92 € | 2,22–3,33 € |

En fal se estima un megapíxel facturado por pieza. Las resoluciones mayores se redondean hacia arriba según su tarifa. Los proveedores pueden sumar referencias de entrada, ediciones o más salidas. Grok Imagine Image 2.0 parte de **0,04 USD** por imagen 1K en calidad baja. Probar el modelo económico con fondos e ilustraciones y componer los datos con plantilla.

Como ejemplo combinado, **Ministral 3 3B en tiempo real + 30 ilustraciones de un megapíxel con FLUX.1 Schnell** suma aproximadamente **0,94–1,37 €/mes** antes de reintentos. **Luna Batch + 30 ilustraciones con Grok Imagine Image** suma **1,38–1,79 €/mes**. La ventana real de actividad, el volumen de redacción y el porcentaje de imágenes todavía están por medir.

## Prueba comparativa antes de activar modelos

1. Preparar 20 encargos ficticios con resultado esperado y muestras anonimizadas del estilo del canal. Incluir ambigüedad entre equipos, zona horaria, aplazamientos, datos sin confirmar, duplicados, páginas incompletas, mensajes que desbordan una tarjeta y correcciones del operador.
2. Ejecutar la plantilla, Ministral 3 3B, GPT-6 Luna y Claude Haiku 5.5 con las mismas entradas y al menos una repetición. La plantilla cubre el texto rutinario si alcanza la calidad acordada. Nova Micro y DeepSeek quedan como alternativas de contraste. Para las piezas creativas, comparar FLUX.1 Schnell y Grok Imagine Image con cinco briefs de prueba. Confirmar disponibilidad, condiciones de tratamiento, región, retención y autenticación antes de usar datos reales.
3. Medir JSON válido, coincidencia de hechos y referencias, tono, claridad, porcentaje de textos utilizables con pocos cambios, latencia y coste mediano y percentil 95 por encargo. Medir el coste por pieza aprobable incluyendo regeneraciones. Para el piloto, exigir **cero hechos inventados y cero enlaces no autorizados** en el conjunto de prueba. Una salida inválida queda bloqueada y pasa a revisión.
4. Propuesta de tope inicial de **2 €/mes de IA por espacio**, pendiente de acordar con el operador. Reservar un máximo antes de llamar, sumar reintentos e imágenes y conciliar contra el dato devuelto por el proveedor. En el límite, generar con plantilla o dejar el paso pendiente para revisión, según la tarea.
5. Registrar por intento el proveedor, modelo y tarifa, tokens de entrada, caché, salida y razonamiento que reporte, imágenes, coste estimado y resultado. Evitar contar de nuevo los subtotales incluidos en la salida o entrada. Mostrar por agente, encargo y mes el coste estimado, los consumos desconocidos y el total facturado cuando se pueda conciliar.

Las llamadas de prueba siguen pendientes. El precio publicado permite elegir candidatos y la prueba mide cuántas piezas pasan revisión.
