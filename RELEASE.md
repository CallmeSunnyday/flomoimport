# Release Guide

这份说明用于把当前仓库发布为一个可下载安装的 Obsidian 插件版本。

## 每次发版前要做的事

1. 修改 [manifest.json](/D:/MyProject/fomoimport/manifest.json) 里的 `version`
2. 修改 [package.json](/D:/MyProject/fomoimport/package.json) 里的 `version`
3. 修改 [versions.json](/D:/MyProject/fomoimport/versions.json)，加入新版本和对应最低 Obsidian 版本
4. 重新构建：

```bash
npm install
npm run build
```

## Release 里建议上传的文件

在 GitHub Release 页面上传这 3 个文件：

- `manifest.json`
- `main.js`
- `styles.css`

这是 Obsidian 社区插件最常见的发布产物组合。

## 推荐的发版流程

1. 更新版本号
2. 运行构建
3. 本地验证插件能正常导入 flomo 导出
4. 提交代码并推送到 GitHub
5. 在 GitHub 创建一个新的 Release
6. Tag 名建议与版本号一致，例如：`0.1.1`
7. 上传 `manifest.json`、`main.js`、`styles.css`

## 可选优化

后续如果你要继续完善发布体验，可以再补这些内容：

- `CHANGELOG.md`
- GitHub Actions 自动构建和自动上传 release 产物
- 英文 README
- 更完整的错误提示与导入结果统计
