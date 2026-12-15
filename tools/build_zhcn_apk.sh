#!/usr/bin/env bash
# Build locally. Does not install an OS, publish artifacts, or install anything on a phone.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
: "${JAVA_HOME:?请设置指向 JDK 17 或兼容新版 JDK 的 JAVA_HOME}"
: "${ANDROID_HOME:?请设置包含 SDK Platform 35 和 Build Tools 35.0.0 的 ANDROID_HOME}"
: "${MOBILE_CODEX_KEYSTORE:?请设置您自有签名密钥库的绝对路径}"
: "${MOBILE_CODEX_KEY_ALIAS:?请设置密钥别名}"
: "${MOBILE_CODEX_STORE_PASSWORD:?请设置密钥库密码环境变量}"
: "${MOBILE_CODEX_KEY_PASSWORD:?请设置密钥密码环境变量}"
export JAVA_HOME ANDROID_HOME MOBILE_CODEX_KEYSTORE MOBILE_CODEX_KEY_ALIAS MOBILE_CODEX_STORE_PASSWORD MOBILE_CODEX_KEY_PASSWORD
export PATH="$JAVA_HOME/bin:$PATH"
build_tools="$ANDROID_HOME/build-tools/35.0.0"
ndk_path="${ANDROID_NDK_HOME:-$ANDROID_HOME/ndk/28.2.13676358}"
test -x "$JAVA_HOME/bin/java"
test -f "$ANDROID_HOME/platforms/android-35/android.jar"
test -x "$build_tools/apksigner"
test -f "$ndk_path/source.properties"
test -f "$MOBILE_CODEX_KEYSTORE"
python3 -c 'import lief'
node -e 'const [major,minor,patch]=process.versions.node.split(".").map(Number); if (!((major===22&&(minor>23||(minor===23&&patch>=4)))||(major===24&&(minor>22||(minor===22&&patch>=1)))||(major===26&&(minor>12||(minor===12&&patch>=1))))) throw Error("请使用 package.json 要求的 Node.js 版本，例如 22.23.4");'
python3 tools/prepare_runtime.py
python3 tools/build_native.py --ndk "$ndk_path"
python3 tools/prepare_devtools.py
python3 tools/prepare_devtools.py --verify
npm ci --ignore-scripts
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
./gradlew --no-daemon assembleRelease testReleaseUnitTest lintRelease
apk_path="app/build/outputs/apk/release/app-release.apk"
"$build_tools/apksigner" verify --verbose --print-certs "$apk_path"
"$build_tools/aapt" dump badging "$apk_path" | python3 -c 'import sys; s=sys.stdin.read().splitlines()[0]; assert "name=\x27dev.mobilecodex.app.zhcn\x27" in s and "versionName=\x270.5.2+zhCN.1\x27" in s, s; print(s,end="")'
mkdir -p artifacts/zh-CN
cp "$apk_path" artifacts/zh-CN/mobile-codex-0.5.2-zhCN.1-arm64.apk
sha256sum artifacts/zh-CN/mobile-codex-0.5.2-zhCN.1-arm64.apk > artifacts/zh-CN/APK-SHA256.txt
# Preserve the corresponding third-party sources if the APK is shared later.
python3 tools/prepare_devtools_sources.py
cat artifacts/zh-CN/APK-SHA256.txt
