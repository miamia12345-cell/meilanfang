# 梅兰芳与北京｜网站交付说明

网站主题：梅兰芳与北京——时空交织中的城市记忆  
当前状态：课程展示版，可用于本地演示与后续维护。

---

## 1. 本地启动方法

推荐在项目根目录 `网站资源/` 启动支持 Range 的本地服务：

```powershell
python serve.py
```

然后打开：

```text
http://127.0.0.1:8899/index.html
```

如需指定端口：

```powershell
python serve.py 8000
```

然后打开：

```text
http://127.0.0.1:8000/index.html
```

`serve.py` 支持 HTTP Range 请求，返回 `206 Partial Content`，适合播放较大的开屏视频和章内视频。

也可以临时使用：

```powershell
python -m http.server 8899
```

但对大视频拖动进度的支持不如 `serve.py` 稳定。

---

## 2. 如何打开各页面

### 首页序厅

```text
http://127.0.0.1:8899/index.html
```

也可直接指定：

```text
http://127.0.0.1:8899/index.html#home
```

首页为全屏开屏视频序厅，不显示正文顶部导航。

### 时间页面

```text
http://127.0.0.1:8899/index.html#time
```

或在首页点击“进入”按钮。

时间页采用四阶段叙事，底部年份导航固定显示。

### 关于页面

```text
http://127.0.0.1:8899/index.html#about
```

### 地图页面

```text
http://127.0.0.1:8899/map/index.html
```

时间页顶部导航“空间”也可进入地图页。

---

## 3. 目录结构

```text
网站资源/
├─ index.html                         主入口：#home / #time / #about
├─ serve.py                           支持Range的本地服务
├─ README.md                          本说明文件
├─ assets/
│  ├─ css/
│  │  ├─ site.css                     首页、导航、通用样式
│  │  ├─ time-page.css                时间页原型样式
│  │  ├─ time-enhancements.css        年份导航与事件分级
│  │  └─ map-nav.css                  地图页统一导航
│  ├─ js/
│  │  ├─ site.js                      视图切换、开屏视频、声音控制
│  │  ├─ time-data.js                 四阶段、事件、尾声、唱段数据
│  │  └─ time-page.js                 时间页交互逻辑
│  ├─ audio/                          唱段M4A兼容副本
│  ├─ video/                          章内视频设计封面
│  └─ homepage/
│     ├─ audio/开屏视频.mp4           当前正式开屏视频
│     └─ poster/开屏视频封面.png      从视频帧生成的封面
├─ map/                               完整独立地图模块
│  ├─ index.html
│  ├─ assets/
│  ├─ css/
│  ├─ js/
│  ├─ data/
│  ├─ vendor/
│  ├─ README.md
│  ├─ CREDITS.md
│  └─ 给首页同学的交接说明.md
├─ 梅兰芳数字记忆网页设计/            原始设计资料，保持不动
├─ 梅兰芳北京记忆地图模块/            原始地图解压目录，保持不动
├─ 梅兰芳数字记忆网页设计.zip
└─ 梅兰芳北京记忆地图模块.zip
```

项目文档位于上一级目录：

```text
项目文档/
├─ 01_项目资料审计报告.md
├─ 02_网站整体架构与页面整合方案.md
├─ 03_首页与全站框架说明.md
├─ 04_时间页面整合说明.md
├─ 05_地图模块整合报告.md
├─ 06_全站内容与媒体核查报告.md
├─ 07_开屏视频接入报告.md
├─ 07_网站测试与修复报告.md
└─ 08_最终交付报告.md
```

---

## 4. 素材管理原则

- 原始素材目录 `梅兰芳数字记忆网页设计/` 和 `梅兰芳北京记忆地图模块/` 保持不动。
- 最终网站使用复制后的根目录 `map/`，不要直接修改原始解压目录。
- 图片尽量从原始资料目录引用，避免大量复制。
- 视频、音频如生成兼容副本，必须保留原文件。
- 所有第三方图片、音频、视频在公开发布前需核实授权。

---

## 5. 如何添加图片

### 时间页图片

1. 将图片放入原始资料目录对应位置，例如：
   `梅兰芳数字记忆网页设计/六/某地点/图片/`
2. 在 `index.html` 中找到对应 `<figure class="fig">`。
3. 修改 `data-src`，例如：

```html
<img alt="图片说明" data-src="./梅兰芳数字记忆网页设计/六/01_广和楼/图片/示例.jpg">
```

4. 更新 `<figcaption>`，写清年份、地点、来源和是否为现场照片。
5. 不要使用无关图片替代缺失档案；没有图时保留“档案影像待补”。

### 地图图片

1. 放入 `map/assets/`。
2. 在 `map/data/places.json` 对应地点的 `media` 数组中添加：

```json
{
  "type": "image",
  "src": "assets/示例.webp",
  "caption": "图片说明｜来源｜是否现场"
}
```

3. 地图 JS 对文件名有安全白名单，建议使用小写字母、数字、点、下划线和连字符。

---

## 6. 如何添加人物事件

编辑 `assets/js/time-data.js` 中的 `EVENTS` 数组：

```js
{y:1959.5, s:3, d:'1959.5.25', t:'《穆桂英挂帅》首演', x:'事件说明。', p:'renmin', c:'重大事件'}
```

字段说明：

| 字段 | 含义 |
|---|---|
| `y` | 数值年份，如 `1959.5`；底部年份节点用 `Math.floor(y)` |
| `s` | 阶段索引：0—3 为四个人生阶段，4 为尾声 |
| `d` | 正文显示的日期文字 |
| `t` | 事件标题 |
| `x` | 事件说明 |
| `p` | 原型地点标识，仅在能映射到地图 9 个地点时生成链接 |
| `c` | 分类字段 |
| `n` | 备注 |

添加事件后：

- 事件会出现在对应阶段的 `.nodes` 列表；
- 若年份是新的，底部年份导航会自动生成节点；
- 同一年多个事件只显示一个年份节点。

---

## 7. 如何增加年份节点

年份节点不是手写 HTML，而是从 `TIMELINE_EVENTS` 自动生成：

```js
const TIMELINE_EVENTS = EVENTS.filter(event => event.s >= 0 && event.s <= 3);
```

因此增加年份的方法是：

1. 在 `EVENTS` 中添加一条 `s` 为 0—3 的事件；
2. 设置合适的 `y`；
3. 刷新页面后年份节点自动出现。

注意：

- 尾声事件使用 `s:4`，不会进入年份导航。
- 同一年多个事件只显示一个节点。
- 不要手动复制 `.year-node`，否则会产生重复节点。

---

## 8. 如何替换章内视频

章内视频当前为：

```text
梅兰芳数字记忆网页设计/五/Video Project.mp4
```

页面中通过 `.vid` 配置：

```html
<div class="vid film"
     data-src="./梅兰芳数字记忆网页设计/五/Video Project.mp4"
     data-poster="./assets/video/film-poster.svg">
```

替换方法：

1. 将新视频放入项目目录；
2. 修改 `data-src`；
3. 如有封面，修改 `data-poster`；
4. 不要覆盖原视频；
5. 大视频推荐使用 `serve.py` 启动服务。

章内视频采用点击后加载，不会在首页自动播放。

---

## 9. 如何接入或更换开屏视频

当前状态：**正式开屏视频已经接入。**

当前文件：

```text
assets/homepage/audio/开屏视频.mp4
```

当前封面：

```text
assets/homepage/poster/开屏视频封面.png
```

配置文件：`assets/js/site.js`

```js
const HOME_VIDEO_BASE = './assets/homepage/';
const HOME_VIDEO_SRC = 'audio/开屏视频.mp4';
const HOME_VIDEO_POSTER = 'poster/开屏视频封面.png';
const HOME_VIDEO_PRELOAD = 'metadata';
const HOME_BGM_SRC = '';
```

### 未来更换视频

1. 将新视频放入：

```text
assets/homepage/
```

或在其中建立子目录，例如：

```text
assets/homepage/audio/
```

2. 如需要封面，放入：

```text
assets/homepage/poster/
```

3. 修改 `HOME_VIDEO_SRC` 和 `HOME_VIDEO_POSTER`：

```js
const HOME_VIDEO_SRC = '新视频文件名.mp4';
const HOME_VIDEO_POSTER = 'poster/新封面.jpg';
```

4. 如果文件在子目录：

```js
const HOME_VIDEO_SRC = 'audio/新视频文件名.mp4';
```

5. 刷新首页。

### 如果未来视频缺失

将 `HOME_VIDEO_SRC` 设为空：

```js
const HOME_VIDEO_SRC = '';
```

此时页面不会请求视频文件，会显示：

- 静态预留封面；
- 项目标题；
- 副标题；
- 进入按钮；
- “开屏视频待接入”状态。

缺失状态下网站仍可正常运行。

### 注意事项

- 不要使用 `Video Project.mp4` 冒充开屏视频。
- 不要使用文代会视频冒充开屏视频。
- 不要把视频设置为结束后自动跳转。
- 默认静音自动播放，用户可主动开启声音。
- 若视频使用 HEVC/H.265，部分浏览器不支持；公开发布建议生成 H.264/AAC 副本。

---

## 10. 如何替换音频

### 唱段音频

当前页面使用 M4A 兼容副本：

```text
assets/audio/天女散花.m4a
assets/audio/霸王别姬.m4a
assets/audio/穆桂英挂帅.m4a
```

原始 `.mp3` 文件仍保留在：

```text
梅兰芳数字记忆网页设计/音频/
```

替换方法：

1. 将新音频放入 `assets/audio/`；
2. 编辑 `assets/js/time-data.js` 的 `TRACKS`：

```js
{t:'《天女散花》唱段', s:'来源与说明', src:'./assets/audio/天女散花.m4a'}
```

3. 不要覆盖原文件。

### 地图音频

地图音频位于：

```text
map/assets/muguaying-fabing.m4a
```

它在 `map/data/places.json` 的 `renmin` 地点 `media` 数组中引用。该音频为《穆桂英挂帅》末场《发兵》选段（25 分 38 秒），来自 2023 年音配像节目，不可标注为 1959 年首演现场录音。

---

## 11. 如何修改地图入口

主站顶部导航在 `index.html`：

```html
<a href="./map/index.html" data-nav="space">空间</a>
```

地图顶部导航在复制后的 `map/index.html`：

```html
<a href="../index.html#time" data-nav="time">时间</a>
<a href="../index.html#about" data-nav="about">关于</a>
```

地图返回配置：

```html
<script>
  window.MEI_MAP_CONFIG = Object.assign({}, window.MEI_MAP_CONFIG, {
    homeUrl: '../index.html#time'
  });
</script>
```

注意：

- 不要直接修改原始解压目录 `梅兰芳北京记忆地图模块/map/`。
- 不要拆散 `map/` 内部结构。
- 不要删除 Leaflet 文件、本地底图、CREDITS 和来源说明。

---

## 12. 常见问题处理

### 页面打开后是空白或资源丢失

请使用本地 HTTP 服务，不要直接双击 HTML：

```powershell
python serve.py
```

然后访问 `http://127.0.0.1:8899/index.html`。

### 视频无法拖动进度

确认使用 `serve.py`，不要使用普通静态服务器。  
`serve.py` 支持 `206 Partial Content`。

### 开屏视频没有声音

浏览器禁止脚本自动播放带声音内容。首页默认静音，点击“开启声音”后播放声音。

### 开屏视频不播放

可能原因：

- 浏览器不支持 HEVC/H.265；
- 文件路径错误；
- 未通过 HTTP 服务打开；
- 视频文件损坏。

可检查 `HOME_VIDEO_SRC`，或准备 H.264 副本。

### 地图显示“已切换为本地街道地图”

说明在线 OpenStreetMap 瓦片未载入，地图已自动降级到本地底图。这是正常机制。

### 音频点击后不播放

浏览器要求用户主动交互。请点击页面中的唱段卡片或原生播放控件。

### 底部年份导航不固定

检查 `site.css` 中 `.content-view` 的动画不要使用 `transform`。`transform` 会让 `position: fixed` 相对父元素定位。

### 出现 404

检查：

- 资源文件名是否与代码一致；
- 中文路径和空格是否完整；
- 是否从项目根目录启动服务；
- `favicon.svg` 是否存在。

### 手机页面文字溢出

检查 `site.css` 中 `@media (max-width: 520px)` 是否保留。

---

## 13. 最终交付检查清单

- [x] 主站首页可运行
- [x] 开屏视频已接入
- [x] 开屏视频缺失状态可降级
- [x] 进入按钮进入时间页
- [x] 固定顶部导航正常
- [x] 时间页四阶段完整
- [x] 底部年份导航同步
- [x] 地图独立页面完整
- [x] 9 个地点和原有功能保留
- [x] 图片、视频、音频路径正确
- [x] 控制台错误为 0
- [x] HTTP 404 为 0
- [x] 电脑端和手机端布局正常
- [x] 本地服务支持 Range
- [x] 原始素材目录保留
- [x] 项目文档齐全
