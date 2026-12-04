#include "routing/NavigationController.hpp"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QVariantMap>

namespace jatayu::pc {

NavigationController::NavigationController(const QString& boundaryGeoJsonPath, QObject* parent)
    : QObject(parent), api_(settings_.apiBaseUrl(), this) {
  showIndiaBoundary_ = settings_.showIndiaBoundary();
  location_.setRequireNavicOnly(settings_.requireNavicOnly());

  searchDebounce_.setSingleShot(true);
  searchDebounce_.setInterval(350);
  connect(&searchDebounce_, &QTimer::timeout, this, [this]() { triggerSearch(false); });

  originDebounce_.setSingleShot(true);
  originDebounce_.setInterval(350);
  connect(&originDebounce_, &QTimer::timeout, this, [this]() { triggerSearch(true); });

  connect(&location_, &WindowsLocationProvider::stateChanged, this, [this]() {
    if (hasLocation() && !hasOrigin_) {
      originLat_ = location_.latitude();
      originLon_ = location_.longitude();
      originLabel_ = location_.statusLabel();
      hasOrigin_ = true;
      emit originChanged();
    }
    if (hasLocation() && !autoCenteredOnce_ && !hasSelectedPlace_) {
      autoCenteredOnce_ = true;
      emit centerMapRequested(location_.latitude(), location_.longitude(), 13.0);
    }
    emit locationChanged();
    emit navigationStateChanged();
  });

  connect(&api_, &JatayuApiClient::healthResult, this,
          [this](bool ok, const QString& version, const QString& err) {
            apiConnected_ = ok;
            apiStatusText_ = ok ? QStringLiteral("API v%1 online").arg(version)
                                : QStringLiteral("API offline: %1").arg(err);
            emit apiStatusChanged();
          });

  connect(&api_, &JatayuApiClient::searchCompleted, this,
          [this](const QString&, const QList<PlaceResult>& results, const QString& notice) {
            searchLoading_ = false;
            searchError_.clear();

            QVariantList list;
            for (const auto& r : results) {
              QVariantMap m;
              m.insert(QStringLiteral("id"), r.id);
              m.insert(QStringLiteral("name"), r.name);
              m.insert(QStringLiteral("displayName"), r.displayName);
              m.insert(QStringLiteral("category"), r.category);
              m.insert(QStringLiteral("latitude"), r.latitude);
              m.insert(QStringLiteral("longitude"), r.longitude);
              list.append(m);
            }

            if (searchForOriginPending_) {
              rawOriginSuggestions_ = results;
              originSuggestions_ = list;
              emit originChanged();
            } else {
              rawSuggestions_ = results;
              suggestions_ = list;
              searchEmptyMessage_ =
                  results.isEmpty()
                      ? (notice.isEmpty() ? QStringLiteral("No matching places found.") : notice)
                      : QString();
              emit suggestionsChanged();
            }
            emit searchStateChanged();
          });

  connect(&api_, &JatayuApiClient::searchFailed, this, [this](const QString& err) {
    searchLoading_ = false;
    searchEmptyMessage_.clear();
    searchError_ = err;
    emit searchStateChanged();
  });

  connect(&api_, &JatayuApiClient::reverseGeocodeCompleted, this,
          [this](bool found, const PlaceResult& place, const QString&) {
            if (found) {
              selectedPlace_ = place;
            } else {
              selectedPlace_.name = QStringLiteral("Selected Point");
              selectedPlace_.displayName = QStringLiteral("%1, %2")
                                               .arg(selectedPlace_.latitude, 0, 'f', 5)
                                               .arg(selectedPlace_.longitude, 0, 'f', 5);
            }
            hasSelectedPlace_ = true;
            emit selectedPlaceChanged();
          });

  connect(&api_, &JatayuApiClient::reverseGeocodeFailed, this, [this](const QString&) {
    hasSelectedPlace_ = true;
    emit selectedPlaceChanged();
  });

  connect(&api_, &JatayuApiClient::routesCompleted, this,
          [this](const QList<RouteOption>& routes, const QString& notice) {
            routeLoading_ = false;
            rawRoutes_ = routes;
            routeVariantList_.clear();
            for (const auto& r : routes) {
              QVariantMap m;
              m.insert(QStringLiteral("id"), r.id);
              m.insert(QStringLiteral("summary"), r.summary);
              m.insert(QStringLiteral("profile"), r.profile);
              m.insert(QStringLiteral("distanceMeters"), r.distanceMeters);
              m.insert(QStringLiteral("durationSeconds"), r.durationSeconds);
              routeVariantList_.append(m);
            }
            selectedRouteIndex_ = 0;
            if (routes.isEmpty()) {
              routeError_ = notice.isEmpty()
                                ? QStringLiteral("No route available between these points.")
                                : notice;
            } else {
              routeError_.clear();
            }
            emit routesChanged();
            emit directionsStateChanged();
            emit navigationStateChanged();
          });

  connect(&api_, &JatayuApiClient::routesFailed, this, [this](const QString& err) {
    routeLoading_ = false;
    rawRoutes_.clear();
    routeVariantList_.clear();
    routeError_ = err;
    emit routesChanged();
    emit directionsStateChanged();
  });

  loadIndiaBoundary(boundaryGeoJsonPath);
}

void NavigationController::start() {
  location_.startAutomaticPositioning();
  checkBackendHealth();
}

void NavigationController::loadIndiaBoundary(const QString& resourcePath) {
  QFile f(resourcePath);
  if (!f.open(QIODevice::ReadOnly)) return;

  const QJsonDocument doc = QJsonDocument::fromJson(f.readAll());
  if (!doc.isObject()) return;

  const QJsonArray features = doc.object().value(QStringLiteral("features")).toArray();
  for (const QJsonValue& featVal : features) {
    const QJsonObject geom = featVal.toObject().value(QStringLiteral("geometry")).toObject();
    const QString type = geom.value(QStringLiteral("type")).toString();
    const QJsonArray coords = geom.value(QStringLiteral("coordinates")).toArray();

    auto extractRing = [this](const QJsonArray& ring) {
      if (ring.size() < 3) return;
      QVariantList path;
      for (const QJsonValue& ptVal : ring) {
        const QJsonArray pt = ptVal.toArray();
        if (pt.size() >= 2) {
          path.append(QVariant::fromValue(QGeoCoordinate(pt.at(1).toDouble(), pt.at(0).toDouble())));
        }
      }
      if (!path.isEmpty()) {
        indiaBoundaryPolygons_.append(QVariant::fromValue(path));
      }
    };

    if (type == QStringLiteral("Polygon") && !coords.isEmpty()) {
      extractRing(coords.at(0).toArray());
    } else if (type == QStringLiteral("MultiPolygon")) {
      for (const QJsonValue& polyVal : coords) {
        const QJsonArray poly = polyVal.toArray();
        if (!poly.isEmpty()) {
          extractRing(poly.at(0).toArray());
        }
      }
    }
  }
}

void NavigationController::setSearchQuery(const QString& q) {
  if (searchQuery_ == q) return;
  searchQuery_ = q;
  emit searchQueryChanged();

  if (skipNextSearch_) {
    skipNextSearch_ = false;
    return;
  }

  const QString trimmed = q.trimmed();
  if (trimmed.size() < 2) {
    searchDebounce_.stop();
    rawSuggestions_.clear();
    suggestions_.clear();
    searchError_.clear();
    searchEmptyMessage_.clear();
    emit suggestionsChanged();
    emit searchStateChanged();
    return;
  }
  searchDebounce_.start();
}

void NavigationController::triggerSearch(bool isOriginSearch) {
  const QString q = isOriginSearch ? originQuery_.trimmed() : searchQuery_.trimmed();
  if (q.size() < 2) return;

  searchForOriginPending_ = isOriginSearch;
  searchLoading_ = true;
  searchError_.clear();
  searchEmptyMessage_.clear();
  emit searchStateChanged();

  api_.searchPlaces(q, isOriginSearch ? 4 : 6, location_.latitude(), location_.longitude(),
                    hasLocation());
}

void NavigationController::submitSearch() {
  searchDebounce_.stop();
  triggerSearch(false);
}

void NavigationController::selectSuggestion(int index) {
  if (index < 0 || index >= rawSuggestions_.size()) return;
  selectedPlace_ = rawSuggestions_.at(index);
  hasSelectedPlace_ = true;

  skipNextSearch_ = true;
  searchQuery_ = selectedPlace_.name;
  rawSuggestions_.clear();
  suggestions_.clear();
  searchEmptyMessage_.clear();
  rawRoutes_.clear();
  routeVariantList_.clear();
  navigating_ = false;

  emit searchQueryChanged();
  emit suggestionsChanged();
  emit searchStateChanged();
  emit selectedPlaceChanged();
  emit routesChanged();
  emit navigationStateChanged();
  emit centerMapRequested(selectedPlace_.latitude, selectedPlace_.longitude, 14.0);
}

void NavigationController::setDirectionsOpen(bool open) {
  if (directionsOpen_ == open) return;
  directionsOpen_ = open;
  if (open) {
    suggestions_.clear();
    searchEmptyMessage_.clear();
    emit suggestionsChanged();
    emit searchStateChanged();
  }
  emit directionsStateChanged();
}

void NavigationController::setOriginQuery(const QString& q) {
  if (originQuery_ == q) return;
  originQuery_ = q;
  emit originChanged();

  if (skipNextOriginSearch_) {
    skipNextOriginSearch_ = false;
    return;
  }

  if (q.trimmed().size() < 2) {
    originDebounce_.stop();
    rawOriginSuggestions_.clear();
    originSuggestions_.clear();
    emit originChanged();
    return;
  }
  originDebounce_.start();
}

void NavigationController::selectOriginSuggestion(int index) {
  if (index < 0 || index >= rawOriginSuggestions_.size()) return;
  const PlaceResult& p = rawOriginSuggestions_.at(index);
  originLat_ = p.latitude;
  originLon_ = p.longitude;
  originLabel_ = p.name;
  hasOrigin_ = true;
  skipNextOriginSearch_ = true;
  originQuery_ = p.name;
  rawOriginSuggestions_.clear();
  originSuggestions_.clear();
  routeError_.clear();
  emit originChanged();
  emit directionsStateChanged();
}

void NavigationController::submitOriginSearch() {
  originDebounce_.stop();
  triggerSearch(true);
}

void NavigationController::useCurrentLocationAsOrigin() {
  location_.requestSingleUpdate();
  if (hasLocation()) {
    originLat_ = location_.latitude();
    originLon_ = location_.longitude();
    originLabel_ = location_.statusLabel();
    hasOrigin_ = true;
    skipNextOriginSearch_ = true;
    originQuery_ = originLabel_;
    originSuggestions_.clear();
    emit originChanged();
  }
}

void NavigationController::swapEndpoints() {
  if (!hasOrigin_ || !hasSelectedPlace_) return;
  const double prevOriginLat = originLat_;
  const double prevOriginLon = originLon_;
  const QString prevOriginName = originLabel_;

  originLat_ = selectedPlace_.latitude;
  originLon_ = selectedPlace_.longitude;
  originLabel_ = selectedPlace_.name;
  skipNextOriginSearch_ = true;
  originQuery_ = selectedPlace_.name;

  selectedPlace_.latitude = prevOriginLat;
  selectedPlace_.longitude = prevOriginLon;
  selectedPlace_.name = prevOriginName;
  selectedPlace_.displayName = prevOriginName;
  skipNextSearch_ = true;
  searchQuery_ = prevOriginName;

  rawRoutes_.clear();
  routeVariantList_.clear();
  emit originChanged();
  emit selectedPlaceChanged();
  emit searchQueryChanged();
  emit routesChanged();
}

void NavigationController::reverseGeocodePoint(double lat, double lon) {
  if (navigating_) return;
  selectedPlace_ = PlaceResult{};
  selectedPlace_.name = QStringLiteral("Dropped Pin");
  selectedPlace_.displayName =
      QStringLiteral("%1, %2").arg(lat, 0, 'f', 5).arg(lon, 0, 'f', 5);
  selectedPlace_.latitude = lat;
  selectedPlace_.longitude = lon;
  hasSelectedPlace_ = true;
  suggestions_.clear();
  emit suggestionsChanged();
  emit selectedPlaceChanged();
  api_.reverseGeocode(lat, lon);
}

void NavigationController::setTravelProfile(const QString& profile) {
  const QString clean = profile == QStringLiteral("walking") ? QStringLiteral("walking")
                                                             : QStringLiteral("driving");
  if (travelProfile_ == clean) return;
  travelProfile_ = clean;
  emit directionsStateChanged();
}

void NavigationController::calculateRoutes() {
  if (!hasOrigin_ || !hasSelectedPlace_) {
    routeError_ = QStringLiteral("Select both a starting point and a destination.");
    emit directionsStateChanged();
    return;
  }
  routeLoading_ = true;
  routeError_.clear();
  emit directionsStateChanged();
  api_.calculateRoutes(originLat_, originLon_, selectedPlace_.latitude, selectedPlace_.longitude,
                       travelProfile_, true);
}

void NavigationController::selectRoute(int index) {
  if (index < 0 || index >= rawRoutes_.size()) return;
  selectedRouteIndex_ = index;
  emit routesChanged();
  emit navigationStateChanged();
}

QVariantList NavigationController::activeRouteGeometry() const {
  QVariantList out;
  if (selectedRouteIndex_ >= 0 && selectedRouteIndex_ < rawRoutes_.size()) {
    for (const auto& pt : rawRoutes_.at(selectedRouteIndex_).geometry) {
      out.append(QVariant::fromValue(pt));
    }
  }
  return out;
}

QVariantList NavigationController::activeRouteSteps() const {
  QVariantList out;
  if (selectedRouteIndex_ >= 0 && selectedRouteIndex_ < rawRoutes_.size()) {
    for (const auto& s : rawRoutes_.at(selectedRouteIndex_).steps) {
      QVariantMap m;
      m.insert(QStringLiteral("instruction"), s.instruction);
      m.insert(QStringLiteral("distanceMeters"), s.distanceMeters);
      m.insert(QStringLiteral("durationSeconds"), s.durationSeconds);
      out.append(m);
    }
  }
  return out;
}

void NavigationController::startNavigation() {
  if (rawRoutes_.isEmpty()) return;
  navigating_ = true;
  directionsOpen_ = false;
  emit directionsStateChanged();
  emit navigationStateChanged();
}

void NavigationController::exitNavigation() {
  navigating_ = false;
  emit navigationStateChanged();
}

void NavigationController::clearDestination() {
  hasSelectedPlace_ = false;
  selectedPlace_ = PlaceResult{};
  skipNextSearch_ = true;
  searchQuery_.clear();
  rawSuggestions_.clear();
  suggestions_.clear();
  searchError_.clear();
  searchEmptyMessage_.clear();
  rawRoutes_.clear();
  routeVariantList_.clear();
  routeError_.clear();
  directionsOpen_ = false;
  navigating_ = false;
  emit searchQueryChanged();
  emit suggestionsChanged();
  emit searchStateChanged();
  emit selectedPlaceChanged();
  emit directionsStateChanged();
  emit routesChanged();
  emit navigationStateChanged();
}

QString NavigationController::nextInstruction() const {
  if (selectedRouteIndex_ >= 0 && selectedRouteIndex_ < rawRoutes_.size()) {
    const auto& r = rawRoutes_.at(selectedRouteIndex_);
    if (!r.steps.isEmpty()) return r.steps.first().instruction;
    return QStringLiteral("Follow %1").arg(r.summary);
  }
  return QString();
}

double NavigationController::remainingDistanceMeters() const {
  if (selectedRouteIndex_ >= 0 && selectedRouteIndex_ < rawRoutes_.size()) {
    return rawRoutes_.at(selectedRouteIndex_).distanceMeters;
  }
  return 0.0;
}

double NavigationController::remainingDurationSeconds() const {
  if (selectedRouteIndex_ >= 0 && selectedRouteIndex_ < rawRoutes_.size()) {
    return rawRoutes_.at(selectedRouteIndex_).durationSeconds;
  }
  return 0.0;
}

void NavigationController::setRequireNavicOnly(bool enabled) {
  settings_.setRequireNavicOnly(enabled);
  location_.setRequireNavicOnly(enabled);
}

void NavigationController::setShowIndiaBoundary(bool visible) {
  if (showIndiaBoundary_ == visible) return;
  showIndiaBoundary_ = visible;
  settings_.setShowIndiaBoundary(visible);
  emit mapPreferencesChanged();
}

void NavigationController::setApiBaseUrl(const QString& url) {
  settings_.setApiBaseUrl(url);
  api_.setBaseUrl(url);
  checkBackendHealth();
}

void NavigationController::requestLocationUpdate() {
  location_.requestSingleUpdate();
}

void NavigationController::checkBackendHealth() {
  api_.checkHealth();
}

void NavigationController::saveWindowAndMapState(int width, int height, double lat, double lon,
                                                 double zoom) {
  settings_.saveWindowSize(width, height);
  settings_.saveMapView(lat, lon, zoom);
}

}  // namespace jatayu::pc
