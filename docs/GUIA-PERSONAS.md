# Guía para personas

Oficina es un panel donde puedes encargar un borrador, seguir el trabajo de tres agentes y decidir qué versión queda aprobada.

## Probar el recorrido

1. Abre [localhost:3000](http://localhost:3000) y selecciona **Entrar con cuenta de prueba**.
2. En **Nuevo encargo**, elige **Usar ejemplo** y pulsa **Crear encargo**.
3. Selecciona un puesto en el plano para ver su **Aportación**. Analista, Editor y Revisor se pasan el encargo automáticamente. **Poner mote** personaliza cómo se muestra el agente.
4. En **Entrega** puedes editar el texto, pedir cambios o aprobar la versión actual. Cada edición crea otra versión. **Versiones anteriores** conserva el historial.
5. Usa el selector de fecha para consultar actividad de otro día. En móvil puedes ir a Plano, Agentes, Entregas o Actividad desde la barra inferior.

Para probar el recorrido automático, marca **Revisión y envío automáticos (simulados)** antes de crear el encargo. El Revisor devuelve el primer texto al Editor para añadir la fuente y después aprueba la versión corregida. En **Entrega** aparecen la decisión, el motivo de la devolución en el historial y la referencia de envío simulado a Guardados.

## Consultar la ficha de un agente

Selecciona el puesto en el plano o en **Departamentos** y pulsa **Ver ficha**. **Entregas** muestra qué recibió y qué entregó el agente. **Encargos** lista los trabajos en los que participó. **Registro** detalla la ejecución y **Instrucciones** permite consultar cada versión. Pulsa **Volver al plano** para regresar al encargo que tenías abierto.

## Probar una rutina

1. En **Rutina editorial**, fija **Hora diaria** para un minuto próximo en la zona que indica el panel.
2. Escribe el **Encargo habitual**, marca **Activar rutina** y pulsa **Guardar rutina**.
3. Deja en marcha la web y el worker. El encargo aparece como **Rutina programada** en **Encargos recientes**. Abre **Ver encargo de la fecha** para seguir las aportaciones hasta **Para revisar**.
4. Quita la marca de **Activar rutina** y guarda para parar las próximas ejecuciones. **Ejecutar ahora** prueba el mismo encargo habitual aunque la rutina esté en pausa.

Puedes guardar **Revisión y envío automáticos (simulados)** en la rutina para que los encargos que cree sigan el mismo recorrido sin intervención.

En localhost, el worker debe estar en marcha para que el encargo aparezca a la hora prevista. Si vuelve a arrancar más tarde el mismo día, puede recoger una ocurrencia pendiente de ese día.

## Desarrollo local

Oficina arranca en localhost con Supabase nativo. Necesitas Node 22.18 o posterior, pnpm 9.15.9 y un sistema compatible con el runtime nativo, como macOS 14 o posterior con Apple silicon o Linux compatible. El repositorio instala su propia versión de la CLI. [Requisitos del runtime nativo de Supabase](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes)

Instala y arranca desde la raíz.

```bash
pnpm install --frozen-lockfile
pnpm local:start
pnpm dev
```

En el primer arranque, la CLI descarga los binarios de Supabase, aplica las migraciones y carga las oficinas ficticias. `pnpm local:start` configura las dos aplicaciones con los puertos locales que asigna Supabase. `pnpm dev` arranca la web y el worker.

Para apagar Oficina, termina `pnpm dev` con Ctrl+C y ejecuta `pnpm local:stop`. La base de datos se conserva al volver a arrancar en la misma rama. Cada rama tiene su propia instancia local.

El worker usa un proveedor simulado por defecto. Para una prueba con OpenAI y datos ficticios, define `OFICINA_AI_PROVIDER=openai`, `OPENAI_API_KEY` y `OPENAI_MODEL` en `apps/worker/.env.openai` y reinicia el worker. Los archivos `.env.*` con credenciales quedan fuera de GitHub.

Si aparece «Falta la configuración de Supabase», ejecuta `pnpm local:start` antes de `pnpm dev`. Puedes regenerar la configuración de una instancia en marcha con `pnpm local:configure`.

## Colaborar y verificar

Crea tu rama desde `dev`, integra el cambio probado en `dev` y pasa a `main` cuando toque publicar. Si corriges un hotfix en `main`, sincroniza después `dev`. Actualiza la página técnica correspondiente en la misma entrega.

```bash
pnpm typecheck
node --test apps/worker/draft-provider.test.mjs tests/unit/office-day.test.mjs
pnpm build
pnpm docs:sync
pnpm docs:check
```

Con la web, el worker y Supabase abiertos, instala Chromium con `pnpm exec playwright install chromium` y ejecuta `pnpm test:e2e`. Si ya tienes Google Chrome, puedes usar `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome pnpm test:e2e`.

## Consultar Supabase

Para consultar la base remota, usa el acceso de solo lectura compartido por privado con `psql` o DBeaver en modo SSL `require`. El acceso queda limitado a las vistas del espacio asignado.

```sql
select nombre, mote, puesto from oficina_lectura.agentes order by nombre;
```

Para saber dónde cambiar una parte o cómo se relacionan los procesos, abre [Arquitectura](ARQUITECTURA.md).
