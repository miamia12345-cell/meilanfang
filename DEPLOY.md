# GitHub Pages 部署说明

本目录是专为 GitHub Pages 准备的公开演示版。

不要部署整个 `网站资源/` 原始目录；请部署本目录 `GitHubPages部署包/` 里的内容。

---

## 1. 推荐仓库

你已有的网址：

```text
https://jasminezhang3.github.io/HutongMemory/
```

这是 GitHub Pages 的标准形式。

建议为本网站新建一个仓库，例如：

```text
MeiLanfangBeijing
```

不要直接覆盖 `HutongMemory`，除非你确认要替换旧网站。

部署后的网址将是：

```text
https://jasminezhang3.github.io/MeiLanfangBeijing/
```

---

## 2. 上传方法

### 方法一：网页上传

1. 打开 GitHub；
2. 新建仓库 `MeiLanfangBeijing`；
3. 选择公开仓库；
4. 点击 `Add file` → `Upload files`；
5. 进入本目录 `GitHubPages部署包/`；
6. 全选目录内所有文件和文件夹并上传；
7. 注意：上传的是目录里面的内容，不是把 `GitHubPages部署包` 这个文件夹整个传进去；
8. Commit。

### 方法二：Git 命令

在本目录打开终端：

```powershell
git init
git add .
git commit -m "Deploy Mei Lanfang Beijing site"
git branch -M main
git remote add origin https://github.com/jasminezhang3/MeiLanfangBeijing.git
git push -u origin main
```

---

## 3. 开启 GitHub Pages

上传完成后：

1. 进入仓库；
2. 点击 `Settings`；
3. 左侧选择 `Pages`；
4. `Build and deployment` 中选择：
   - Source：`Deploy from a branch`
   - Branch：`main`
   - Folder：`/ (root)`
5. 保存；
6. 等待几分钟；
7. 打开：

```text
https://jasminezhang3.github.io/MeiLanfangBeijing/
```

---

## 4. 本公开版与本地交付版的区别

公开演示版已做以下处理：

- 保留首页、开屏视频、时间页、地图页、导航、音频与图片；
- 保留 `assets/homepage/audio/开屏视频.mp4`；
- 保留 `assets/homepage/poster/开屏视频封面.png`；
- 排除两个原始压缩包；
- 排除 263 MB 的 `Video Project.mp4`；
- 时间页“全片·影像”模块在公开版显示说明，不加载大文件；
- 原始文件仍完整保存在本地交付版中。

这样可以让仓库体积保持在约 108 MB，更适合 GitHub Pages。

---

## 5. 注意事项

### 中文路径

网站资源中包含中文文件名。GitHub Pages 会自动 URL 编码，一般可以正常访问。

如果发现某些图片 404：

1. 检查文件名是否完整；
2. 检查代码中的路径是否与文件名完全一致；
3. 尽量不要在 GitHub 网页端手动改中文文件名。

### 开屏视频兼容性

开屏视频为 HEVC/H.265，Chrome 通常可播放，但部分浏览器可能不支持。

如需更稳，可后续生成 H.264/AAC 的 1080p 副本，然后修改：

```js
// assets/js/site.js
const HOME_VIDEO_SRC = 'audio/开屏视频_1080p.mp4';
```

### 不要只上传 index.html

必须上传本目录中的全部内容：

```text
index.html
assets/
map/
梅兰芳数字记忆网页设计/
README.md
DEPLOY.md
.nojekyll
```

只上传 `index.html` 会出现未排版页面。

---

## 6. 最终访问地址模板

```text
https://jasminezhang3.github.io/仓库名/
```

例如：

```text
https://jasminezhang3.github.io/MeiLanfangBeijing/
```
