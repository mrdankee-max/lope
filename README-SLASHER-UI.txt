# LOPE — Slasher-inspired UI + Liquid Glass

This project applies a Slasher-inspired messenger layout while keeping LOPE's own backend, account flow, and chat functionality.

## UI update
- The navigation dock uses the provided Liquid Glass kit's `data-glass="tabs"` effect.
- Glass buttons remain backed by the Glisse React Liquid Glass components.
- Dock, chat rows, screens, messages, and sheets use soft entrance/press transitions.
- LOPE's own login and registration remain in place; Slasher auth screens were not imported.

## About the Slasher source archive
The supplied `Slasher_v1.0.zip` is a decompiled Android WebView wrapper/resource package, not the original editable Slasher frontend. It contains a WebView host layout and app resources but no original website UI source. The LOPE changes are therefore a Slasher-inspired adaptation, not a pixel-perfect screen transplant.

## Render
The app is a Next.js Node web service with PostgreSQL. Render service `lope` is linked to the `app` branch and automatically deploys commits.

## Build Android APK
Open the GitHub repository's **Actions → Build LOPE APK → Run workflow**. The workflow accepts the live LOPE URL (default: `https://lope-azv4.onrender.com`), builds the Capacitor Android wrapper, and uploads an `LOPE-APK` artifact containing the APK.
