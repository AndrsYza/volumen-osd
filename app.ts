import app from "ags/gtk4/app"
import { execAsync } from "ags/process"
import { createPoll } from "ags/time"
import style from "./style.scss"
import VolumeOSD from "./widget/VolumeOSD"

const POLL_MS = 250

app.start({
  css: style,
  main() {
    const volume = createPoll("", POLL_MS, (prev) =>
      execAsync("wpctl get-volume @DEFAULT_AUDIO_SINK@").catch(() => prev),
    )
    app.get_monitors().map((monitor) => VolumeOSD(monitor, volume))
  },
})
