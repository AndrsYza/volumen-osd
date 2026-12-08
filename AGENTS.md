# AGENTS.md — volume-osd

Este archivo complementa el `AGENTS.md` global ubicado en `/home/andrsyza/.config/opencode/AGENTS.md`.

## Contexto del proyecto

- Stack: AGS + GTK4 + `gnim`, TSX con `jsxImportSource: "ags/gtk4"`.
- `app.ts` monta `VolumeOSD` en cada monitor con un único sondeo compartido de volumen.
- Arranque: `./run.sh` (invoca `/home/andrsyza/.local/bin/ags`).
- Repo Git inicializado en el proyecto (commit raíz `bf56cb0` en `master`). La reversión se hace con `git restore`; no se mantienen copias `.bak`.
- No hay tests ni script de `build`: la verificación es manual/visual.

## Problema recurrente: los cambios no se ven

`ags run` no recarga una instancia ya activa. Si queda un proceso `gjs -m /run/user/1000/ags.js` huérfano, este mantiene el nombre D-Bus y el `ags run` nuevo aborta con:

```
instance "ags" has no request handler implemented
```

Resultado: el código se edita correctamente, pero la pantalla sigue mostrando el comportamiento antiguo. **Antes de cualquier verificación visual, hay que reiniciar el controlador.**

### Procedimiento correcto para reiniciar

1. Identificar PIDs:

   ```sh
   pgrep -a -x gjs
   pgrep -a -f '^/home/andrsyza/.local/bin/ags run'
   ```

   No usar `pkill -f` con el patrón completo: coincide con el propio comando y el entorno lo rechaza (`Unknown: ChildProcess.kill`).

2. Matar **por PID numérico**: `kill <PID>`.

3. Relanzar en segundo plano con log:

   ```sh
   ./run.sh > /tmp/opencode/ags-restart.log 2>&1 &
   ```

4. Esperar ~3 s y confirmar que el log **no** contiene `instance "ags" has no request handler implemented`. Si aparece, todavía hay otra instancia activa: repetir desde el paso 1.

5. Confirmar el nuevo PID con `pgrep -a -x gjs`.

## Verificación visual (captura de pantalla)

Entorno: Wayland con `niri`. Las vías habituales **no funcionan**:

- `spectacle -b -o archivo.png`: no genera archivo.
- `import -window root archivo.png`: falla con `ImportImageCommand`.
- Portal D-Bus: `org.freedesktop.portal.Desktop` no expone la interfaz `org.freedesktop.portal.Screenshot` (comprobar con `gdbus introspect --session --dest org.freedesktop.portal.Desktop --object-path /org/freedesktop/portal/desktop`).

### Vía que sí funciona: niri

1. Disparar el OSD y capturar dentro de la ventana de 1500 ms (`HIDE_MS`):

   ```sh
   wpctl set-volume @DEFAULT_AUDIO_SINK@ 100%
   sleep 0.6
   niri msg layers
   niri msg action screenshot-screen
   sleep 1
   wpctl set-volume @DEFAULT_AUDIO_SINK@ 0.75
   ```

2. `niri msg layers` debe mostrar `Namespace: "gtk4-layer-shell"` en la **Overlay layer**. Si Overlay aparece vacío, el OSD no se está mostrando: revisar el reinicio y `wpctl get-volume @DEFAULT_AUDIO_SINK@`.

3. La captura se guarda en `~/Pictures/Screenshots/` como `Screenshot from YYYY-MM-DD HH-MM-SS.png`. Localizar la más reciente con:

   ```sh
   ls -lt /home/andrsyza/Pictures/Screenshots | head -3
   ```

4. Leer la imagen con la herramienta `Read` para inspeccionarla visualmente.

### Medición cuantitativa del relleno

Python + PIL sobre la columna central de la cápsula (x≈1850 en una pantalla de 1920 px):

- Relleno claro: `r>180 and g>180 and b>180`.
- Relleno rojo (estado `max`): `r>90 and r>g*1.4 and r>b*1.4`.
- Fondo púrpura de la cápsula: `r>35 and b>50 and r>g*1.25`.
- La cápsula ocupa y≈451..684 (234 px en pantalla). Comparar la altura del relleno contra ese total para detectar desajustes.

## Estado conocido

- Tamaño reducido al 70% y desbordamiento superior corregidos y verificados visualmente.
- Llenado proporcional corregido: `box.fill` lleva `vexpand={false}` y no tiene `overflow` propio, por lo que el icono sigue visible en niveles bajos. Medido sobre 234 px de cápsula: 25%→56 px (0.24), 50%→123 px (0.53), 84%→199 px (0.85), 85%→201 px (0.86), 86%→203 px (0.87), 100%→cápsula completa.
- Tapa del relleno condicional: plana hasta 85% inclusive (`border-radius: 0 0 27px 27px`) y redondeada por encima (`box.fill.rounded`, `border-radius: 27px`). Verificado: ancho de la tapa de 60 px a 25/50/84/85% y de 12-13 px a 86%/100%. El umbral es `ROUND_THRESHOLD = 0.85` en `widget/VolumeOSD.tsx`.
- Animación suavizada: `displayLevel` interpola hacia `level()` mediante `interval(ANIM_MS=16)` con `ANIM_SPEED=0.2` (easing exponencial, tolerancia 0.002). `fillHeight` y el modificador `rounded` usan el valor animado, de modo que la tapa cambia cuando el relleno alcanza realmente el 85%. Verificado en el salto 0%→100%: a 0.3 s la altura era de 210 px (0.897) frente a 234 px (1.000) en el estado final.
- Sondeo centralizado: un único `createPoll` en `app.ts` alimenta todas las instancias de `VolumeOSD`; usa `.catch(() => prev)` para conservar el último nivel válido si `wpctl` falla. `state` usa `displayLevel()` para `empty`, de modo que la bajada a 0% también se anima.
- Arranque en el boot: niri lanza `run.sh` con un PATH mínimo que no incluye `node` (vive en `~/.nvm/versions/node/*/bin`). `run.sh` incorpora ese directorio al PATH; sin él falla el plugin `sass` con `env: 'node': No such file or directory` / `[plugin sass] exit status 127` y no queda proceso `gjs`. Síntoma: el OSD no aparece tras iniciar el sistema.
- Copias `.bak` retiradas del repo: el historial Git (commit raíz `bf56cb0`) es la única fuente de reversión.
