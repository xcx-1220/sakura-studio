# 开发与测试

[返回花间画室](../README.md)

## 从源码验证

在仓库根目录打开 Windows 命令提示符，使用 Node.js 22+、.NET Framework 4.x 编译器和 Microsoft Edge。项目只用 Node.js 内置模块。

```bat
Test.cmd
```

测试在本机完成，不会启动、退出或控制 ChatGPT。编译产物位于 `build/`，三个离线页面位于 `preview/output/`。浏览器测试使用临时的独立 Edge 配置目录，禁用后台联网并阻止测试页面解析外部域名。测试未通过时，脚本以非零状态退出。

| 测试 | 检查范围 |
| --- | --- |
| `Build.cmd` 和 `--test-layer` | 编译桌面面板及任务栏助手，用临时样本测试配色读写、备份、还原和兼容叠加层 |
| `PackageCheck.cjs` | 比较构建目录与源码，检查没有图片文件时的默认背景、缩放、非法输入和暂停 |
| `WindowCheck.cjs` | 模拟多窗口、新页面、重载、排除浮窗及撤销样式 |
| `DesktopTest.cjs` | 侧栏、聊天、摘要、滚动条、命令卡片、隐藏页、伙伴窗口隔离 |
| `SliderTest.cjs` 和 `motion.cjs` | 普通及分层滑杆、Fast、持续档、动效强度、减少动态效果与强制颜色 |
| `Verify.cjs` | 样式生成、日夜主题、透明度、计时提示、内容样式和轻量模式 |
| `PageMotion.cjs` | 使用生成的离线页面测试会话、菜单、键盘和不同宽度的布局 |

若只想查看离线页面，不编译桌面程序，可运行 `node preview/Preview.cjs`。测试使用合成页面和模拟窗口，不能代替登录后客户端的功能实测。

## 构建 Windows x64 便携版

在干净的源码目录下使用 64 位 Windows、.NET Framework 4.x 编译器和 PowerShell。先从 [Node.js 官方发行目录](https://nodejs.org/dist/v22.24.0/) 获取 `node-v22.24.0-win-x64.zip`，保留原始压缩包。下面假设文件位于当前用户的下载目录。

```powershell
.\packaging\Package.ps1 -NodeArchive "$HOME\Downloads\node-v22.24.0-win-x64.zip"
```

打包脚本会核对官方 ZIP 和 `node.exe` 的 SHA-256 校验值以及 OpenJS 数字签名。它只提取运行程序和完整授权声明，不修改系统环境变量。打包使用 `PORTABLE` 编译选项，便携版默认进入增强模式。无参数的源码版仍打开原生配色面板。

`dist/` 中生成可分发的 ZIP、`SHA256SUMS.txt` 和本次构建的暂存目录。再次构建时可使用 `-Destination .\dist\another-build` 指定新的输出位置。只需分发 ZIP 和校验文件。

要复核下载包，请对比以下第一条命令的输出和校验文件，确认一致后完整解压，再进入 `Sakura-Studio` 目录运行后两条命令。

```powershell
Get-FileHash -LiteralPath .\Sakura-Studio-5.3-Petal-1.1-win-x64.zip -Algorithm SHA256
$check = Start-Process -FilePath .\SakuraStudio.exe -ArgumentList '--check-package' -WindowStyle Hidden -PassThru -Wait
$check.ExitCode
```

返回 `0` 代表便携程序可以在不启动客户端的情况下找到随包的运行程序、生成主题样式并检查主要文件。完整的客户端兼容性仍需根据安装版本另行验证。

## 长对话计时

```bat
node tests/Perf.cjs - --long --desktop --split --fast --lite
```

`-` 表示不载入旧版本。这个组合使用 600 条模拟消息，同时对比正常模式与轻量模式。表中给出预热后 9 轮的批次中位数，单位为毫秒。它只测同步样式计算和布局，无法据此推算客户端帧率、网络延迟或模型响应速度。

如需与旧版比较，将 `-` 换成可信的旧版 `src` 目录。测试会直接加载该目录的 `Design.cjs`，请先核对源码。

## 改动样式

- `src/Design.cjs` 负责组合样式和背景，`src/Content.cjs` 处理内容卡片，`src/Session.cjs` 管理窗口和样式的加载与移除。
- `src/Bloom.css` 包含滑杆特效，`src/Transitions.css` 管理页面过渡。`src/Desktop.css`、`src/Pages.css` 和 `src/spring.css` 分别负责桌面工作区、各页面与控件。
- 项目使用 SHA-256 校验 CSS 文件的字节，防止混用不同版本。修改样式后保持 UTF-8 与 LF 换行，核对差异，再在 PowerShell 中计算新的校验值。把对应文件的小写校验值更新到 `src/Design.cjs`，重新执行 `Test.cmd`。无需把生成的文件提交到仓库。

```powershell
Get-ChildItem -Path .\src\*.css | ForEach-Object {
    $digest = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    Write-Output "$($_.Name) $digest"
}
```
