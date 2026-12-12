# Android app

The Android app opens the live local site at `http://10.211.197.95:3000`. Keep the computer's frontend (port 3000), API (port 8080), and database running, and connect the phone to the same Wi-Fi network. If the computer's LAN IP changes, update `server.url` in `capacitor.config.ts` and the matching domain in `android/app/src/main/res/xml/network_security_config.xml`, then rebuild and sync.

From the `artifacts/loop-app` directory in PowerShell:

```powershell
pnpm run mobile:sync
Set-Location android
.\gradlew.bat assembleDebug
```

Install Java 21 and the Android SDK (including Android SDK Platform 36 or newer), and configure `JAVA_HOME` and `ANDROID_HOME` before building.
