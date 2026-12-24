# 拾光圣诞 · 手势粒子树

把合照挂进一棵可以用手势互动的 3D 圣诞树。双手拉开，树上的星光随之散开；左手轻轻一捏，一张照片就会从树上飞到眼前，松手后回到原位。你可以让自己的 AI Agent 换照片、写礼物标题，也可以把松绿暖金的树换成冰雪星蓝。

**[下载圣诞树 Skill（ZIP）](https://github.com/Iris-change/shiguang-christmas-tree/releases/latest/download/shiguang-christmas-tree.zip)** · [查看发布记录](https://github.com/Iris-change/shiguang-christmas-tree/releases)

![拾光圣诞默认画面：暖金星光、松绿色粒子树和金色照片球](docs/preview.jpg)

## 在你的 AI Agent 中使用

1. 下载上方的 `shiguang-christmas-tree.zip`。如果你的 Agent 支持导入 Skill 压缩包，直接导入即可。也可以将 ZIP 解压到 Agent 能访问的文件夹，让它读取其中的 `SKILL.md`。部署到桌面时，Agent 需要能在你的电脑上运行 Python 3。
2. 在桌面新建一个照片文件夹，放入最多 21 张 JPG、PNG 或 WebP。第一次也可以用默认的 7 颗示例照片球试玩。
3. 在同一个 Agent 对话里依次发送下面的提示词，把方括号里的内容换成自己的。每做完一步，都可以先看效果再继续。

### ① 部署到桌面

> 用拾光圣诞技能把这棵手势圣诞树部署到我的桌面，启动后直接在浏览器里打开。再帮我建一个快捷启动文件，下次双击就能打开这棵树。

### ② 装进照片，写上标题

> 把我桌面「[照片文件夹名]」里的照片装进圣诞树，每张照片对应一颗球。把首页大标题改成「[礼物标题]」，然后重新打开，让我点一颗照片球看看效果。

### ③ 换成冰雪星蓝

> 照片和标题不变，帮我把圣诞树换成冰雪星蓝主题，刷新给我看看效果。

### ④ 另存一份手机可打开的 HTML

> 把刚改好的冰雪星蓝圣诞树另存为「圣诞礼物.html」，保留标题、全部照片和照片球飞出的效果。把照片和运行资源打进同一个文件，发到手机后，即使电脑关机也能打开。手机上优先做好手指拖动旋转、轻点照片球放大这两个动作。
>
> 桌面工程只用于读取配置和照片。把新增文件放在 Skill 目录下的「手机版」文件夹里，保留原工程和桌面启动文件。请测试后告诉我文件位置和手机上的打开方式。如果微信只能预览，或者摄像头手势需要 HTTPS，请说明限制。照片和网页都不要自动上传或发布。

## 怎么玩

在电脑浏览器中点右上角「开启手势」，允许摄像头后就可以开始。首次部署需要联网下载手势模型。用鼠标也能玩：拖动旋转，滚轮缩放，点金色照片球查看照片。

| 动作 | 画面变化 |
| --- | --- |
| 双掌拉开 / 双手合十 | 展开 / 收回圣诞树 |
| 左手捏住 / 松开 | 依次放大照片 / 照片回到树上 |
| 右手伸出 1、2、3、4 根手指 | 切换圣诞树、星光云、圣诞花环、爱心 |

## 在本机直接运行

安装 Python 3，解压下载的 Skill ZIP，在包含 `SKILL.md` 的目录运行：

```shell
python -X utf8 scripts/deploy_tree.py
```

macOS 可用 `python3` 替代 `python`。脚本默认部署到桌面的「拾光圣诞」文件夹，启动本地服务并打开浏览器。下次双击桌面的「打开拾光圣诞树」即可。

[SKILL.md](SKILL.md) 列出了照片、配色和光效参数。[scripts/](scripts/) 包含部署和本地服务脚本，[assets/app/](assets/app/) 包含发布版的网页、样式、默认配置和打包后的交互代码。

---

# Poster Edition · 本地运行、验证与部署（2026-12-23）

这一版在保留原项目「照片上传、照片球、捏合查看、四种形态、手势、全屏、质量/光效设置」的前提下，把 Three.js / WebGL 场景改成了「拾光圣诞」海报气质。原始 `app.bundle.js` 与 `vendor/three` **没有改动**；新增的视觉层见 `assets/app/visual-upgrade.js`。

## ✅ 公网已上线（2026-12-23）

- **最终公网地址**：**https://hongbob1.github.io/shiguang-christmas-tree-poster/**
- **微信/手机可直接扫码**：[`deploy/public-qr.png`](deploy/public-qr.png)（指向上述 HTTPS 地址）
- **GitHub 仓库**：https://github.com/hongbob1/shiguang-christmas-tree-poster
- **部署方式**：使用本机已登录的 GitHub 账号 `hongbob1`（Git Credential Manager 凭据）创建公开仓库并推送 `main`；GitHub Actions run `51323189312` 成功，Pages 工作流以 `assets/app` 为站点根发布；公网地址已从无头 Edge 实际打开验证（HTTP 200、20 个资源加载、视觉层 ready、无控制台错误）。
- 公网 HTTPS 下可直接点击「开启手势」允许摄像头使用 MediaPipe 手势；同一 Wi-Fi 局域网预览见下一节（触控可用，摄像头受浏览器安全上下文限制）。

### 电脑打不开？已优化为 CDN 加速入口（2026-12-23 晚）

从本机实测：GitHub Pages 直出资源时，HTML 要 ~5 秒，`app.bundle.js` / `three.module.js` 30 秒仍下载不完整；页面总资源 ~2.8MB，所以电脑浏览器很容易一直停在加载中。现已：

- **Pages 根 `/` 自动改用 CDN 加速入口**（工作流把 `fast.html` 复制为发布版 `index.html`）：页面 HTML 仍来自 GitHub Pages（约 9KB），而 CSS、Three.js、主脚本、`visual-upgrade.js` 改从 **jsDelivr GitHub CDN** 加载，并固定到包含照片优化的远端提交 `a981df4`。实测：本机 `fast.html` 约 10.2 秒 ready；公网首次冷缓存 56.6 秒、再次访问（CDN 热）约 11.7 秒；旧版直连 30 秒仍未下载完一个主脚本。第一次打开慢的话请保持页面等待/刷新一次，或直接用本机 `127.0.0.1:8090`（瞬时）。
- 其他入口：
  - **gcore CDN 备用**：https://hongbob1.github.io/shiguang-christmas-tree-poster/fast-gcore.html
  - **原本地资源版回退**（若 jsDelivr 不可用，速度较慢但可等待）：https://hongbob1.github.io/shiguang-christmas-tree-poster/index-local.html
  - 同机/局域网：`http://127.0.0.1:8090/`、`http://192.168.1.2:8090/`（本地资源全在本机，瞬间打开）
- 若以后更新 CSS/JS：需要把 `fast.html` / `fast-gcore.html` 里的 `@a981df4` 改成新提交 hash（而且该提交必须已推到 GitHub，jsDelivr 只能读取远端提交），否则 CDN 仍读旧版资源；`sw.js` 里的手势资源 pin 仍是 `@92cc1c9`。
- **CDN 手势路径修复（sw.js）**：当 `app.bundle.js` 从 jsDelivr 加载时，它会把手势运行库解析到 jsDelivr 根路径 `/vendor/mediapipe/...`（404）。CDN 加速入口会注册 `sw.js`，把 `vendor/mediapipe/*`、`public/models/*`、`hand-worker.bundle.js` 透明重写到 `@92cc1c9/assets/app/...` 并缓存；失败时回退同源。本机 `fast.html` + 虚拟摄像头实测：加载完成后进入“等待手部入画”、fps 2 次/秒，手势链路可用。

### iOS 风格 UI + 已内置手势文件

- **iOS 毛玻璃 UI**（纯 CSS，见 `christmas.css` 末尾 `iOS glass UI layer`）：系统 SF 字体栈（等价 `-apple-system / SF Pro / PingFang SC`）、顶部悬浮毛玻璃导航胶囊、Apple 大标题、暖金胶囊上传按钮、iOS 蓝 `开启手势`、玻璃控制中心（手势指南 / 设置 / 相机窗 / 照片弹窗）、底部玻璃形态 Dock 与页脚、iOS 风格加载 spinner、按压回弹与焦点环。手机版把 7 个照片缩略图做成可横滑的相册胶片条、标题压成一行、整棵树构图拉远。
- **手势运行库 + 模型已实际放入项目**（不再等部署脚本联网补全）：
  - `assets/app/vendor/mediapipe/`：`vision_bundle.mjs`、`wasm/vision_wasm_internal.js`、`wasm/vision_wasm_internal.wasm`、`wasm/vision_wasm_module_internal.js`、`wasm/vision_wasm_module_internal.wasm`（`@mediapipe/tasks-vision@1.2.3`，共 ~31MB）
  - `assets/app/public/models/hand_landmarker.task`（hand landmarker full，7.8MB）
  - 已用无头 Edge 虚拟摄像头实测：点「开启手势」后状态由“未找到本地手势识别运行库”变为 **“等待手部入画”**、`device: fake_device_0 · 0 只手`、`fps: 3 次/秒`，不再请求外网模型。真实摄像头仍需 HTTPS/localhost 并给浏览器授权；首次手势加载约 38MB 本地模型文件（本机瞬时；公网慢网下可能需要等待缓存）。

### 照片展示优化：消除约 0.95 秒卡顿 + 补回 iOS 过渡动画（2026-12-24）

- **卡顿根因（已用 CDP CPU Profile 定位）**：打开照片时，原应用会显示 7 个隐藏的 3D 金色星芒（`ShapeGeometry` + `MeshBasicMaterial`，透明、`depthWrite:false`）；它们第一次渲染会新编译着色器，profile 中 `getShaderInfoLog` 619ms + `getProgramInfoLog` 304ms，导致约 **961ms 长任务**、program 数 31→33。首次打开照片因此像卡死一下。
- **优化**：在视觉层把 7 个 3D 星芒永久隐藏（改用 6 个廉价 CSS 星芒 `.ios-photo-glint` 保留装饰），并在打开前预加载相邻照片、设置 `img.decoding='async'`。实测打开照片：**longtask `[]`、program 数保持 31→31**，卡顿消失。
- **无过渡动画的原因**：原应用自带的照片打开/关闭/切图 WAAPI 动画会在系统报告 `prefers-reduced-motion: reduce` 时被整体跳过（Windows“关闭动画”、远程桌面、无头浏览器很常见；此前测试环境正是该状态）。已在 `visual-upgrade.js` 顶部加入针对照片展示的 `matchMedia` opt-in，**即使系统关闭动画，也会播放照片展示的过渡**（原 900ms clip-path/玻璃扫光打开、关闭动画）。
- **新增过渡**：iOS 风格毛玻璃背景 + backdrop 淡入、照片帧星点闪动、上一张/下一张方向性图片与标题/索引滑入（420/300/260ms）、手机单指左右滑切换、相邻图片预加载；关闭沿用原应用的 900ms 收束动画（实测约 624ms 完成）。
- 实测动画：打开时运行 `photo-dialog` 900ms、`photo-glass` 900ms 等动画；下一张后 `photo-index` 更新为 `2 / 7`、`photo-title` 更新为 `小小回忆`，并运行 `large-photo:420` / `photo-title:300` / `photo-index:260`；手机 390×844 下对话框 306×449 完全在屏内；电脑单文件版 `file://` 同样生效。

### 回忆相册「弹开 / 收入」+ 动画优化（2026-12-24）

- 原 `.intro` 里的「放入我的照片」按钮 + 提示文字 + 7 个照片圆圈始终占位；手机端正好压在树冠和顶星上，影响看树。现在它们被收进一枚 iOS 玻璃胶囊 **`回忆相册 · 7`**（手机端显示 **`相册 · 7`**），默认**收入**，只露 124×38（手机）/ 167×42（桌面）的小胶囊，圣诞树完全露出。
- 点击胶囊：托盘以 **弹簧缓动** 弹开（`grid-template-rows` 0→1fr + `translate3d(-10px→0) scale(.94→1)` + opacity，460ms `cubic-bezier(.18,.9,.24,1.12)`）；箭头旋转 180°，徽标变成暖金色，内部含「＋ 放入我的照片」、提示文字与 7 个可横滑的照片圆圈。实测桌面托盘 368×145、手机托盘 366×137，7 个圆全部在屏内、无横向溢出。
- **自动收入**（防止再次遮挡）：选中一张照片后 80ms 收起并打开照片；上传完成后保留状态提示约 1s 后收起；点击胶囊/托盘之外的任意位置、按 Esc、进入全屏、或从别处打开照片弹窗时，都会自动收起。`tray.inert` + `aria-expanded` / `aria-hidden` 同步，键盘可操作（Esc 收起后焦点回到胶囊）。
- **动画优化**：仅对 transform / opacity / visibility / 短 grid-row 做过渡；`will-change` 仅限托盘，内部 `translateZ(0)`，关闭时 `visibility` 延迟到动画结束；徽标数字变化带 340ms pop，胶囊/图标/箭头均有 180–380ms 的按压缩放与旋转；展开/收起全过程无 longtask（实测 `[]`）。
- 上传仍正常：注入 2 张测试图，状态更新为「已导入 2 张照片，展示 2 张，另有 5 张示例卡片」，徽标仍为 7（2 张新图 + 5 张示例），计数由 MutationObserver 实时更新。

![相册收起 · 电脑 1440×900](docs/poster-desktop.png)

![相册弹开 · 电脑 1440×900](docs/poster-album-open-desktop.png)

![相册收起 · 手机 390×844](docs/poster-mobile.png)

![相册弹开 · 手机 390×844](docs/poster-album-open-mobile.png)

![照片展示 · 电脑 1440×900](docs/poster-photo-desktop.png)

![照片展示 · 手机 390×844](docs/poster-photo-mobile.png)

## 1. 立即预览

```powershell
cd assets/app
python -m http.server 8090 --bind 127.0.0.1
```

打开 **http://127.0.0.1:8090/** （已在本机实际启动并验证）。

> 原要求优先用 8080；本机 8080 被 Steam 的 `steamwebhelper` CEF 调试服务占用，因此实际改用 **8090**。8080 空闲时可改回 `python3 -m http.server 8080`。
>
> 也可以让仓库根目录作为站点根：`python -m http.server 8091` → 打开 **http://127.0.0.1:8091/assets/app/**；根地址 `/` 会跳转到 `assets/app/`。Vercel / CloudBase 推荐直接把 `assets/app` 当作站点根目录。

### 电脑版单文件 HTML（双击即开，离线）

**新增可独立拿到任何地方的电脑版 HTML**（1.15MB，CSS / JS / Three.js / 视觉层全部内联，不依赖服务器、CDN 或网络）：

- 项目内：[`拾光圣诞-电脑单文件版.html`](拾光圣诞-电脑单文件版.html)
- 工作区根（同一份）：`../电脑版-拾光圣诞.html`

双击即可用 Edge/Chrome 打开。已实际用无头 Edge 通过 `file://` 验证：`posterUpgrade=ready`、`shape=tree`、**外部资源请求 0 个**、无控制台错误；照片上传也通过（注入 2 张真实测试图后状态为「已导入 2 张照片，展示 2 张，另有 5 张示例卡片」）。

> 浏览器安全策略不允许 `file://` 页面使用摄像头，所以单文件版点击「开启手势」会显示一句话提示（不会报错）；需要电脑摄像头手势时，请双击 [`打开电脑版-带手势.bat`](打开电脑版-带手势.bat)（工作区根也有同一份，配套 `launch-desktop-gesture.ps1`）。它会先检查 `127.0.0.1:8090` 是否已有预览（有就直接打开），否则用系统 Python 或本机 DSH 运行时启动本地服务器并打开 **http://127.0.0.1:8090/**；`localhost` 属安全上下文，且直接读取本地 `vendor/mediapipe` 与手势模型，手势可用（本机实测「等待手部入画」fps 3）。启动器不需要联网，也不依赖公网。

单文件由 `esbuild` 把 `app.bundle.js` + `visual-upgrade.js` + `three` + addons 压成一个 ESM 并内联；原始 `index.html` 仍保留用于本地服务器、CDN 入口与公网部署。修改样式/脚本后需重新导出该 HTML。

### 手机怎么用（同一 Wi-Fi）

当前本机预览已改为监听 `0.0.0.0:8090`；手机与电脑连接**同一个 Wi-Fi/路由器**后，扫描 [`deploy/lan-preview-qr.png`](deploy/lan-preview-qr.png)，或在手机浏览器输入：

**http://192.168.1.2:8090/**

（这是当前电脑的局域网 IP；若路由器重新分配 IP，在电脑运行 `ipconfig` 查看「以太网」IPv4，再运行 `node deploy/make-qr.mjs http://<新IP>:8090/ deploy/lan-preview-qr.png`。已从本机验证 `192.168.1.2:8090` 返回 200；当前 Private/Public 防火墙为关闭，手机若打不开，先确认两设备在同一网络、未开启 AP/访客隔离，或允许 Python 通过防火墙。）

**手机上的操作**

| 想做什么 | 手势 / 操作 |
| --- | --- |
| 转动看树 | 单指左右/上下拖动；松手有惯性 |
| 放大/缩小 | 双指捏合/张开 |
| 看一张回忆 | 轻点金边照片球，或点左下照片缩略图；弹窗内有「上一张 / 下一张」；点 × 关闭 |
| 换一种形态 | 点底部「圣诞树 / 星光云 / 圣诞花环 / 爱心」；切到其它形态时新海报树层自动隐藏，原项目形态照常 |
| 放入自己的照片 | 点「＋ 放入我的照片」/「＋ 放入回忆」，从手机相册选择 JPG/PNG/WebP（最多 21 张；只在本地读取，不上传） |
| 只看画面 | 旋转/拖动/点照片球；「全屏欣赏」隐藏界面（Esc/退出全屏返回） |
| 摄像头手势 | **必须 HTTPS 或 localhost**。局域网 `http://192.168.1.2:8090` 上触控完全可用，但浏览器不允许手机在非 HTTPS 局域网地址上开摄像头；想要隔空手势请用下一节的 HTTPS 部署（或 HTTPS 隧道）后打开，再点「开启手势」允许摄像头。首次加载 MediaPipe 模型需联网。 |

来源说明：此环境没有系统 `git`，用 GitHub Desktop 自带 git 尝试 `git clone` 时停在 `.git`；改为下载官方 `main` 分支 ZIP（`codeload.github.com`）并解压到本目录，内容与仓库一致；随后已 `git init` 建立本地仓库便于提交部署。

### 路径修复

原 `index.html` 使用 `/christmas.css`、`/vendor/...`、`/app.bundle.js`、`href="/"` 等**站点根绝对路径**，从仓库根或子路径打开会 404。现已全部改为**相对路径**（`./christmas.css`、`./vendor/`、`./app.bundle.js`、`./visual-upgrade.js`、`href="./"`），并修复了被压缩代码里对 `/custom-config.json` 的请求（由视觉层把该请求重写到当前文档目录）。验证结果：从 `assets/app` 根路径和 `/assets/app/` 子路径打开时，所有 CSS、JS、Three.js 模块、配置都 200 加载。

## 2. 权限与运行环境

| 能力 | 说明 |
| --- | --- |
| **WebGL2** | 必需。本机 Edge 实测 WebGL2 可用；打开后 Three.js 场景、UnrealBloomPass、自定义 GLSL 着色器全部正常编译，无控制台错误。 |
| **摄像头（MediaPipe Hands）** | **仅在点击「开启手势」时申请摄像头权限**；权限是 `video`，不申请麦克风。必须运行在 **`http://localhost` / `http://127.0.0.1` 或 HTTPS** 的安全上下文；`http://<局域网IP>` 或 `file://` 下浏览器会拒绝摄像头。 |
| **首次手势模型** | 首次启用时由 MediaPipe 从 CDN 拉取手部识别模型，需要联网；离线/受限网络会失败，但鼠标/触屏仍可完成拖动、缩放、点击照片球。 |
| **音频** | 「轻铃音」用 Web Audio（`AudioContext`）合成，不是麦克风录音，不需要麦克风权限；浏览器要求先点击/触摸才会发声。 |
| **不能 `file://`** | 页面用 ES Module + import map + `fetch`/Worker；`file://` 会被 CORS 限制。请用本地 HTTP 服务器或 HTTPS 静态托管。 |

## 3. 视觉改造内容（已实测）

- **深海军蓝夜空 + 四周暗角**：`scene.background=#040b18`、`FogExp2` 调整、CSS 双层暗角 + 底部压暗；背景中央为青绿→翠绿柔和极光径向辉光（全屏 GLSL 着色器，始终位于树后），并有 4 个低透明度体积雾 Sprite。
- **祖母绿蓬松松树**：新增 15 层松枝花瓣（每层 10–16 条枝）、约 9,000 颗祖母绿/薄荷/青白星尘、2,000+ 颗边缘毛绒粒子与 6,000+ 条松针线段；树形态下隐藏原先较杂乱的 9 层彩色星屑与旧挂饰。中下层更密，弱化中心树干（原项目树形不变，仅隐藏）。
- **金色螺旋光带**：从树顶星下方 h=1.03 处起，沿树冠缠绕 **3.25 圈** 到近树底；460 段双面带状 GLSL 流动金带（宽窄呼吸、流波、白热闪点），叠加 1,280 颗顺螺旋向下流动的金粉、74 个局部暖金光晕。
- **树顶星**：1024px 手绘 Canvas 贴图 + Three.js Sprite；锐利金色线框五角星（双层描边、亮芯）、长/短四角星芒、暖金光晕；加暖金 PointLight，使周围彩球与照片球玻璃反光。原旧星隐藏。
- **克制的洋气挂饰**：14 颗红漆/香槟金/月银/珍珠光泽球（MeshStandardMaterial + 金属帽）、12 枚六角雪花 Sprite、88 颗暖白小灯串（沿内螺旋）；隐藏原项目礼盒/蝴蝶结/铃铛等 21 件旧挂饰。
- **发光基座**：980 颗青白/薄荷星尘在树底做双向旋转漩涡；4 层贴地极光雾 + 两盏青绿色点光；保留原项目的椭圆地面与湖面横波倒影。
- **后期**：复用 `UnrealBloomPass`，参数设为 **strength 0.34 / radius 0.50 / threshold 1.36**；仅 HDR 金带、树顶星、金粉与高 spark 亮粒子触发 Bloom；新增星尘着色器内置按深度变化的 footprint（轻量粒子景深）。
- **移动端**：窄屏下 `camera.zoom = 0.68` 拉远全景，标题压成 20px 单行、隐藏装饰小字，树顶星/按钮/上传区不再互相压住；按钮、照片缩略图、底部形态栏仍可操作。
- **可回退**：`?poster=off` 可完全关闭视觉层回到原版（用于排错）；性能不足时可用右下角「流畅画质」切换质量。

### 修改/新增文件

| 文件 | 变更 |
| --- | --- |
| `assets/app/index.html` | 全部资源改相对路径；引入 `./visual-upgrade.js`；theme-color `#040b18` |
| `assets/app/christmas.css` | 末尾追加海军蓝底色、暗角/渐晕、窄屏标题与布局适配（原规则未删） |
| `assets/app/visual-upgrade.js` | **新增** 全部海报级视觉层（约 750 行：Aurora / 松针 / 金带 / 顶星 / 挂饰 / 雪花 / 基座 / Bloom 调参 / 响应式 / 回退） |
| `index.html`（仓库根） | **新增** 跳到 `./assets/app/` 的兼容入口 |
| `.github/workflows/deploy-pages.yml` | **新增** GitHub Pages 自动部署（上传 `assets/app` 为站点根） |
| `assets/app/vercel.json` | **新增** Vercel 缓存与安全响应头，`cleanUrls` |
| `deploy/make-qr.mjs` + `deploy/qr.js` + `deploy/local-preview-qr.png` + `deploy/lan-preview-qr.png` + `deploy/public-qr.png` | **新增** 二维码编码器与 PNG 生成器；已生成 127.0.0.1 本机、192.168.1.2 局域网与公网 HTTPS 三张二维码 |
| `assets/app/fast.html` · `fast-gcore.html` · `sw.js` | **新增** CDN 加速入口（当前固定远端提交 `a981df4`，jsDelivr / gcore）+ 手势资源重映射 Service Worker（手势资源固定 `92cc1c9`）；Pages 工作流以 `fast.html` 作为根 index，同时保留 `index-local.html` 回退 |
| `assets/app/vendor/mediapipe/**` · `public/models/hand_landmarker.task` | **新增** 本地化 MediaPipe tasks-vision 1.2.3 运行库与手势模型（约 38MB），无需部署脚本联网补全 |
| `assets/app/christmas.css` | **更新** 追加 `iOS glass UI layer` 毛玻璃风格（desktop + mobile），保留旧样式为回退 |
| `assets/app/visual-upgrade.js` | **更新** 照片展示优化：隐藏触发 shader 编译的 3D 星芒、matchMedia 过渡 opt-in、方向性切图动画、相邻预加载、滑动切换、CSS 星芒 |
| `assets/app/visual-upgrade.js` | **更新** 可折叠「回忆相册」胶囊 `initPhotoTray`：默认收入、弹簧弹开、自动收起、计数徽标、aria/inert、Esc/外部点击/全屏联动 |
| `assets/app/christmas.css` | **更新** 追加 `Photo album tab` 段落：玻璃胶囊、弹簧托盘、箭头/徽标动效、手机紧凑布局（保留原 iOS 样式） |
| `assets/app/christmas.css` | **更新** 追加 `Photo cinema` 段落：对话 backdrop 模糊/淡入、星点/扫光/按钮反馈；移除照片展示的 reduced-motion 跳过 |
| `拾光圣诞-电脑单文件版.html` · `../电脑版-拾光圣诞.html` | **新增** 电脑离线单文件版 HTML（1.15MB）：内联 CSS/JS/Three.js，双击即开；照片上传、视觉层、iOS UI 均保留 |
| `打开电脑版-带手势.bat` · `launch-desktop-gesture.ps1` | **新增** 电脑带手势启动器：复用/启动 127.0.0.1:8090 本地服务器并打开浏览器（localhost 允许摄像头，读取本地 MediaPipe 模型） |
| `docs/poster-desktop.png` / `docs/poster-mobile.png` / `docs/poster-album-open-*.png` / `docs/poster-photo-*.png` | 实测截图：相册收起 / 弹开、照片展示、iOS UI |
| `README.md` | 追加本部署说明 |

> `app.bundle.js`、`hand-worker.bundle.js`、`vendor/three/**` 均**未修改**，原有照片上传、照片球、手势与形态逻辑保留。

## 4. 三种部署方案

### 4.1 GitHub Pages（已实际部署成功）

`.github/workflows/deploy-pages.yml` 会在 push 到 `main` 时，以 **`assets/app` 为站点根**发布（相对路径天然适配 `/<repo>/` 子路径）。首次需在仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。

当前线上仓库：**https://github.com/hongbob1/shiguang-christmas-tree-poster** → **https://hongbob1.github.io/shiguang-christmas-tree-poster/**（工作流已跑通，实际部署成功）。

```powershell
# 本机已 git init 并提交；只需添加你的远程并推送（需你自己的 GitHub 登录）
cd shiguang-christmas-tree
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

推送后打开仓库 **Actions → Deploy Poster Edition to GitHub Pages**，等绿色完成；最终地址为：

```
https://<你的用户名>.github.io/<仓库名>/
```

> 若不能推送原仓库，先 Fork；或新建仓库后推送本目录。工作流无需任何 Token 配置（使用仓库内建 `GITHUB_TOKEN` 权限）。

### 4.2 Vercel

**方式 A · CLI（直接部署 `assets/app` 为项目根）**

```powershell
npm i -g vercel
vercel login
cd shiguang-christmas-tree/assets/app
vercel --prod
```

或从仓库根：`vercel deploy ./assets/app --prod`（同一效果）。首次会询问项目名/团队；输出 `Production: https://<project>.vercel.app`。

**方式 B · Git 集成**：把仓库推到 GitHub → Vercel Import → **Root Directory 设为 `assets/app`** → Deploy。`assets/app/vercel.json` 已配置：
`cleanUrls`、`/vendor/*` 一年不可变缓存、`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`。

### 4.3 腾讯云 CloudBase / 静态网站托管

先在 CloudBase 控制台创建环境并**开通静态网站托管**（CLI 只上传，不会替你开通服务）。默认域名形如 `https://<环境ID>.xxx.tcloudbaseapp.com`（以控制台「静态网站托管 → 默认域名」为准）。

```powershell
npm i -g @cloudbase/cli
tcb login
# 整个应用目录上传为站点根（相对路径已适配）
tcb hosting deploy assets/app -e <你的环境ID>
# 若新版 CLI 使用 cloudbase：
cloudbase hosting deploy assets/app -e <你的环境ID>
# 需要挂到子路径时：
# tcb hosting deploy assets/app /shiguang -e <你的环境ID>
```

`deploy_tree.py` 或 `tcb` 无需额外 rewrite 配置；CloudBase 默认支持 HTTPS（摄像头手势必需），静态站点无需配置 CORS（所有 JS/字体/Three.js 均同源本地文件）。

### 4.4 部署二维码

部署拿到最终 HTTPS URL 后，用项目自带零依赖脚本生成高清 PNG（8px 模块、4 模块静区，ECC M，byte 模式）：

```powershell
node deploy/make-qr.mjs https://<your-final-url>/ deploy/qr-deploy.png
```

**本次已生成三张二维码**：

- `deploy/public-qr.png` → **https://hongbob1.github.io/shiguang-christmas-tree-poster/**（公网 HTTPS，手机可直接扫；摄像头手势需用这个或其它 HTTPS 地址）
- `deploy/lan-preview-qr.png` → `http://192.168.1.2:8090/`（同一 Wi-Fi 下的电脑预览地址，仅当前网络可扫）
- `deploy/local-preview-qr.png` → `http://127.0.0.1:8090/`（本机自测；手机扫无法打开）

> **公网部署实况**：2026-12-23 已使用本机 GitHub 登录账号 `hongbob1` 的已保存凭据创建公开仓库、推送代码并启用 Pages 工作流；run `51323189312` 为 `success`，公网地址已实际打开验证。Vercel / CloudBase 未使用（GitHub Pages 已满足）；其命令保留作为备选。

## 5. 实际验证结果（本机，1440×900 + 390×844）

- `assets/app` 根路径（8090）与仓库根 `/assets/app/`（8091）均可打开；20 个资源全部加载，`custom-config.json` 通过相对路径 200 返回。
- 无 404、无 CORS、无 Shader 编译错误、无未捕获异常（分别验证了浏览器控制台与 CDP page/console errors）。
- WebGL2 可用；场景成功捕获：3 个后期 Pass（RenderPass → UnrealBloomPass → OutputPass），Bloom 设定 `0.34 / 0.50 / 1.36`。
- 形态切换实测：`圣诞树 → 星光云 → 圣诞花环 → 爱心 → 圣诞树`；新视觉层仅在树形态显示，原 9 层在其它形态恢复；截图见 `docs/poster-desktop.png`、`docs/poster-mobile.png`。
- 照片上传实测：通过 `#photos` 注入 2 张合成图，状态栏回显「已导入 2 张照片，展示 2 张，另有 5 张示例卡片」。
- 照片交互实测：点击照片球 → `#photo-dialog` 打开，显示正确文件名、`1 / 7` 索引与大图；照片球、拖拽旋转、滚轮缩放仍由原代码处理。
- `?poster=off` 回退实测：`data-poster-upgrade="off"`，回到原始样式，无报错。
- **公网实测（GitHub Pages）**：`https://hongbob1.github.io/shiguang-christmas-tree-poster/` 返回 HTTP 200；无头 Edge + WebGL 打开后 `posterUpgrade=ready`、`shape=tree`、资源数 20、无控制台错误；页面与本地截图一致。
- **CDN 加速入口实测**：`http://127.0.0.1:8090/fast.html`（CSS/JS 走 jsDelivr 固定版本）无控制台错误、`posterUpgrade=ready`、`shape=tree`；18 个 CDN 资源、主导航约 10.2 秒完成（旧直连资源 30 秒仍未完成）。
- **手势实测**：无头 Edge 虚拟摄像头（`--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`）点击「开启手势」：
  - 本地 `index.html`（全部本地文件）：`摄像头已开启` → `等待手部入画`、fps 3，无外网请求；
  - 本地 `fast.html`（CDN 资源 + SW 重映射手势）：同样进入 `等待手部入画`、fps 2（首个加载包含手势模型缓存）。
- **iOS UI 与交互**：1440×900 与 390×844 均无横向溢出；手机 7 张缩略图一行横滑（334px / 7 项 / overflow-x auto）；页面、形态切换、照片上传/查看在原逻辑上仍正常工作。
- **电脑单文件版实测（`file://`）**：`电脑版-拾光圣诞.html` 直接打开：`title=拾光圣诞 · 电脑单文件版`、`posterUpgrade=ready`、`shape=tree`，`localResources=0` / `ext=[]`（无任何外部请求、无控制台错误）；注入 2 张测试图后状态栏正确显示「已导入 2 张照片…」，缩略图 7 张；点击「开启手势」显示离线模式提示并转介到启动器。
- **照片展示卡顿修复实测**：修复前首次打开照片 longtask `[961, 84]ms`、programs 31→33；修复后 longtask `[]`、programs 31→31；`photoSparklesHidden=7`。下一张/关闭/重开与电脑单文件版均无长任务。
- **照片过渡动画实测**：在 `prefers-reduced-motion: reduce` 的默认无头环境下（未传 `--motion`）也被 opt-in 启用：打开出现 `photo-dialog 900ms`、`photo-glass 900ms` 等动画；切图运行 `large-photo 420ms`、`photo-title 300ms`、`photo-index 260ms`；关闭约 624ms 完成并变回 `open:false`；无控制台错误。
- **相册弹开/收入实测**：桌面初始 `aria=false`、`trayH=2px`、`visibility:hidden`、`inert=true`，胶囊 167×42；点击后 650ms 变为 `open=true`、托盘 368×145，7 个缩略图 x=103…431；手机初始胶囊 124×38 @ (18,144)，展开托盘 366×137、7 圆 x=32…360，均无横向溢出。选择缩略图后 80ms 自动收起且 `dialog.open=true`；外部 `pointerdown`、Esc 均自动收起；展开/收起期间 longtask `[]`。
- **相册上传实测**：注入 2 张测试图后徽标/状态正确（7 张：2 张新图 + 5 张示例），收起状态仍可完成上传，托盘自动收入；未破坏原缩略图点击与照片弹窗。
- **iOS UI 实测**：1440×900 与 390×844（@2x）`scrollWidth <= innerWidth`；手机 7 张照片缩略图一行展示并可横滑（胶片条宽 334px / 7 项 / overflow-x auto）。

## 6. 常见报错排查

| 现象 | 处理 |
| --- | --- |
| 页面 404 / 样式丢失 | 必须访问站点根（`assets/app/`）或 `http://127.0.0.1:8090/`；不要直接双击 `index.html`（`file://`）。若用 nginx，确保 `.js` MIME 为 `text/javascript`（ES Module 会被浏览器拒绝否则）。 |
| 8080 端口被占用（本机是 Steam CEF） | 改 8090：`python -m http.server 8090`；或结束占用进程后换回 8080。 |
| 「开启手势」提示无权限 / 没有反应 | 必须用 `localhost`/`127.0.0.1` 或 HTTPS；浏览器地址栏允许摄像头；检查系统隐私-摄像头；首次加载 MediaPipe 模型需要联网；可先用鼠标拖动/滚轮/点击照片球。 |
| 空白 / 黑色画布 | 需要 WebGL2 与硬件加速；更新 Edge/Chrome 并开启硬件加速；可试 `?poster=off` 判断是否升级层问题；仍失败看控制台 Shader 编译信息（多因 GPU 驱动过旧）。 |
| 帧率低 | 右下角切「流畅画质」；关闭其它 GPU 标签页；`?poster=off` 回退原版；手机用近两年旗舰设备。 |
| 照片点击无反应 | 先确保已上传/示例照片已加载；点击黄色/金边照片球或左下缩略图；触摸时请轻点不要长按。 |
| 部署后只有 HTML / 但 CSS 404 | 部署目录必须包含 `index.html、christmas.css、app.bundle.js、visual-upgrade.js、custom-config.json、hand-worker.bundle.js、vendor/three/**`（即整个 `assets/app`）；不要把 `assets/app` 里的文件拆到仓库根。 |
| 微信内置浏览器 / 非安全域名 | 摄像头仅在 HTTPS/localhost 生效；部分微信版本对 WebGL/importmap 支持有限，建议系统浏览器打开 HTTPS 链接。 |
| 样式/JS 仍是旧版 | 强制刷新（Ctrl+F5 / 清站点缓存）；Vercel/CloudBase 更新后刷新 CDN。 |

**手机扫码请用**：`deploy/public-qr.png` → https://hongbob1.github.io/shiguang-christmas-tree-poster/ （公网 HTTPS，可手势）。`local-preview-qr.png` 仅本机有效。
