#include <QtTest/QtTest>

#include <QGeoCoordinate>
#include <QGeoPositionInfo>
#include <QHostAddress>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSharedPointer>
#include <QSignalSpy>
#include <QTcpServer>
#include <QTcpSocket>
#include <QUrl>
#include <QVariantMap>

#include "core/AppSettings.hpp"
#include "core/Types.hpp"
#include "location/WindowsLocationProvider.hpp"
#include "networking/JatayuApiClient.hpp"
#include "routing/NavigationController.hpp"

using namespace jatayu::pc;

namespace {

class MockHttpServer : public QObject {
  Q_OBJECT
 public:
  explicit MockHttpServer(QObject* parent = nullptr) : QObject(parent) {
    connect(&server_, &QTcpServer::newConnection, this, &MockHttpServer::onNewConnection);
  }

  bool start() { return server_.listen(QHostAddress::LocalHost, 0); }
  QString baseUrl() const {
    return QStringLiteral("http://127.0.0.1:%1").arg(server_.serverPort());
  }

  QString nextMode = QStringLiteral("ok");

 private slots:
  void onNewConnection() {
    while (QTcpSocket* sock = server_.nextPendingConnection()) {
      auto buf = QSharedPointer<QByteArray>::create();
      auto handled = QSharedPointer<bool>::create(false);
      connect(sock, &QTcpSocket::readyRead, sock, [this, sock, buf, handled]() {
        if (*handled) return;
        buf->append(sock->readAll());
        const int headerEnd = buf->indexOf("\r\n\r\n");
        if (headerEnd < 0) return;

        const QByteArray headerPart = buf->left(headerEnd);
        int contentLength = 0;
        for (const QByteArray& line : headerPart.split('\n')) {
          if (line.toLower().startsWith("content-length:")) {
            contentLength = line.mid(15).trimmed().toInt();
          }
        }
        if (buf->size() < headerEnd + 4 + contentLength) return;
        *handled = true;

        const QByteArray firstLine = headerPart.split('\n').first().trimmed();
        const QList<QByteArray> parts = firstLine.split(' ');
        const QString target = parts.size() >= 2 ? QString::fromUtf8(parts.at(1)) : QString();

        int statusCode = 200;
        QByteArray jsonBody = R"({"ok":true})";

        if (nextMode == QStringLiteral("invalid_json")) {
          jsonBody = "{not-valid-json";
        } else if (nextMode == QStringLiteral("server_error")) {
          statusCode = 502;
          jsonBody = R"({"error":{"message":"Upstream provider unreachable"}})";
        } else if (target.startsWith(QStringLiteral("/api/health"))) {
          jsonBody = R"({"name":"JATAYU","status":"operational","version":"0.2.0"})";
        } else if (target.startsWith(QStringLiteral("/api/v1/search"))) {
          if (nextMode == QStringLiteral("empty_search")) {
            jsonBody = R"({"results":[],"notice":"No matching places found in India."})";
          } else {
            jsonBody = R"({
              "results":[
                {
                  "id":"osm:101",
                  "name":"India Gate",
                  "displayName":"India Gate, Kartavya Path, New Delhi, Delhi, India",
                  "category":"tourism",
                  "type":"monument",
                  "coordinates":{"latitude":28.6129,"longitude":77.2295},
                  "source":"osm-nominatim",
                  "attribution":"OpenStreetMap"
                }
              ]
            })";
          }
        } else if (target.startsWith(QStringLiteral("/api/v1/reverse-geocode"))) {
          jsonBody = R"({
            "found":true,
            "place":{
              "id":"osm:202",
              "name":"Connaught Place",
              "displayName":"Connaught Place, New Delhi, Delhi, India",
              "category":"place",
              "type":"suburb",
              "coordinates":{"latitude":28.6315,"longitude":77.2167},
              "source":"osm-nominatim",
              "attribution":"OpenStreetMap"
            }
          })";
        } else if (target.startsWith(QStringLiteral("/api/v1/routes"))) {
          if (nextMode == QStringLiteral("no_route")) {
            jsonBody = R"({"routes":[],"notice":"No drivable route found between points."})";
          } else {
            jsonBody = R"({
              "routes":[
                {
                  "id":"route-0",
                  "summary":"Kartavya Path -> Tilak Marg",
                  "profile":"driving",
                  "distanceMeters":3450,
                  "durationSeconds":540,
                  "geometry":[[28.6129,77.2295],[28.6200,77.2250],[28.6315,77.2167]],
                  "steps":[
                    {
                      "instruction":"Head north on Kartavya Path",
                      "distanceMeters":1200,
                      "durationSeconds":180,
                      "maneuverType":"depart",
                      "location":{"latitude":28.6129,"longitude":77.2295}
                    },
                    {
                      "instruction":"Arrive at Connaught Place",
                      "distanceMeters":0,
                      "durationSeconds":0,
                      "maneuverType":"arrive",
                      "location":{"latitude":28.6315,"longitude":77.2167}
                    }
                  ]
                }
              ]
            })";
          }
        }

        const QByteArray statusText = statusCode == 200 ? "OK" : "Bad Gateway";
        const QByteArray resp = "HTTP/1.1 " + QByteArray::number(statusCode) + " " + statusText +
                                "\r\nContent-Type: application/json\r\nContent-Length: " +
                                QByteArray::number(jsonBody.size()) +
                                "\r\nConnection: close\r\n\r\n" + jsonBody;
        sock->write(resp);
        sock->flush();
        sock->disconnectFromHost();
      });
      connect(sock, &QTcpSocket::disconnected, sock, [sock]() {
        sock->deleteLater();
      });
    }
  }

 private:
  QTcpServer server_;
};

}  // namespace

class TestJatayuPc : public QObject {
  Q_OBJECT

 private slots:
  void initTestCase() {
    QCoreApplication::setOrganizationName(QStringLiteral("JATAYU_TEST"));
    QCoreApplication::setApplicationName(QStringLiteral("JatayuDesktopTest"));
  }

  void testIndiaBoundaryLoadedAndIncludesLadakhAndArunachal() {
    NavigationController ctrl;
    const QVariantList rings = ctrl.indiaBoundaryPolygons();
    QVERIFY2(!rings.isEmpty(), "India boundary polygons must load from Qt resources");

    double maxLat = -90.0;
    double maxLon = -180.0;
    for (const QVariant& ringVar : rings) {
      const QVariantList ring = ringVar.toList();
      QVERIFY(ring.size() > 2);
      for (const QVariant& ptVar : ring) {
        const QGeoCoordinate coord = ptVar.value<QGeoCoordinate>();
        QVERIFY(coord.isValid());
        maxLat = qMax(maxLat, coord.latitude());
        maxLon = qMax(maxLon, coord.longitude());
      }
    }
    QVERIFY2(maxLat > 36.5, "India northern boundary must include Ladakh/Gilgit-Baltistan");
    QVERIFY2(maxLon > 97.0, "India eastern boundary must include Arunachal Pradesh");
  }

  void testBackendHealthCheckSuccessAndFailure() {
    MockHttpServer server;
    QVERIFY(server.start());

    NavigationController ctrl;
    ctrl.setApiBaseUrl(server.baseUrl());
    QSignalSpy statusSpy(&ctrl, &NavigationController::apiStatusChanged);
    ctrl.checkBackendHealth();
    QTRY_VERIFY_WITH_TIMEOUT(ctrl.apiConnected(), 3000);
    QVERIFY(ctrl.apiStatusText().contains(QStringLiteral("0.2.0")));

    // Invalid port -> failure must not crash and must update apiConnected=false
    ctrl.setApiBaseUrl(QStringLiteral("http://127.0.0.1:1"));
    ctrl.checkBackendHealth();
    QTRY_VERIFY_WITH_TIMEOUT(!ctrl.apiConnected(), 7000);
    QVERIFY(statusSpy.count() >= 2);
  }

  void testSearchValidEmptyAndErrorStates() {
    MockHttpServer server;
    QVERIFY(server.start());

    NavigationController ctrl;
    ctrl.setApiBaseUrl(server.baseUrl());

    // Valid search
    ctrl.setSearchQuery(QStringLiteral("India Gate"));
    ctrl.submitSearch();
    QTRY_COMPARE_WITH_TIMEOUT(ctrl.suggestions().size(), 1, 3000);
    QVERIFY(ctrl.searchError().isEmpty());

    ctrl.selectSuggestion(0);
    QVERIFY(ctrl.hasSelectedPlace());
    QCOMPARE(ctrl.selectedPlaceName(), QStringLiteral("India Gate"));
    QVERIFY(qFuzzyCompare(ctrl.selectedLat(), 28.6129));

    // Empty results
    server.nextMode = QStringLiteral("empty_search");
    ctrl.setSearchQuery(QStringLiteral("xyznonexistent"));
    ctrl.submitSearch();
    QTRY_VERIFY_WITH_TIMEOUT(!ctrl.searchEmptyMessage().isEmpty(), 3000);
    QVERIFY(ctrl.suggestions().isEmpty());

    // Invalid JSON error handling
    server.nextMode = QStringLiteral("invalid_json");
    ctrl.setSearchQuery(QStringLiteral("Delhi"));
    ctrl.submitSearch();
    QTRY_VERIFY_WITH_TIMEOUT(!ctrl.searchError().isEmpty(), 3000);

    // Server error message propagation
    server.nextMode = QStringLiteral("server_error");
    ctrl.setSearchQuery(QStringLiteral("Mumbai"));
    ctrl.submitSearch();
    QTRY_VERIFY_WITH_TIMEOUT(ctrl.searchError().contains(QStringLiteral("Upstream")), 3000);
  }

  void testReverseGeocodeAndRoutingLifecycle() {
    MockHttpServer server;
    QVERIFY(server.start());

    NavigationController ctrl;
    ctrl.setApiBaseUrl(server.baseUrl());

    // Reverse geocode
    ctrl.reverseGeocodePoint(28.6315, 77.2167);
    QTRY_VERIFY_WITH_TIMEOUT(ctrl.hasSelectedPlace() &&
                                 ctrl.selectedPlaceName() == QStringLiteral("Connaught Place"),
                             3000);

    // Provide an origin via search & calculate route
    ctrl.setOriginQuery(QStringLiteral("India Gate"));
    ctrl.submitOriginSearch();
    QTRY_COMPARE_WITH_TIMEOUT(ctrl.originSuggestions().size(), 1, 3000);
    ctrl.selectOriginSuggestion(0);
    QVERIFY(ctrl.hasOrigin());

    ctrl.setTravelProfile(QStringLiteral("driving"));
    ctrl.calculateRoutes();
    QTRY_COMPARE_WITH_TIMEOUT(ctrl.routes().size(), 1, 3000);
    QVERIFY(ctrl.routeError().isEmpty());
    QCOMPARE(ctrl.activeRouteGeometry().size(), 3);
    QCOMPARE(ctrl.activeRouteSteps().size(), 2);

    // Navigation start / exit
    ctrl.startNavigation();
    QVERIFY(ctrl.navigating());
    QCOMPARE(ctrl.nextInstruction(), QStringLiteral("Head north on Kartavya Path"));
    QCOMPARE(ctrl.remainingDistanceMeters(), 3450.0);

    ctrl.exitNavigation();
    QVERIFY(!ctrl.navigating());

    // No-route error state
    server.nextMode = QStringLiteral("no_route");
    ctrl.calculateRoutes();
    QTRY_VERIFY_WITH_TIMEOUT(!ctrl.routeError().isEmpty(), 3000);
    QVERIFY(ctrl.routes().isEmpty());
  }

  void testWindowsLocationHonestyAndStates() {
    NavigationController ctrl;
    auto* loc = ctrl.locationProviderForTest();
    QVERIFY(loc != nullptr);

    // 1. Permission denied -> LOCATION_PERMISSION_REQUIRED
    loc->injectErrorForTest(QGeoPositionInfoSource::AccessError);
    QCOMPARE(ctrl.locationMode(), QStringLiteral("LOCATION_PERMISSION_REQUIRED"));
    QVERIFY(!ctrl.hasLocation());

    // 2. Valid fresh OS fix -> DEVICE_LOCATION (NEVER NAVIC_VERIFIED on generic Windows API)
    QGeoPositionInfo freshInfo(QGeoCoordinate(28.6139, 77.2090), QDateTime::currentDateTimeUtc());
    freshInfo.setAttribute(QGeoPositionInfo::HorizontalAccuracy, 18.0);
    loc->injectPositionForTest(freshInfo);
    QCOMPARE(ctrl.locationMode(), QStringLiteral("DEVICE_LOCATION"));
    QVERIFY(ctrl.locationMode() != QStringLiteral("NAVIC_VERIFIED"));
    QVERIFY(ctrl.hasLocation());
    QCOMPARE(ctrl.locationStatusLabel(), QStringLiteral("Device Location"));

    // 3. Stale fix (>60s old)
    QGeoPositionInfo staleInfo(QGeoCoordinate(28.6139, 77.2090),
                               QDateTime::currentDateTimeUtc().addSecs(-120));
    staleInfo.setAttribute(QGeoPositionInfo::HorizontalAccuracy, 15.0);
    loc->injectPositionForTest(staleInfo);
    QVERIFY(loc->isStale());
    QCOMPARE(ctrl.locationStatusLabel(), QStringLiteral("Device Location (Stale)"));

    // 4. Strict NavIC-only refuses silent GPS/OS fallback
    ctrl.setRequireNavicOnly(true);
    QCOMPARE(ctrl.locationMode(), QStringLiteral("NAVIC_UNAVAILABLE"));
    QVERIFY(!ctrl.hasLocation());

    // 5. Turning strict NavIC-only back off restores Device Location
    ctrl.setRequireNavicOnly(false);
    QCOMPARE(ctrl.locationMode(), QStringLiteral("DEVICE_LOCATION"));
    QVERIFY(ctrl.hasLocation());
  }

  void testAppSettingsPersistence() {
    NavigationController writer;
    writer.saveWindowAndMapState(1440, 900, 19.076, 72.8777, 11.5);

    NavigationController reader;
    QCOMPARE(reader.savedWindowWidth(), 1440);
    QCOMPARE(reader.savedWindowHeight(), 900);
    QVERIFY(qFuzzyCompare(reader.savedCenterLat(), 19.076));
    QVERIFY(qFuzzyCompare(reader.savedCenterLon(), 72.8777));
    QVERIFY(qFuzzyCompare(reader.savedZoom(), 11.5));
  }
};

QTEST_MAIN(TestJatayuPc)
#include "TestJatayuPc.moc"
