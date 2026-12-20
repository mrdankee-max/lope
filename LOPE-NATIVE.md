# LOPE native preview

Fork of Telegram Android at 4a0740dc2a41e53bbb563eee9dafdcf3999bb8d7. Upstream source and GPL-2.0 LICENSE retained.

Launcher aliases point to LopeActivity, an offline native UI with home, contacts, settings and local profile. No chat UI is exposed by the launcher. Original Telegram code remains in the fork; it has not been removed or converted to the LOPE backend.

Glass uses Telegram's LiquidGlassEffect, with Glisse (https://glisse.kelvinzhang.ca/) as a visual reference only. No Glisse React code is copied. API 33+ hardware rendering uses backdrop capture and refraction; older devices use translucent gradient and rim fallback. This is not an exact port of Glisse. Native UI is an initial preview, not a complete reproduction of all Telegram screens.

Build with upstream Android Studio instructions. Android SDK, JDK and upstream build configuration are required. APK build and device rendering have not been verified in this workspace. Telegram API credentials are required before enabling Telegram network/account functionality; no such credentials are provided by this patch.

Current web LOPE stays on main; this native source is on native-lope. No APK build workflow is installed by this change.
