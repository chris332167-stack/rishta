#!/usr/bin/env bash
set -euo pipefail

app_dir="android/app/src/main/java/com/humraazapp/app"
mkdir -p "$app_dir"
cp native/android/MainActivity.java "$app_dir/MainActivity.java"
cp native/android/SecureScreenPlugin.java "$app_dir/SecureScreenPlugin.java"

python3 - <<'PY'
from pathlib import Path
import re

manifest = Path("android/app/src/main/AndroidManifest.xml")
xml = manifest.read_text()
permissions = [
    ('android.permission.CAMERA', '    <uses-permission android:name="android.permission.CAMERA" />'),
    ('android.permission.READ_MEDIA_IMAGES', '    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />'),
    ('android.permission.READ_MEDIA_VIDEO', '    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />'),
    ('android.permission.READ_MEDIA_VISUAL_USER_SELECTED', '    <uses-permission android:name="android.permission.READ_MEDIA_VISUAL_USER_SELECTED" />'),
]
for name, declaration in permissions:
    if not re.search(r'<uses-permission\b[^>]*android:name="' + re.escape(name) + r'"', xml):
        xml = xml.replace('<application', declaration + '\n    <application', 1)
legacy = '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />'
if 'android.permission.READ_EXTERNAL_STORAGE' not in xml:
    xml = xml.replace('<application', legacy + '\n    <application', 1)
manifest.write_text(xml)
PY
