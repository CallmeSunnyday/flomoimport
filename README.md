# Flomo Importer for Obsidian

把 flomo 导出的 HTML 笔记一键导入到 Obsidian，自动转换为 Markdown，并复制图片附件。

## 功能

- 导入解压后的 flomo 导出目录
- 自动在 vault 中创建 `notes/` 和 `assets/` 目录
- 每条 memo 转成一篇独立 Markdown 笔记
- 自动提取 memo 里的 `#标签` 写入 frontmatter
- 自动复制图片附件，并改写成 Obsidian 可识别的 `![[...]]` 链接
- 记住上次使用的导出目录和目标目录

## 适用场景

如果你已经从 flomo 导出了 HTML 文件，并希望把这些内容整理进 Obsidian，这个插件可以直接处理这类导出结果。

当前插件面向“已解压的 flomo 导出目录”，也就是目录中至少包含：

- 一个 `*.html` 文件
- 一个 `file/` 附件目录

## 使用方法

1. 在 Obsidian 中安装并启用插件。
2. 打开命令面板，执行 `Flomo Importer: Import flomo export`。
3. 输入 flomo 导出目录的本地绝对路径。
4. 输入导入到当前 vault 的目标目录名，比如 `flomo`。
5. 插件会自动生成：
   - `flomo/notes/`
   - `flomo/assets/`

## 导入结果

插件会将每条 flomo memo 转成一篇 Markdown 文件，文件名使用原始创建时间，例如：

```text
2026-03-23 17-59-58.md
```

生成的笔记会包含：

- 标题和创建时间 frontmatter
- 原始正文内容
- 自动提取的标签
- 图片附件引用

## 开发

安装依赖并构建：

```bash
npm install
npm run build
```

构建完成后，把这些文件复制到你的 Obsidian 插件目录：

- `manifest.json`
- `main.js`
- `styles.css`

例如：

```text
<你的 vault>/.obsidian/plugins/flomo-importer/
```

## 发布说明

如果你要在 GitHub 上发 release，建议同时上传这三个文件：

- `manifest.json`
- `main.js`
- `styles.css`

仓库里已经附带一份更详细的发布说明：

- [RELEASE.md](/D:/MyProject/fomoimport/RELEASE.md)

## 注意事项

- 这是一个桌面端插件，依赖本地文件系统读取 flomo 导出目录。
- 当前主要支持图片附件。
- 如果重复导入到同一目录，重名文件会被覆盖。
