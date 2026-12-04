#pragma once

#include <QDateTime>
#include <QGeoPositionInfo>
#include <QGeoPositionInfoSource>
#include <QObject>
#include "core/Types.hpp"

namespace jatayu::pc {

/**
 * Native Windows / Qt 6 Location Provider.
 *
 * Uses QGeoPositionInfoSource (native Windows Location platform on Windows 10+)
 * automatically without requiring users to register external receivers.
 *
 * IMPORTANT NAVIC HONESTY RULE:
 * Because Windows Location services do not expose per-constellation IRNSS/NavIC
 * verification, ordinary OS fixes classify as DEVICE_LOCATION rather than
 * NAVIC_VERIFIED. When requireNavicOnly is enabled, GPS/OS fallback is never
 * silently substituted.
 */
class WindowsLocationProvider : public QObject {
  Q_OBJECT
 public:
  explicit WindowsLocationProvider(QObject* parent = nullptr);

  void startAutomaticPositioning();
  void requestSingleUpdate();
  void stop();

  void setRequireNavicOnly(bool enabled);
  bool requireNavicOnly() const { return requireNavicOnly_; }

  AutomaticPositioningMode mode() const { return mode_; }
  QString statusLabel() const { return statusLabel_; }
  QString statusReason() const { return statusReason_; }
  bool hasPosition() const { return hasPosition_; }
  double latitude() const { return latitude_; }
  double longitude() const { return longitude_; }
  double accuracyMeters() const { return accuracyMeters_; }
  bool isStale() const { return isStale_; }

  // Exposed for deterministic automated testing of OS error & fix states.
  void injectPositionForTest(const QGeoPositionInfo& info);
  void injectErrorForTest(QGeoPositionInfoSource::Error error);

 signals:
  void stateChanged();

 private slots:
  void onPositionUpdated(const QGeoPositionInfo& info);
  void onPositionError(QGeoPositionInfoSource::Error error);

 private:
  void evaluateState();

  QGeoPositionInfoSource* source_ = nullptr;
  bool requireNavicOnly_ = false;
  bool permissionDenied_ = false;
  bool serviceUnavailable_ = false;
  bool hasPosition_ = false;
  bool isStale_ = false;
  double latitude_ = 0.0;
  double longitude_ = 0.0;
  double accuracyMeters_ = -1.0;
  QDateTime lastTimestamp_;

  AutomaticPositioningMode mode_ = AutomaticPositioningMode::NavicUnavailable;
  QString statusLabel_ = QStringLiteral("Checking location...");
  QString statusReason_;
};

}  // namespace jatayu::pc
