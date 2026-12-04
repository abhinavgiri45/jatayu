#include "jatayu/PositionProvider.hpp"

namespace jatayu::positioning {

/**
 * Reference Qt / Windows OS positioning adapter evaluation stub for Milestone 3.
 * Demonstrates exact state classification without fabricating NavIC verification
 * on operating systems that do not expose IRNSS constellation usage.
 */
class OsLocationAdapter final : public PositionProvider {
 public:
  void setRequireNavicOnly(bool enabled) override {
    requireNavicOnly_ = enabled;
    recomputeState();
  }

  void startAutomaticPositioning() override {
    // In Milestone 3 (Qt 6), this binds QGeoPositionInfoSource::createDefaultSource()
    // and QGeoSatelliteInfoSource::createDefaultSource() where supported by the OS.
    recomputeState();
  }

  void stop() override {
    latestFix_.reset();
    recomputeState();
  }

  AutomaticPositioningState currentState() const override { return state_; }

  void applyOsFix(const GeoCoordinate& coord, bool permissionGranted) {
    permissionGranted_ = permissionGranted;
    if (permissionGranted) {
      latestFix_ = coord;
    } else {
      latestFix_.reset();
    }
    recomputeState();
  }

 private:
  void recomputeState() {
    if (!permissionGranted_) {
      state_ = {AutomaticPositioningMode::LOCATION_PERMISSION_REQUIRED,
                std::nullopt,
                false,
                0,
                0,
                "Allow location",
                "Operating system location permission is required."};
      return;
    }

    if (requireNavicOnly_) {
      state_ = {AutomaticPositioningMode::NAVIC_UNAVAILABLE,
                std::nullopt,
                false,
                0,
                0,
                "NavIC Unavailable",
                "Windows/OS location services do not verify NavIC-only satellite participation. "
                "Generic device location was not substituted."};
      return;
    }

    if (latestFix_.has_value()) {
      state_ = {AutomaticPositioningMode::DEVICE_LOCATION,
                latestFix_,
                false,
                0,
                0,
                "Device Location",
                "Using built-in OS location service. Constellation-level NavIC verification is "
                "not exposed by the desktop OS."};
      return;
    }

    state_ = {AutomaticPositioningMode::NAVIC_UNAVAILABLE,
              std::nullopt,
              false,
              0,
              0,
              "NavIC Unavailable",
              "Waiting for OS location service fix."};
  }

  bool permissionGranted_ = true;
  bool requireNavicOnly_ = false;
  std::optional<GeoCoordinate> latestFix_;
  AutomaticPositioningState state_;
};

}  // namespace jatayu::positioning
