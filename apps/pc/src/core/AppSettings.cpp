#include "core/AppSettings.hpp"

#include <QCoreApplication>
#include <QProcessEnvironment>
#include <QSettings>

namespace jatayu::pc {

AppSettings::AppSettings(const QString& organization, const QString& application)
    : org_(organization.isEmpty()
               ? (QCoreApplication::organizationName().isEmpty() ? QStringLiteral("JATAYU")
                                                                 : QCoreApplication::organizationName())
               : organization),
      app_(application.isEmpty()
               ? (QCoreApplication::applicationName().isEmpty() ? QStringLiteral("JatayuDesktop")
                                                                : QCoreApplication::applicationName())
               : application) {}

QString AppSettings::apiBaseUrl() const {
  const QString envUrl =
      QProcessEnvironment::systemEnvironment().value(QStringLiteral("JATAYU_API_BASE_URL")).trimmed();
  if (!envUrl.isEmpty()) {
    return envUrl;
  }
  QSettings settings(org_, app_);
  return settings
      .value(QStringLiteral("network/apiBaseUrl"),
             QStringLiteral("https://jatayu-api.abhinavgiri370.workers.dev"))
      .toString();
}

void AppSettings::setApiBaseUrl(const QString& url) {
  QSettings settings(org_, app_);
  settings.setValue(QStringLiteral("network/apiBaseUrl"), url.trimmed());
}

double AppSettings::lastCenterLat() const {
  QSettings settings(org_, app_);
  return settings.value(QStringLiteral("map/centerLat"), 22.5937).toDouble();
}

double AppSettings::lastCenterLon() const {
  QSettings settings(org_, app_);
  return settings.value(QStringLiteral("map/centerLon"), 78.9629).toDouble();
}

double AppSettings::lastZoom() const {
  QSettings settings(org_, app_);
  return settings.value(QStringLiteral("map/zoom"), 5.0).toDouble();
}

void AppSettings::saveMapView(double lat, double lon, double zoom) {
  QSettings settings(org_, app_);
  settings.setValue(QStringLiteral("map/centerLat"), lat);
  settings.setValue(QStringLiteral("map/centerLon"), lon);
  settings.setValue(QStringLiteral("map/zoom"), zoom);
}

int AppSettings::windowWidth() const {
  QSettings settings(org_, app_);
  return qMax(640, settings.value(QStringLiteral("window/width"), 1280).toInt());
}

int AppSettings::windowHeight() const {
  QSettings settings(org_, app_);
  return qMax(480, settings.value(QStringLiteral("window/height"), 800).toInt());
}

void AppSettings::saveWindowSize(int width, int height) {
  QSettings settings(org_, app_);
  settings.setValue(QStringLiteral("window/width"), width);
  settings.setValue(QStringLiteral("window/height"), height);
}

bool AppSettings::showIndiaBoundary() const {
  QSettings settings(org_, app_);
  return settings.value(QStringLiteral("map/showIndiaBoundary"), true).toBool();
}

void AppSettings::setShowIndiaBoundary(bool enabled) {
  QSettings settings(org_, app_);
  settings.setValue(QStringLiteral("map/showIndiaBoundary"), enabled);
}

bool AppSettings::requireNavicOnly() const {
  QSettings settings(org_, app_);
  return settings.value(QStringLiteral("location/requireNavicOnly"), false).toBool();
}

void AppSettings::setRequireNavicOnly(bool enabled) {
  QSettings settings(org_, app_);
  settings.setValue(QStringLiteral("location/requireNavicOnly"), enabled);
}

}  // namespace jatayu::pc
