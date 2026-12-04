# JATAYU PC — Native Windows Desktop Application

**Tagline:** One Nation. Independent Navigation.  
**Stack:** C++17, Qt 6 (`Core`, `Gui`, `Quick`, `Qml`, `Location`, `Positioning`, `Network`, `Svg`, `Test`), CMake, Ninja.  
**Architecture:** Genuine native C++/QML desktop application (no WebView wrapper, Electron, or browser shortcut). Portable CMake architecture prepared for future Linux desktop builds.

## Project Layout

```text
apps/pc/
├── CMakeLists.txt
├── README.md
├── include/jatayu/          # Shared cross-platform positioning header interface
├── qml/
│   ├── Main.qml             # Full-window map-first desktop shell
│   ├── components/          # SearchBar, PlaceDirectionsPanel, MapControls, NavigationOverlay, StatusModal
│   └── styles/Theme.qml     # Singleton theme tokens
├── resources/
│   ├── icons/jatayu.svg
│   └── assets/india-boundary.geojson
├── src/
│   ├── main.cpp
│   ├── core/                # AppSettings (QSettings), domain types
│   ├── location/            # WindowsLocationProvider (QGeoPositionInfoSource)
│   ├── networking/          # JatayuApiClient (QNetworkAccessManager)
│   ├── platform/            # WindowsGraphicsHelper (DXGI legacy GPU detection)
│   └── routing/             # NavigationController (QObject view-model)
└── tests/
    └── TestJatayuPc.cpp     # Qt Test suite with local mock HTTP server
```

## Build & Test (MSYS2 UCRT64 on Windows 10+)

Prerequisites (free & open-source via MSYS2 UCRT64):
```bash
pacman -S --needed mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-cmake mingw-w64-ucrt-x86_64-ninja \
  mingw-w64-ucrt-x86_64-qt6-base mingw-w64-ucrt-x86_64-qt6-declarative \
  mingw-w64-ucrt-x86_64-qt6-positioning mingw-w64-ucrt-x86_64-qt6-location mingw-w64-ucrt-x86_64-qt6-svg
```

Configure, build Release, and run automated tests:
```bash
export PATH=/ucrt64/bin:$PATH
cmake -S C:/JATAYU/apps/pc -B C:/JATAYU/apps/pc/build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build C:/JATAYU/apps/pc/build
ctest --test-dir C:/JATAYU/apps/pc/build --output-on-failure
```

Launch the desktop app:
```powershell
$env:PATH = "C:\msys64\ucrt64\bin;$env:PATH"
C:\JATAYU\apps\pc\build\jatayu-pc.exe
```

CLI flags:
- `--software-render` — Force Qt Quick software renderer (`QSGRendererInterface::Software`). Note: `WindowsGraphicsHelper` automatically enables software rendering when DXGI detects legacy Intel HD Graphics 2000/3000 or Microsoft Basic Render Driver.
- `--api-url=<url>` — Override the JATAYU API base URL (defaults to `https://jatayu-api.abhinavgiri370.workers.dev` or saved setting).

## Keyboard Shortcuts

- `Ctrl+F`: Focus search input
- `Ctrl+L`: Request current location & recenter
- `+` / `-`: Zoom in / zoom out
- `F11`: Toggle fullscreen
- `Esc`: Exit navigation / close directions / exit fullscreen
- `Ctrl+Q`: Close window

## Windows Positioning & NavIC Honesty

- `WindowsLocationProvider` integrates with the built-in Windows Location service via `QGeoPositionInfoSource::createDefaultSource`. Users do not register or connect external receivers.
- Because Windows Location APIs do not expose raw per-constellation IRNSS/NavIC satellite telemetry, generic OS fixes report as **`DEVICE_LOCATION`** ("Device Location") rather than `NAVIC_VERIFIED`.
- Enabling **Strict NavIC-only** refuses silent GPS/OS fallback and honestly reports **`NAVIC_UNAVAILABLE`**.
