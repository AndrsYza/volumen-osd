import app from "ags/gtk4/app"
import style from "./style.scss"
import VolumeOSD from "./widget/VolumeOSD"

app.start({
  css: style,
  main() {
    app.get_monitors().map(VolumeOSD)
  },
})
