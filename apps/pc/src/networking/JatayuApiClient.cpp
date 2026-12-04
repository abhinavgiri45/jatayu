#include "networking/JatayuApiClient.hpp"

#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QTimer>
#include <QUrl>
#include <QUrlQuery>

namespace jatayu::pc {

namespace {
QString extractErrorMessage(const QByteArray& body, const QString& fallback) {
  QJsonParseError err{};
  const QJsonDocument doc = QJsonDocument::fromJson(body, &err);
  if (err.error == QJsonParseError::NoError && doc.isObject()) {
    const QJsonObject root = doc.object();
    if (root.contains(QStringLiteral("error")) && root.value(QStringLiteral("error")).isObject()) {
      const QString msg =
          root.value(QStringLiteral("error")).toObject().value(QStringLiteral("message")).toString();
      if (!msg.isEmpty()) return msg;
    }
  }
  return fallback;
}

PlaceResult parsePlaceObject(const QJsonObject& obj) {
  PlaceResult p;
  p.id = obj.value(QStringLiteral("id")).toString();
  p.name = obj.value(QStringLiteral("name")).toString();
  p.displayName = obj.value(QStringLiteral("displayName")).toString();
  p.category = obj.value(QStringLiteral("category")).toString();
  p.type = obj.value(QStringLiteral("type")).toString();
  const QJsonObject coords = obj.value(QStringLiteral("coordinates")).toObject();
  p.latitude = coords.value(QStringLiteral("latitude")).toDouble();
  p.longitude = coords.value(QStringLiteral("longitude")).toDouble();
  p.source = obj.value(QStringLiteral("source")).toString();
  p.attribution = obj.value(QStringLiteral("attribution")).toString();
  return p;
}
}  // namespace

JatayuApiClient::JatayuApiClient(const QString& baseUrl, QObject* parent)
    : QObject(parent), baseUrl_(baseUrl.trimmed()) {
  while (baseUrl_.endsWith(QLatin1Char('/'))) {
    baseUrl_.chop(1);
  }
}

void JatayuApiClient::setBaseUrl(const QString& url) {
  baseUrl_ = url.trimmed();
  while (baseUrl_.endsWith(QLatin1Char('/'))) {
    baseUrl_.chop(1);
  }
}

void JatayuApiClient::attachTimeout(QNetworkReply* reply, int timeoutMs) {
  auto* timer = new QTimer(reply);
  timer->setSingleShot(true);
  connect(timer, &QTimer::timeout, reply, [reply]() {
    if (reply->isRunning()) {
      reply->abort();
    }
  });
  timer->start(timeoutMs);
}

void JatayuApiClient::checkHealth() {
  QNetworkRequest req(QUrl(baseUrl_ + QStringLiteral("/api/health")));
  req.setRawHeader("Accept", "application/json");
  QNetworkReply* reply = nam_.get(req);
  attachTimeout(reply, 6000);

  connect(reply, &QNetworkReply::finished, this, [this, reply]() {
    reply->deleteLater();
    if (reply->error() != QNetworkReply::NoError) {
      emit healthResult(false, QString(), reply->errorString());
      return;
    }
    const QJsonDocument doc = QJsonDocument::fromJson(reply->readAll());
    if (!doc.isObject()) {
      emit healthResult(false, QString(), QStringLiteral("Invalid health JSON response."));
      return;
    }
    const QJsonObject obj = doc.object();
    const bool ok = obj.value(QStringLiteral("name")).toString() == QStringLiteral("JATAYU") &&
                    obj.value(QStringLiteral("status")).toString() == QStringLiteral("operational");
    emit healthResult(ok, obj.value(QStringLiteral("version")).toString(),
                      ok ? QString() : QStringLiteral("Unexpected API health payload."));
  });
}

void JatayuApiClient::searchPlaces(const QString& query, int limit, double biasLat, double biasLon,
                                   bool useBias) {
  const int seq = ++activeSearchSeq_;
  QUrl url(baseUrl_ + QStringLiteral("/api/v1/search"));
  QUrlQuery q;
  q.addQueryItem(QStringLiteral("q"), query.trimmed());
  q.addQueryItem(QStringLiteral("limit"), QString::number(limit));
  if (useBias) {
    q.addQueryItem(QStringLiteral("lat"), QString::number(biasLat, 'f', 6));
    q.addQueryItem(QStringLiteral("lon"), QString::number(biasLon, 'f', 6));
  }
  url.setQuery(q);

  QNetworkRequest req(url);
  req.setRawHeader("Accept", "application/json");
  QNetworkReply* reply = nam_.get(req);
  attachTimeout(reply, 8500);

  connect(reply, &QNetworkReply::finished, this, [this, reply, query, seq]() {
    reply->deleteLater();
    if (seq != activeSearchSeq_) return;

    const QByteArray body = reply->readAll();
    const int status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
    if (reply->error() != QNetworkReply::NoError || status < 200 || status >= 300) {
      emit searchFailed(extractErrorMessage(body, reply->errorString()));
      return;
    }

    QJsonParseError err{};
    const QJsonDocument doc = QJsonDocument::fromJson(body, &err);
    if (err.error != QJsonParseError::NoError || !doc.isObject()) {
      emit searchFailed(QStringLiteral("Invalid JSON returned by search endpoint."));
      return;
    }

    const QJsonObject root = doc.object();
    if (!root.value(QStringLiteral("results")).isArray()) {
      emit searchFailed(QStringLiteral("Search response missing results array."));
      return;
    }

    QList<PlaceResult> results;
    const QJsonArray arr = root.value(QStringLiteral("results")).toArray();
    for (const QJsonValue& val : arr) {
      if (val.isObject()) {
        results.append(parsePlaceObject(val.toObject()));
      }
    }
    emit searchCompleted(query, results, root.value(QStringLiteral("notice")).toString());
  });
}

void JatayuApiClient::reverseGeocode(double latitude, double longitude) {
  QUrl url(baseUrl_ + QStringLiteral("/api/v1/reverse-geocode"));
  QUrlQuery q;
  q.addQueryItem(QStringLiteral("lat"), QString::number(latitude, 'f', 6));
  q.addQueryItem(QStringLiteral("lon"), QString::number(longitude, 'f', 6));
  url.setQuery(q);

  QNetworkRequest req(url);
  req.setRawHeader("Accept", "application/json");
  QNetworkReply* reply = nam_.get(req);
  attachTimeout(reply, 8500);

  connect(reply, &QNetworkReply::finished, this, [this, reply]() {
    reply->deleteLater();
    const QByteArray body = reply->readAll();
    const int status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
    if (reply->error() != QNetworkReply::NoError || status < 200 || status >= 300) {
      emit reverseGeocodeFailed(extractErrorMessage(body, reply->errorString()));
      return;
    }

    const QJsonDocument doc = QJsonDocument::fromJson(body);
    if (!doc.isObject()) {
      emit reverseGeocodeFailed(QStringLiteral("Invalid JSON returned by reverse-geocode endpoint."));
      return;
    }

    const QJsonObject root = doc.object();
    const bool found = root.value(QStringLiteral("found")).toBool(false);
    PlaceResult place;
    if (found && root.value(QStringLiteral("place")).isObject()) {
      place = parsePlaceObject(root.value(QStringLiteral("place")).toObject());
    }
    emit reverseGeocodeCompleted(found, place, root.value(QStringLiteral("notice")).toString());
  });
}

void JatayuApiClient::calculateRoutes(double originLat, double originLon, double destLat,
                                      double destLon, const QString& profile, bool alternatives) {
  QJsonObject originObj;
  originObj.insert(QStringLiteral("latitude"), originLat);
  originObj.insert(QStringLiteral("longitude"), originLon);

  QJsonObject destObj;
  destObj.insert(QStringLiteral("latitude"), destLat);
  destObj.insert(QStringLiteral("longitude"), destLon);

  QJsonObject payload;
  payload.insert(QStringLiteral("origin"), originObj);
  payload.insert(QStringLiteral("destination"), destObj);
  payload.insert(QStringLiteral("profile"), profile);
  payload.insert(QStringLiteral("alternatives"), alternatives);

  QNetworkRequest req(QUrl(baseUrl_ + QStringLiteral("/api/v1/routes")));
  req.setHeader(QNetworkRequest::ContentTypeHeader, QStringLiteral("application/json"));
  req.setRawHeader("Accept", "application/json");

  QNetworkReply* reply = nam_.post(req, QJsonDocument(payload).toJson(QJsonDocument::Compact));
  attachTimeout(reply, 10000);

  connect(reply, &QNetworkReply::finished, this, [this, reply]() {
    reply->deleteLater();
    const QByteArray body = reply->readAll();
    const int status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
    if (reply->error() != QNetworkReply::NoError || status < 200 || status >= 300) {
      emit routesFailed(extractErrorMessage(body, reply->errorString()));
      return;
    }

    const QJsonDocument doc = QJsonDocument::fromJson(body);
    if (!doc.isObject() || !doc.object().value(QStringLiteral("routes")).isArray()) {
      emit routesFailed(QStringLiteral("Invalid JSON returned by routing endpoint."));
      return;
    }

    const QJsonObject root = doc.object();
    QList<RouteOption> routes;
    const QJsonArray arr = root.value(QStringLiteral("routes")).toArray();
    for (const QJsonValue& val : arr) {
      if (!val.isObject()) continue;
      const QJsonObject rObj = val.toObject();
      RouteOption opt;
      opt.id = rObj.value(QStringLiteral("id")).toString();
      opt.summary = rObj.value(QStringLiteral("summary")).toString();
      opt.profile = rObj.value(QStringLiteral("profile")).toString();
      opt.distanceMeters = rObj.value(QStringLiteral("distanceMeters")).toDouble();
      opt.durationSeconds = rObj.value(QStringLiteral("durationSeconds")).toDouble();

      const QJsonArray geomArr = rObj.value(QStringLiteral("geometry")).toArray();
      for (const QJsonValue& ptVal : geomArr) {
        const QJsonArray pt = ptVal.toArray();
        if (pt.size() == 2) {
          opt.geometry.append(QGeoCoordinate(pt.at(0).toDouble(), pt.at(1).toDouble()));
        }
      }

      const QJsonArray stepsArr = rObj.value(QStringLiteral("steps")).toArray();
      for (const QJsonValue& sVal : stepsArr) {
        if (!sVal.isObject()) continue;
        const QJsonObject sObj = sVal.toObject();
        RouteStep step;
        step.instruction = sObj.value(QStringLiteral("instruction")).toString();
        step.distanceMeters = sObj.value(QStringLiteral("distanceMeters")).toDouble();
        step.durationSeconds = sObj.value(QStringLiteral("durationSeconds")).toDouble();
        step.maneuverType = sObj.value(QStringLiteral("maneuverType")).toString();
        const QJsonObject loc = sObj.value(QStringLiteral("location")).toObject();
        step.latitude = loc.value(QStringLiteral("latitude")).toDouble();
        step.longitude = loc.value(QStringLiteral("longitude")).toDouble();
        opt.steps.append(step);
      }

      routes.append(opt);
    }

    emit routesCompleted(routes, root.value(QStringLiteral("notice")).toString());
  });
}

}  // namespace jatayu::pc
