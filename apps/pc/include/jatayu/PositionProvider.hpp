#pragma once

#include <cstdint>
#include <optional>
#include <string>

namespace jatayu::positioning {

enum class AutomaticPositioningMode {
  NAVIC_VERIFIED,
  DEVICE_LOCATION,
  NAVIC_UNAVAILABLE,
  LOCATION_PERMISSION_REQUIRED
};

struct GeoCoordinate {
  double latitude = 0.0;
  double longitude = 0.0;
  std::optional<double> accuracyMeters;
  std::int64_t timestampEpochMs = 0;
};

struct AutomaticPositioningState {
  AutomaticPositioningMode mode = AutomaticPositioningMode::NAVIC_UNAVAILABLE;
  std::optional<GeoCoordinate> coordinates;
  bool navicOnlyVerified = false;
  int navicSatellitesUsedInFix = 0;
  int otherConstellationsUsedInFix = 0;
  std::string statusLabel;
  std::string reason;
};

/**
 * Cross-platform C++ PositionProvider interface for JATAYU PC (Qt 6 / Windows / Linux).
 *
 * Note on Windows Location Platform:
 * Windows.Devices.Geolocation::Geolocator exposes PositionSource (Satellite/WiFi/IP)
 * but does not expose per-constellation IRNSS/NavIC verification. Therefore, standard
 * Windows location fixes classify honestly as DEVICE_LOCATION rather than NAVIC_VERIFIED.
 *
 * Licence: GNU GPL-3.0-or-later
 */
class PositionProvider {
 public:
  virtual ~PositionProvider() = default;
  virtual void setRequireNavicOnly(bool enabled) = 0;
  virtual void startAutomaticPositioning() = 0;
  virtual void stop() = 0;
  virtual AutomaticPositioningState currentState() const = 0;
};

}  // namespace jatayu::positioning
