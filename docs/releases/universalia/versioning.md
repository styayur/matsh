# Universalia 版本治理

产品版本唯一来源是 [release.json](../../../release.json)。内部里程碑为 2.0.0，calver 为空表示开发中，禁止打正式标签。包版本和锁文件中根包版本均为派生数据。构建会检查一致性，revision.json 关联包版本、展示版本、标签和 Git SHA。站点的项目信息展示产品版本。

1. 以 UTC 为发行日边界。运行 `npm run release:next`，读取 origin 正式标签，筛选同年月，取最大尾号加一。没有匹配时从 0 开始，跨月归零。网络失败时停止，不回退到可能过期的本地标签。
2. 数学、安全、内容、审查等条件允许准备候选时，在集成分支运行 `npm run release:prepare`。同时更新 release.json、package.json、package-lock.json。月份在展示中保留两位，在 npm 中按十进制转换。以 `npm run release:check` 检查。合并前须完成候选验证并通过受保护分支检查。
3. 既有 CI 在 main 验证通过后自动将同一个 Pages 制品部署，deploy 作业再查一次 main 指针。部署可能早于正式 Release。不要为改变先后次序重新构建或绕过保护。校验线上 revision.json、main 与验证制品 SHA 后，在同一主线检出及已下载的验证制品上运行 `npm run release:preflight`。若 UTC 已跨月或标签已占用，回到集成 PR。
4. 正式发行使用带 v 的标准 CalVer 标签，以已验证的主线 SHA 为对象。通过 [GitHub Releases API](https://docs.github.com/en/rest/releases/releases) 显式设定 make_latest 为 true，draft 与 prerelease 均为 false。以 releases/latest 的实际结果为准。匿名路由和单元探针必须重新核对站点 SHA、版本、标签、制品与 Latest。不自动发布开发分支，也不覆盖、改写或删除历史标签。
5. 同一 CalVer 序列按三个数字段比较。历史 SemVer 单独列示。不依赖 npm 对双位月份的解析，不把 SemVer 顺序当作 GitHub Latest。项目没有自动更新服务。脚本资源由构建哈希寻址。离线缓存以验证 SHA 隔离，在线优先，用户可以清除副本。断网时历史副本可能来自旧版，升级后需重新保存章节。

MathIR 和教材协议目前为 2。学习数据、公共 API、插件和计算内核协议仍为 1，其中插件字段仅作保留。各版本以 release.json 的 protocols 为准。版本 1 只做向后兼容的字段扩展。现有阅读档案仍接受原有本地键和导入格式，新课程用独立命名空间。旧版章节书签仍保留原存储方式。破坏性变更需提升对应模式版本、先验证备份和迁移再写入，未知版本拒绝导入。
