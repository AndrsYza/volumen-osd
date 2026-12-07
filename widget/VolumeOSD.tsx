import app from "ags/gtk4/app"
import { Astal, Gtk, Gdk } from "ags/gtk4"
import { createComputed, createEffect, createState } from "gnim"
import { createPoll, interval, timeout } from "ags/time"

const WIDTH = 55
const HEIGHT = 203
const HIDE_MS = 1500
const POLL_MS = 250
const ROUND_THRESHOLD = 0.85
const ANIM_MS = 16
const ANIM_SPEED = 0.2

export default function VolumeOSD(gdkmonitor: Gdk.Monitor) {
  const output = createPoll("", POLL_MS, "wpctl get-volume @DEFAULT_AUDIO_SINK@")

  const [visible, setVisible] = createState(false)
  let hideTimer: ReturnType<typeof timeout> | null = null

  function show() {
    setVisible(true)
    hideTimer?.cancel()
    hideTimer = timeout(HIDE_MS, () => setVisible(false))
  }

  const level = createComputed(() => {
    const match = output().match(/Volume:\s*([\d.]+)/)
    return match ? Math.min(1, Math.max(0, parseFloat(match[1]))) : 0
  })
  const muted = createComputed(() => output().includes("[MUTED]"))

  const [displayLevel, setDisplayLevel] = createState(0)
  let animTimer: ReturnType<typeof interval> | null = null

  createEffect(() => {
    const target = level()
    animTimer?.cancel()
    animTimer = interval(ANIM_MS, () => {
      const current = displayLevel()
      const next = current + (target - current) * ANIM_SPEED
      if (Math.abs(target - next) < 0.002) {
        setDisplayLevel(target)
        animTimer?.cancel()
        animTimer = null
        return
      }
      setDisplayLevel(next)
    })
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
    if (muted() || level() === 0) return "empty"
    if (level() >= 1) return "max"
    return "normal"
  })
  const fillHeight = createComputed(() => Math.round(displayLevel() * HEIGHT))
  const iconName = createComputed(() =>
    state() === "empty" ? "audio-volume-muted-symbolic" : "audio-volume-high-symbolic",
  )
  const fillClass = createComputed(() =>
    `fill ${state()}${displayLevel() > ROUND_THRESHOLD ? " rounded" : ""}`,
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
