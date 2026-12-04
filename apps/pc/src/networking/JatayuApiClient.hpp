#pragma once

#include <QNetworkAccessManager>
#include <QObject>
#include <QString>
#include "core/Types.hpp"

namespace jatayu::pc {

class JatayuApiClient : public QObject {
  Q_OBJECT
 public:
  explicit JatayuApiClient(const QString& baseUrl, QObject* parent = nullptr);

  QString baseUrl() const { return baseUrl_; }
  void setBaseUrl(const QString& url);

  void checkHealth();
  void searchPlaces(const QString& query, int limit = 6, double biasLat = 0.0, double biasLon = 0.0,
                    bool useBias = false);
  void reverseGeocode(double latitude, double longitude);
  void calculateRoutes(double originLat, double originLon, double destLat, double destLon,
                       const QString& profile = QStringLiteral("driving"),
                       bool alternatives = true);

 signals:
  void healthResult(bool ok, const QString& version, const QString& errorMessage);
  void searchCompleted(const QString& query, const QList<jatayu::pc::PlaceResult>& results,
                       const QString& notice);
  void searchFailed(const QString& errorMessage);
  void reverseGeocodeCompleted(bool found, const jatayu::pc::PlaceResult& place,
                               const QString& notice);
  void reverseGeocodeFailed(const QString& errorMessage);
  void routesCompleted(const QList<jatayu::pc::RouteOption>& routes, const QString& notice);
  void routesFailed(const QString& errorMessage);

 private:
  void attachTimeout(QNetworkReply* reply, int timeoutMs = 8000);

  QString baseUrl_;
  QNetworkAccessManager nam_;
  int activeSearchSeq_ = 0;
};

}  // namespace jatayu::pc
