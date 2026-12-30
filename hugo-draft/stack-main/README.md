# 主站维护

从[仓库根目录](../../README.md)运行 `npm run preview:site`。使用 Hugo Extended 0.166.0、Go 1.25.5、Node.js 24.14.1。构建命令为 `npm run build:site`，输出到本目录的 `public/`。

## 修改页面

- `content/_index.html` 保存首页正文，`layouts/_partials/site/workspace.html` 提供快速随机和布局按钮。兼容入口 `generated-content/site/workspace.html` 复用首页正文。
- `content/site/` 保存各页正文和 JSON 元数据。按 `url` 搜索页面，保持原链接。长路径的课程文件使用短文件名。修改内联样式时按 `sourceStyles` 定位 `static/stack-site/pages/` 下的样式表。
- `layouts/` 管理模板，`static/stack-site/` 保存主题适配样式和交互脚本。共享资源、应用脚本、课程资料及下载文件由 `hugo.toml` 从仓库根目录挂载。
- 博客正文与索引仍在根目录的 `blog/posts/`、`blog/posts.json`。构建前 `scripts/import-posts.mjs` 生成 Hugo 文章。更新博客后重新运行预览命令。
- 新增或移除页面时同步更新 `static/stack-site/migration.json` 中的路由和统计。页面元数据与正文之间保留一个空行。

## 检查

在本目录运行 `npm run verify`，逐页检查模板、正文和旧导航残留，并比对 PDF、Markdown、JSON、图像、字体及下载资源。结果写入 `verification.json`。发布目录和生成的博客均由 Git 忽略。
