# JATAYU — Automatic Device-Based NavIC Positioning Report

**Date:** 2026-12-04  
**Repository:** https://github.com/abhinavgiri45/jatayu (`main`)  
**Expenditure:** ₹0  

---

## 1. Platform Capability Investigation & Limitations

| Platform | Available APIs Investigated | NavIC (IRNSS) Verification Capability | Honest Limitation |
| --- | --- | --- | --- |
| **Web Browsers (`apps/web`)** | W3C Geolocation API (`navigator.geolocation`) + Permissions API (`navigator.permissions`) | **None** | W3C Geolocation exposes coordinates, accuracy, altitude, heading, and speed only—no satellite constellation IDs (`IRNSS` / `GPS` / `GLONASS`). Browser fixes always classify as `DEVICE_LOCATION` (never `NAVIC_VERIFIED`). |
| **Windows 10 PC (`apps/pc`)** | Windows Geolocation Service (`lfsvc`, tested `Running`) + `Windows.Devices.Geolocation.Geolocator` / Qt 6 `QGeoPositionInfoSource` & `QGeoSatelliteInfoSource` | **Not Exposed on Standard Windows Host** | Local inspection confirmed `0` PnP GNSS sensors on this Windows 10 Pro workstation (`Wi-Fi`/`IP` fallback). WinRT `PositionSource` reports `Satellite`/`WiFi`/`IPAddress`, not per-constellation NavIC verification. |
| **Android (`apps/android`)** | `LocationManager` + `GnssStatus.Callback` (API 24+) + `GnssStatus.CONSTELLATION_IRNSS` (`7`, API 29+) + `usedInFix(int)` | **Supported on Compatible Hardware (API 29+)** | Requires physical Android 10+ device with NavIC-capable RF/baseband SoC and compliant OEM GNSS HAL mapping; some OEMs omit `CONSTELLATION_IRNSS` in `GnssStatus`. Regional NavIC footprint (~1,500 km around India) also affects `usedInFix`. |

---

## 2. Shared 4-State Positioning Model

Implemented identically across `@jatayu/api-contracts`, `@jatayu/shared` (`evaluateAutomaticPositioning`), Web (`usePositioning`), Android Java (`PositioningState`, `AndroidGnssNavicDetector`), and PC C++ (`PositionProvider`, `OsLocationAdapter`):

1. **`NAVIC_VERIFIED`** — NavIC participation verified using genuine device constellation data (`constellationType == CONSTELLATION_IRNSS` and `usedInFix == true`). Distinguishes `navicOnlyVerified` (`otherConstellationsUsedInFix == 0`) from multi-GNSS fixes.
2. **`DEVICE_LOCATION`** — Built-in device/browser location succeeded, but NavIC participation cannot be verified. Never labelled as a NavIC fix.
3. **`NAVIC_UNAVAILABLE`** — NavIC cannot currently be established, or **Strict NavIC-Only Mode** is enabled on a platform that cannot verify NavIC-only fixes (never silently substitutes US GPS).
4. **`LOCATION_PERMISSION_REQUIRED`** — User location permission is needed or denied.

---

## 3. Device Test Records & Verification Status

### 3.1 Tested Environment 1: Web Browser (Headless Chrome on Windows 10 Pro)
- **Device Model / OS:** Intel Core i5-2400 desktop / Windows 10 Pro 64-bit (`10.0.19045`)
- **GNSS Capabilities Exposed:** Browser Geolocation API (`navigator.geolocation` + Permissions API); `0` satellite constellation IDs exposed
- **NavIC Identifiable / Verified:** **No** (browser standard limitation)
- **Observed Results:**
  - **Permission Granted (`28.6139, 77.209, ±18m`):** Map opened automatically, centered on user location, showed blue marker and simple `"Device Location"` status pill ([01-auto-device-location.png](file:///C:/JATAYU/docs/evidence/navic-auto/01-auto-device-location.png), [02-location-status-sheet.png](file:///C:/JATAYU/docs/evidence/navic-auto/02-location-status-sheet.png)).
  - **Strict NavIC-Only Mode Enabled:** Immediately cleared generic device marker and displayed `NAVIC UNAVAILABLE` without substituting GPS ([03-navic-only-unavailable.png](file:///C:/JATAYU/docs/evidence/navic-auto/03-navic-only-unavailable.png)).
  - **Permission Denied:** Entered `LOCATION_PERMISSION_REQUIRED` with clean `"Allow location"` prompt ([04-permission-required.png](file:///C:/JATAYU/docs/evidence/navic-auto/04-permission-required.png)).

### 3.2 Tested Environment 2: Windows 10 Pro Host
- **Observed Results:** `lfsvc` running (`Manual`), `Get-PnpDevice -Class Sensor` returned `0` GNSS sensors ([05-tests-and-windows-probe.png](file:///C:/JATAYU/docs/evidence/navic-auto/05-tests-and-windows-probe.png)). Qt 6 / CMake not yet installed (`UNVERIFIED` compilation for `apps/pc/src/OsLocationAdapter.cpp`).

### 3.3 Physical Android Device Test Record
- **Status:** `BLOCKED`
- **Reason:** No physical Android device, `adb` (`False`), or Android Studio / Gradle SDK is installed or connected to this workstation. Consequently, real-device `GnssStatus.CONSTELLATION_IRNSS` observations on Android cannot be verified yet and are not fabricated.

---

## 4. Requirement Classification Matrix

| Requirement | Status | Notes & Evidence |
| --- | --- | --- |
| **Shared 4-State Positioning Abstraction (`@jatayu/shared`, `@jatayu/api-contracts`)** | `COMPLETE` | Verified with 15/15 `@jatayu/shared` and 2/2 `@jatayu/api-contracts` automated unit tests. |
| **JATAYU Web Google-Maps-Like Automatic Location (`OPEN → MAP → LOCATION`)** | `COMPLETE` | Verified in Chrome across `DEVICE_LOCATION`, `NAVIC_UNAVAILABLE` (NavIC-only), and `LOCATION_PERMISSION_REQUIRED`. |
| **Backend Separation (`services/api` never receives RF satellite signals)** | `COMPLETE` | Verified `GET /api/v1/position/status` (`11/11` API tests passing). |
| **Web & Windows Capability Investigation** | `COMPLETE` | Browser Geolocation & Windows `lfsvc`/sensor probe documented honestly with evidence. |
| **Android `LocationManager` + `GnssStatus` Positioning Abstraction** | `PARTIAL` | Java classes (`PositioningState.java`, `AndroidGnssNavicDetector.java`) implemented; Android Gradle build & real-device execution are `BLOCKED` (no Android SDK or physical device attached). |
| **PC C++ `PositionProvider` Interface** | `PARTIAL` | C++17 header/adapter (`PositionProvider.hpp`, `OsLocationAdapter.cpp`) implemented; Qt 6 / CMake build is `UNVERIFIED` until Milestone 3 toolchain installation. |
| **Physical Android NavIC Hardware Verification (`NAVIC_VERIFIED` live fix)** | `BLOCKED` | Requires physical NavIC-capable Android 10+ handset inside India coverage and Android SDK/ADB. |
