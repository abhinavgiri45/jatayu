#pragma once

#include <QGeoCoordinate>
#include <QList>
#include <QString>

namespace jatayu::pc {

enum class AutomaticPositioningMode {
  NavicVerified,
  DeviceLocation,
  NavicUnavailable,
  LocationPermissionRequired
};

struct PlaceResult {
  QString id;
  QString name;
  QString displayName;
  QString category;
  QString type;
  double latitude = 0.0;
  double longitude = 0.0;
  QString source;
  QString attribution;
};

struct RouteStep {
  QString instruction;
  double distanceMeters = 0.0;
  double durationSeconds = 0.0;
  QString maneuverType;
  double latitude = 0.0;
  double longitude = 0.0;
};

struct RouteOption {
  QString id;
  QString summary;
  QString profile;
  double distanceMeters = 0.0;
  double durationSeconds = 0.0;
  QList<QGeoCoordinate> geometry;
  QList<RouteStep> steps;
};

inline QString modeToString(AutomaticPositioningMode mode) {
  switch (mode) {
    case AutomaticPositioningMode::NavicVerified:
      return QStringLiteral("NAVIC_VERIFIED");
    case AutomaticPositioningMode::DeviceLocation:
      return QStringLiteral("DEVICE_LOCATION");
    case AutomaticPositioningMode::LocationPermissionRequired:
      return QStringLiteral("LOCATION_PERMISSION_REQUIRED");
    case AutomaticPositioningMode::NavicUnavailable:
    default:
      return QStringLiteral("NAVIC_UNAVAILABLE");
  }
}

}  // namespace jatayu::pc
