#pragma once

#include <QGeoCoordinate>
#include <QObject>
#include <QTimer>
#include <QVariantList>
#include "core/AppSettings.hpp"
#include "core/Types.hpp"
#include "location/WindowsLocationProvider.hpp"
#include "networking/JatayuApiClient.hpp"

namespace jatayu::pc {

class NavigationController : public QObject {
  Q_OBJECT
  Q_PROPERTY(QString searchQuery READ searchQuery WRITE setSearchQuery NOTIFY searchQueryChanged)
  Q_PROPERTY(QVariantList suggestions READ suggestions NOTIFY suggestionsChanged)
  Q_PROPERTY(bool searchLoading READ searchLoading NOTIFY searchStateChanged)
  Q_PROPERTY(QString searchError READ searchError NOTIFY searchStateChanged)
  Q_PROPERTY(QString searchEmptyMessage READ searchEmptyMessage NOTIFY searchStateChanged)

  Q_PROPERTY(bool hasSelectedPlace READ hasSelectedPlace NOTIFY selectedPlaceChanged)
  Q_PROPERTY(QString selectedPlaceName READ selectedPlaceName NOTIFY selectedPlaceChanged)
  Q_PROPERTY(QString selectedPlaceAddress READ selectedPlaceAddress NOTIFY selectedPlaceChanged)
  Q_PROPERTY(double selectedLat READ selectedLat NOTIFY selectedPlaceChanged)
  Q_PROPERTY(double selectedLon READ selectedLon NOTIFY selectedPlaceChanged)

  Q_PROPERTY(bool directionsOpen READ directionsOpen WRITE setDirectionsOpen NOTIFY directionsStateChanged)
  Q_PROPERTY(QString originQuery READ originQuery WRITE setOriginQuery NOTIFY originChanged)
  Q_PROPERTY(QVariantList originSuggestions READ originSuggestions NOTIFY originChanged)
  Q_PROPERTY(QString originLabel READ originLabel NOTIFY originChanged)
  Q_PROPERTY(double originLat READ originLat NOTIFY originChanged)
  Q_PROPERTY(double originLon READ originLon NOTIFY originChanged)
  Q_PROPERTY(bool hasOrigin READ hasOrigin NOTIFY originChanged)

  Q_PROPERTY(QString travelProfile READ travelProfile WRITE setTravelProfile NOTIFY directionsStateChanged)
  Q_PROPERTY(QVariantList routes READ routes NOTIFY routesChanged)
  Q_PROPERTY(int selectedRouteIndex READ selectedRouteIndex WRITE selectRoute NOTIFY routesChanged)
  Q_PROPERTY(QVariantList activeRouteGeometry READ activeRouteGeometry NOTIFY routesChanged)
  Q_PROPERTY(QVariantList activeRouteSteps READ activeRouteSteps NOTIFY routesChanged)
  Q_PROPERTY(bool routeLoading READ routeLoading NOTIFY directionsStateChanged)
  Q_PROPERTY(QString routeError READ routeError NOTIFY directionsStateChanged)

  Q_PROPERTY(bool navigating READ navigating NOTIFY navigationStateChanged)
  Q_PROPERTY(QString nextInstruction READ nextInstruction NOTIFY navigationStateChanged)
  Q_PROPERTY(double remainingDistanceMeters READ remainingDistanceMeters NOTIFY navigationStateChanged)
  Q_PROPERTY(double remainingDurationSeconds READ remainingDurationSeconds NOTIFY navigationStateChanged)

  Q_PROPERTY(QString locationMode READ locationMode NOTIFY locationChanged)
  Q_PROPERTY(QString locationStatusLabel READ locationStatusLabel NOTIFY locationChanged)
  Q_PROPERTY(QString locationReason READ locationReason NOTIFY locationChanged)
  Q_PROPERTY(bool hasLocation READ hasLocation NOTIFY locationChanged)
  Q_PROPERTY(double userLat READ userLat NOTIFY locationChanged)
  Q_PROPERTY(double userLon READ userLon NOTIFY locationChanged)
  Q_PROPERTY(bool requireNavicOnly READ requireNavicOnly WRITE setRequireNavicOnly NOTIFY locationChanged)

  Q_PROPERTY(bool showIndiaBoundary READ showIndiaBoundary WRITE setShowIndiaBoundary NOTIFY mapPreferencesChanged)
  Q_PROPERTY(QVariantList indiaBoundaryPolygons READ indiaBoundaryPolygons CONSTANT)
  Q_PROPERTY(QString apiBaseUrl READ apiBaseUrl WRITE setApiBaseUrl NOTIFY apiStatusChanged)
  Q_PROPERTY(bool apiConnected READ apiConnected NOTIFY apiStatusChanged)
  Q_PROPERTY(QString apiStatusText READ apiStatusText NOTIFY apiStatusChanged)

 public:
  explicit NavigationController(const QString& boundaryGeoJsonPath = QStringLiteral(":/assets/india-boundary.geojson"),
                                QObject* parent = nullptr);

  QString searchQuery() const { return searchQuery_; }
  void setSearchQuery(const QString& q);
  QVariantList suggestions() const { return suggestions_; }
  bool searchLoading() const { return searchLoading_; }
  QString searchError() const { return searchError_; }
  QString searchEmptyMessage() const { return searchEmptyMessage_; }

  bool hasSelectedPlace() const { return hasSelectedPlace_; }
  QString selectedPlaceName() const { return selectedPlace_.name; }
  QString selectedPlaceAddress() const { return selectedPlace_.displayName; }
  double selectedLat() const { return selectedPlace_.latitude; }
  double selectedLon() const { return selectedPlace_.longitude; }

  bool directionsOpen() const { return directionsOpen_; }
  void setDirectionsOpen(bool open);
  QString originQuery() const { return originQuery_; }
  void setOriginQuery(const QString& q);
  QVariantList originSuggestions() const { return originSuggestions_; }
  QString originLabel() const { return originLabel_; }
  double originLat() const { return originLat_; }
  double originLon() const { return originLon_; }
  bool hasOrigin() const { return hasOrigin_; }

  QString travelProfile() const { return travelProfile_; }
  void setTravelProfile(const QString& profile);
  QVariantList routes() const { return routeVariantList_; }
  int selectedRouteIndex() const { return selectedRouteIndex_; }
  Q_INVOKABLE void selectRoute(int index);
  QVariantList activeRouteGeometry() const;
  QVariantList activeRouteSteps() const;
  bool routeLoading() const { return routeLoading_; }
  QString routeError() const { return routeError_; }

  bool navigating() const { return navigating_; }
  QString nextInstruction() const;
  double remainingDistanceMeters() const;
  double remainingDurationSeconds() const;

  QString locationMode() const { return modeToString(location_.mode()); }
  QString locationStatusLabel() const { return location_.statusLabel(); }
  QString locationReason() const { return location_.statusReason(); }
  bool hasLocation() const { return location_.hasPosition() && !location_.requireNavicOnly(); }
  double userLat() const { return location_.latitude(); }
  double userLon() const { return location_.longitude(); }
  bool requireNavicOnly() const { return location_.requireNavicOnly(); }
  void setRequireNavicOnly(bool enabled);

  bool showIndiaBoundary() const { return showIndiaBoundary_; }
  void setShowIndiaBoundary(bool visible);
  QVariantList indiaBoundaryPolygons() const { return indiaBoundaryPolygons_; }

  QString apiBaseUrl() const { return api_.baseUrl(); }
  void setApiBaseUrl(const QString& url);
  bool apiConnected() const { return apiConnected_; }
  QString apiStatusText() const { return apiStatusText_; }

  Q_INVOKABLE void start();
  Q_INVOKABLE void submitSearch();
  Q_INVOKABLE void selectSuggestion(int index);
  Q_INVOKABLE void selectOriginSuggestion(int index);
  Q_INVOKABLE void submitOriginSearch();
  Q_INVOKABLE void useCurrentLocationAsOrigin();
  Q_INVOKABLE void swapEndpoints();
  Q_INVOKABLE void reverseGeocodePoint(double lat, double lon);
  Q_INVOKABLE void calculateRoutes();
  Q_INVOKABLE void startNavigation();
  Q_INVOKABLE void exitNavigation();
  Q_INVOKABLE void clearDestination();
  Q_INVOKABLE void requestLocationUpdate();
  Q_INVOKABLE void checkBackendHealth();
  Q_INVOKABLE void saveWindowAndMapState(int width, int height, double lat, double lon, double zoom);
  Q_INVOKABLE double savedCenterLat() const { return settings_.lastCenterLat(); }
  Q_INVOKABLE double savedCenterLon() const { return settings_.lastCenterLon(); }
  Q_INVOKABLE double savedZoom() const { return settings_.lastZoom(); }
  Q_INVOKABLE int savedWindowWidth() const { return settings_.windowWidth(); }
  Q_INVOKABLE int savedWindowHeight() const { return settings_.windowHeight(); }

  WindowsLocationProvider* locationProviderForTest() { return &location_; }
  JatayuApiClient* apiClientForTest() { return &api_; }

 signals:
  void searchQueryChanged();
  void suggestionsChanged();
  void searchStateChanged();
  void selectedPlaceChanged();
  void directionsStateChanged();
  void originChanged();
  void routesChanged();
  void navigationStateChanged();
  void locationChanged();
  void mapPreferencesChanged();
  void apiStatusChanged();
  void centerMapRequested(double lat, double lon, double zoom);

 private:
  void loadIndiaBoundary(const QString& resourcePath);
  void triggerSearch(bool isOriginSearch);

  AppSettings settings_;
  WindowsLocationProvider location_;
  JatayuApiClient api_;

  QTimer searchDebounce_;
  QTimer originDebounce_;
  bool searchForOriginPending_ = false;
  bool skipNextSearch_ = false;
  bool skipNextOriginSearch_ = false;

  QString searchQuery_;
  QList<PlaceResult> rawSuggestions_;
  QVariantList suggestions_;
  bool searchLoading_ = false;
  QString searchError_;
  QString searchEmptyMessage_;

  bool hasSelectedPlace_ = false;
  PlaceResult selectedPlace_;

  bool directionsOpen_ = false;
  QString originQuery_;
  QList<PlaceResult> rawOriginSuggestions_;
  QVariantList originSuggestions_;
  QString originLabel_;
  double originLat_ = 0.0;
  double originLon_ = 0.0;
  bool hasOrigin_ = false;

  QString travelProfile_ = QStringLiteral("driving");
  QList<RouteOption> rawRoutes_;
  QVariantList routeVariantList_;
  int selectedRouteIndex_ = 0;
  bool routeLoading_ = false;
  QString routeError_;
  bool navigating_ = false;

  bool showIndiaBoundary_ = true;
  QVariantList indiaBoundaryPolygons_;
  bool apiConnected_ = false;
  QString apiStatusText_ = QStringLiteral("Checking backend...");
  bool autoCenteredOnce_ = false;
};

}  // namespace jatayu::pc
