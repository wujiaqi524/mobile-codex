# Mobile Codex 简体中文版

这是本地制作的独立汉化版本，基于上游提交 `c79d93ad823adf907ea037a072e5b6d723cf9a1d`（构建版本 0.5.2）。应用名称为 **Mobile Codex 简体中文版**，applicationId 为 **dev.mobilecodex.app.zhcn**，版本号为 **0.5.2+zhCN.1**（versionCode 86）。它与上游 `dev.mobilecodex.app` 使用不同的 Android 私有数据目录和签名，可以并存。需要在此版本内自行登录，不迁移原版凭据。

已完成上游全部 1600 条翻译，另补充 2 条版本说明及本地模型界面文案，中英文各 1602 个键。包括主界面、设置、文件工具、审批和权限说明、错误提示、听写、Live 语音、原生通知、手机控制说明和桌面用量小组件。保留协议字段、命名占位符、文件名、代码、模型名称和运行输出。`\ No newline at end of file` 是差异格式标记，保持原样。

在“设置 → 常规 → 语言”中选择“简体中文”，或选择“跟随设备语言”。所有 `zh` 语言标签（含 zh-CN、zh-SG、zh-Hans 和 zh-TW）统一显示本版本提供的简体中文；英语、韩语继续保留，其他系统语言回退至英语。主输入框听写按实际所选语言请求识别；Live 新增简体中文选项。声音可用性由设备和语音服务决定。聊天记录、用户指令、终端输出、文件内容和第三方返回的数据不做全文替换。

Android 自身的权限弹窗和系统设置页由操作系统提供。应用的无障碍服务说明、桌面小组件名称等 Android 字符串有 `values-zh` 资源，内部原生对话框和通知使用所选应用语言。

由于此版本使用独立包名和签名，已关闭官方自动更新检查，并在更新页说明原因。手动查询仍可用；安装前仍验证 APK 包名、版本和签名，因此上游 APK 不能覆盖此中文版。不要通过卸载原版解决更新问题。

## 当前交付状态

汉化源码、补丁和检查脚本已完成；**本次未生成 APK**。构建尝试在 Gradle 启动前因找不到 Java 停止。当前执行环境已有 Linux/WSL、Python 3、Node.js 24.21.0；没有安装或启动额外 Linux 环境。

尚缺可用 JDK 17、SDK Platform 35、Build Tools 35.0.0、NDK 28.2.13676358，以及 Python pip/LIEF（固定版本见 `tools/requirements-devtools.txt`）。Gradle 8.13 wrapper 已包含，但还需要下载其分发包及 Maven 依赖。找到的另一旧项目目录只有 Windows SDK 36 和 Gradle 8.14.3，未将其当作本项目构建条件。Codex 和开发工具的打包运行时、原生库尚未准备；自有签名密钥尚未生成。Node.js 24.21.0 低于项目声明的受支持基线，实际 JS 检查结果见交付报告；正式打包请使用 `.nvmrc` 的 22.23.4 或 package.json 接受的版本。

真实 Chromium 检查尝试因缺少 `libnspr4.so`、`libnss3.so`、`libnssutil3.so`、`libsmime3.so`、`libasound.so.2` 而未能启动。浏览器脚本覆盖 320/393 像素、浅/深主题、100%/150% 字号和七类设置页，并验证语言切换和模拟输入法组合事件。**尚未验证实际布局、手机输入法、语音识别、Android ARM64 运行时或 APK 安装。**

## 本地打包

在已有并经您配置的构建环境中操作。以下步骤只在本地生成文件，不发布或上传，也不安装到手机。

1. 准备 JDK 17 和 Android SDK：Platform 35、Build Tools 35.0.0、NDK 28.2.13676358，设置 `JAVA_HOME` 和 `ANDROID_HOME`。需要访问项目锁定的运行时下载地址、Gradle 和 Maven 仓库。使用 Node.js 22.23.4。
2. 为 Python 创建隔离环境并安装项目固定依赖：

   ```bash
   python3 -m venv .venv-build
   source .venv-build/bin/activate
   python -m pip install -r tools/requirements-devtools.txt
   ```

3. 在源码目录外生成自己的签名密钥（交互输入密码，勿提交密钥）：

   ```bash
   mkdir -p "$HOME/.local/share/mobile-codex-zhcn"
   "$JAVA_HOME/bin/keytool" -genkeypair -storetype PKCS12 \
     -keystore "$HOME/.local/share/mobile-codex-zhcn/release.jks" \
     -alias mobile-codex-zhcn -keyalg RSA -keysize 3072 -validity 10000 \
     -dname 'CN=Mobile Codex zhCN'
   export MOBILE_CODEX_KEYSTORE="$HOME/.local/share/mobile-codex-zhcn/release.jks"
   export MOBILE_CODEX_KEY_ALIAS=mobile-codex-zhcn
   read -rsp '签名密钥库密码：' MOBILE_CODEX_STORE_PASSWORD
   export MOBILE_CODEX_STORE_PASSWORD
   export MOBILE_CODEX_KEY_PASSWORD="$MOBILE_CODEX_STORE_PASSWORD"
   ```

4. 运行可执行打包脚本：

   ```bash
   bash tools/build_zhcn_apk.sh
   ```

脚本先检查现有条件，然后调用原项目的 `prepare_runtime.py`、`build_native.py`、`prepare_devtools.py`，验证完整运行时，运行 JS/Python 检查和 Android release 单元测试、Lint，再使用自有密钥签名。不会跳过 `verifyRuntime`、删除核心功能或调用要求上游私钥的 CI 发布工具。构建运行时的下载和解包仅用于 APK 资产，不会在手机上安装或启用应用的可选 Linux 环境。

成功后文件为 `artifacts/zh-CN/mobile-codex-0.5.2-zhCN.1-arm64.apk`，校验值为 `artifacts/zh-CN/APK-SHA256.txt`。脚本用 `apksigner verify` 验证签名、用 `aapt dump badging` 验证包名和版本，并收集 `artifacts/devtools-corresponding-source.zip`。这些是将来成功运行的预期路径，本次没有这些 APK 文件。

如运行时下载地址失效，应按上游的完整性验证和锁文件恢复对应版本；不要跳过校验、删库或禁用构建门禁。准备好的 APK 仅支持 ARM64 / Android 10 及以上。

## 复查

```bash
npm ci --ignore-scripts
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
# 需要可用的浏览器及其系统依赖，可通过环境变量指定已有浏览器：
MOBILE_CODEX_BROWSER_EXECUTABLE=/absolute/path/to/chrome node tools/verify_chinese_browser.cjs
# Android 构建条件完整后：
./gradlew testDebugUnitTest lintDebug assembleDebugAndroidTest
# 连接授权的独立测试设备后，可手动运行（本次未执行）：
./gradlew connectedDebugAndroidTest
```

中文专项测试为 `tests/chinese-catalog.test.cjs`，对照中英文键、占位符和换行，检查静态 HTML 与显式 t() 调用覆盖，以及中文系统语言匹配。`tests/ui.test.cjs` 新增完整界面的语言切换和内容保留检查。原生专项测试在 `AppLanguageTest.java`，包含中文系统资源、原生界面翻译和 WebView 资源路由；本次因构建环境不足尚未运行。

## 许可证

保留上游 `LICENSE`（GPL-3.0-only）、`THIRD_PARTY_NOTICES.md` 和所有第三方声明。原有 `prepareLegalAssets` 会将声明打包进 APK；运行时准备脚本保留其许可证与 NOTICE。以后如果分发 APK，应同时提供此修改版应用源码及对应的第三方工具源码，遵守各自许可证。请妥善保管私有签名密钥，以相同包名和密钥为此中文版提供后续更新。
