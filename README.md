# 从一条线到一个世界

一支用 Three.js 制作的图形学音乐 MV。从老机房示波屏上的第一个光点出发，镜头穿过光笔绘图台、体素空中花园和深空，最后回到闪着绿光的显示器。

![MV 最后一帧，片名《从一条线到一个世界》出现在泛着绿光的圆形显示器旁](assets/mv-last-frame.png)

## 本地放映与导出

准备好 Node.js、支持硬件加速 WebGL 2 的 Chrome，以及带有 `libx264` 和 AAC 编码器的 FFmpeg。Three.js 和歌词字体已随项目附带。

1. macOS 可双击项目根目录的 `启动导出.command` 打开放映室。也可以在项目根目录运行 `node scripts/studio.mjs`，然后打开放映室的[本地地址](http://127.0.0.1:4319/)。
2. 在播放器下方选择「导出范围」，点击「导出 MP4」。修改分镜时可先选对应段落，制作完整成片时选择「全曲」。
3. 保持终端运行，直到页面显示「下载成片」。带时间戳的 MP4 也会保存在项目的 `exports/` 目录。

## 命令行导出

在项目根目录运行相应命令即可直接渲染。Chrome 通过 GPU 逐帧绘制画面，FFmpeg 将画面和对应音频合成为 **1920 × 1080、30 fps、H.264 视频和 AAC 立体声**的 MP4。

```sh
# 导出首遍副歌与回唱
node scripts/render.mjs chorus

# 导出全曲
node scripts/render.mjs full
```

其他分段参数有 `intro`（序章）、`opening`（序章及主歌一）、`verse2`（主歌二）、`rap`、`bridge`、`finale`（终极副歌）、`outro`（尾声四句）和 `credits`（纯乐器尾奏与片尾字幕）。

如果脚本找不到 Chrome 或 FFmpeg，可分别用环境变量 `CHROME_PATH`、`FFMPEG_PATH` 指定可执行文件的完整路径。
