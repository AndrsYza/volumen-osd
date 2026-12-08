import app from "ags/gtk4/app"
import { Astal, Gtk, Gdk } from "ags/gtk4"
import { createComputed, createEffect, createState, onCleanup } from "gnim"
import type { Accessor } from "gnim"
import { interval, timeout } from "ags/time"
import { ease, fillHeightFor, isMuted, isRounded, parseLevel, settled } from "./volume-logic"

const WIDTH = 55
const HEIGHT = 203
const RADIUS = Math.floor(WIDTH / 2)
const HIDE_MS = 1500
const ROUND_THRESHOLD = 0.85
const ANIM_MS = 16
const ANIM_SPEED = 0.2
const ANIM_TOLERANCE = 0.002

export default function VolumeOSD(gdkmonitor: Gdk.Monitor, output: Accessor<string>) {
  const [visible, setVisible] = createState(false)
  let hideTimer: ReturnType<typeof timeout> | null = null

  function show() {
    setVisible(true)
    hideTimer?.cancel()
    hideTimer = timeout(HIDE_MS, () => setVisible(false))
  }

  const level = createComputed(() => parseLevel(output()))
  const muted = createComputed(() => isMuted(output()))

  const [displayLevel, setDisplayLevel] = createState(0)
  let animTimer: ReturnType<typeof interval> | null = null

  createEffect(() => {
    const target = level()
    animTimer?.cancel()
    animTimer = interval(ANIM_MS, () => {
      const current = displayLevel()
      const next = ease(current, target, ANIM_SPEED)
      if (settled(next, target, ANIM_TOLERANCE)) {
        setDisplayLevel(target)
        animTimer?.cancel()
        animTimer = null
        return
      }
      setDisplayLevel(next)
    })
  })

  onCleanup(() => {
    animTimer?.cancel()
    hideTimer?.cancel()
  })

  let seen = false
  createEffect(() => {
    const raw = output()
    if (!raw) return
    if (!seen) {
      seen = true
      return
    }
    show()
  })

  const state = createComputed(() => {
    if (muted() || displayLevel() === 0) return "empty"
    if (level() >= 1) return "max"
    return "normal"
  })
  const fillHeight = createComputed(() => fillHeightFor(displayLevel(), HEIGHT))
  const iconName = createComputed(() =>
    state() === "empty" ? "audio-volume-muted-symbolic" : "audio-volume-high-symbolic",
  )
  const fillClass = createComputed(() =>
    `fill ${state()}${isRounded(displayLevel(), ROUND_THRESHOLD) ? " rounded" : ""}`,
  )
  const iconClass = createComputed(() => `icon ${state()}`)

  return (
    <window
      name="volume-osd"
      class="volume-osd"
      gdkmonitor={gdkmonitor}
      visible={visible}
      layer={Astal.Layer.OVERLAY}
      anchor={Astal.WindowAnchor.RIGHT}
      exclusivity={Astal.Exclusivity.NORMAL}
      keymode={Astal.Keymode.NONE}
      application={app}
      marginRight={24}
      css={`--osd-w: ${WIDTH}px; --osd-h: ${HEIGHT}px; --osd-radius: ${RADIUS}px;`}
      widthRequest={WIDTH}
      heightRequest={HEIGHT}
    >
      <box
        class="capsule"
        orientation={Gtk.Orientation.VERTICAL}
        widthRequest={WIDTH}
        heightRequest={HEIGHT}
        overflow={Gtk.Overflow.HIDDEN}
      >
        <box vexpand />
        <box
          class={fillClass}
          orientation={Gtk.Orientation.VERTICAL}
          halign={Gtk.Align.FILL}
          heightRequest={fillHeight}
          vexpand={false}
        >
          <box vexpand />
          <image
            class={iconClass}
            iconName={iconName}
            halign={Gtk.Align.CENTER}
          />
        </box>
      </box>
    </window>
  )
}
