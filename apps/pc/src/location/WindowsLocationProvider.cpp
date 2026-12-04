#include "location/WindowsLocationProvider.hpp"

#include <QtMath>

namespace jatayu::pc {

WindowsLocationProvider::WindowsLocationProvider(QObject* parent) : QObject(parent) {
  source_ = QGeoPositionInfoSource::createDefaultSource(this);
  if (!source_) {
    serviceUnavailable_ = true;
    evaluateState();
    return;
  }

  source_->setUpdateInterval(5000);
  connect(source_, &QGeoPositionInfoSource::positionUpdated, this,
          &WindowsLocationProvider::onPositionUpdated);
  connect(source_, &QGeoPositionInfoSource::errorOccurred, this,
          &WindowsLocationProvider::onPositionError);
  evaluateState();
}

void WindowsLocationProvider::startAutomaticPositioning() {
  if (!source_) {
    serviceUnavailable_ = true;
    evaluateState();
    return;
  }
  serviceUnavailable_ = false;
  source_->requestUpdate(10000);
  source_->startUpdates();
}

void WindowsLocationProvider::requestSingleUpdate() {
  if (!source_) {
    serviceUnavailable_ = true;
    evaluateState();
    return;
  }
  serviceUnavailable_ = false;
  permissionDenied_ = false;
  source_->requestUpdate(10000);
}

void WindowsLocationProvider::stop() {
  if (source_) {
    source_->stopUpdates();
  }
}

void WindowsLocationProvider::setRequireNavicOnly(bool enabled) {
  requireNavicOnly_ = enabled;
  evaluateState();
}

void WindowsLocationProvider::injectPositionForTest(const QGeoPositionInfo& info) {
  onPositionUpdated(info);
}

void WindowsLocationProvider::injectErrorForTest(QGeoPositionInfoSource::Error error) {
  onPositionError(error);
}

void WindowsLocationProvider::onPositionUpdated(const QGeoPositionInfo& info) {
  if (!info.isValid() || !info.coordinate().isValid()) {
    return;
  }

  const double lat = info.coordinate().latitude();
  const double lon = info.coordinate().longitude();
  if (!qIsFinite(lat) || !qIsFinite(lon) || lat < -90.0 || lat > 90.0 || lon < -180.0 ||
      lon > 180.0) {
    return;
  }

  permissionDenied_ = false;
  serviceUnavailable_ = false;
  hasPosition_ = true;
  latitude_ = lat;
  longitude_ = lon;
  accuracyMeters_ = info.hasAttribute(QGeoPositionInfo::HorizontalAccuracy)
                        ? info.attribute(QGeoPositionInfo::HorizontalAccuracy)
                        : -1.0;
  lastTimestamp_ = info.timestamp().isValid() ? info.timestamp() : QDateTime::currentDateTimeUtc();
  isStale_ = lastTimestamp_.secsTo(QDateTime::currentDateTimeUtc()) > 60;
  evaluateState();
}

void WindowsLocationProvider::onPositionError(QGeoPositionInfoSource::Error error) {
  if (error == QGeoPositionInfoSource::AccessError) {
    permissionDenied_ = true;
    hasPosition_ = false;
  } else if (error == QGeoPositionInfoSource::ClosedError ||
             error == QGeoPositionInfoSource::UnknownSourceError) {
    serviceUnavailable_ = true;
  }
  evaluateState();
}

void WindowsLocationProvider::evaluateState() {
  if (permissionDenied_) {
    mode_ = AutomaticPositioningMode::LocationPermissionRequired;
    statusLabel_ = QStringLiteral("Allow location");
    statusReason_ = QStringLiteral(
        "Windows location permission is denied or disabled in Privacy & Security settings.");
    emit stateChanged();
    return;
  }

  if (requireNavicOnly_) {
    mode_ = AutomaticPositioningMode::NavicUnavailable;
    statusLabel_ = QStringLiteral("NavIC Unavailable");
    statusReason_ = QStringLiteral(
        "Strict NavIC-only mode active: Windows location services do not expose NavIC constellation "
        "verification. Generic OS location was not silently substituted.");
    emit stateChanged();
    return;
  }

  if (hasPosition_) {
    mode_ = AutomaticPositioningMode::DeviceLocation;
    if (isStale_) {
      statusLabel_ = QStringLiteral("Device Location (Stale)");
    } else if (accuracyMeters_ > 500.0) {
      statusLabel_ = QStringLiteral("Device Location (Low Accuracy)");
    } else {
      statusLabel_ = QStringLiteral("Device Location");
    }
    statusReason_ = QStringLiteral(
        "Using built-in Windows location service. Constellation-level NavIC verification is not "
        "exposed by the OS.");
    emit stateChanged();
    return;
  }

  mode_ = AutomaticPositioningMode::NavicUnavailable;
  statusLabel_ =
      serviceUnavailable_ ? QStringLiteral("Location Unavailable") : QStringLiteral("Locating...");
  statusReason_ = serviceUnavailable_
                      ? QStringLiteral(
                            "Windows location service or GNSS hardware sensor is unavailable on this PC.")
                      : QStringLiteral("Waiting for built-in Windows location service response.");
  emit stateChanged();
}

}  // namespace jatayu::pc
