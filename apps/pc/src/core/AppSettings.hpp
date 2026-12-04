#pragma once

#include <QString>

namespace jatayu::pc {

class AppSettings {
 public:
  explicit AppSettings(const QString& organization = QString(),
                       const QString& application = QString());

  QString apiBaseUrl() const;
  void setApiBaseUrl(const QString& url);

  double lastCenterLat() const;
  double lastCenterLon() const;
  double lastZoom() const;
  void saveMapView(double lat, double lon, double zoom);

  int windowWidth() const;
  int windowHeight() const;
  void saveWindowSize(int width, int height);

  bool showIndiaBoundary() const;
  void setShowIndiaBoundary(bool enabled);

  bool requireNavicOnly() const;
  void setRequireNavicOnly(bool enabled);

 private:
  QString org_;
  QString app_;
};

}  // namespace jatayu::pc
