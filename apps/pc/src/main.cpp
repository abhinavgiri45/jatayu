#include <QCommandLineParser>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QGeoCoordinate>
#include <QGeoPositionInfo>
#include <QGeoPositionInfoSource>
#include <QGuiApplication>
#include <QIcon>
#include <QMetaObject>
#include <QMutex>
#include <QProcessEnvironment>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QTextStream>
#include <QTimer>
#include <functional>
#include <memory>
#include "platform/WindowsGraphicsHelper.hpp"
#include "routing/NavigationController.hpp"

namespace {
QString gLogFilePath;
QMutex gLogMutex;

void jatayuMessageHandler(QtMsgType type, const QMessageLogContext&, const QString& msg) {
  if (gLogFilePath.isEmpty()) return;
  QMutexLocker lock(&gLogMutex);
  QFile f(gLogFilePath);
  if (f.open(QIODevice::Append | QIODevice::Text)) {
    QTextStream out(&f);
    out << static_cast<int>(type) << ": " << msg << "\n";
  }
}

void startQaWalkthrough(const QString& dirPath, jatayu::pc::NavigationController* controller,
                        QQuickWindow* win) {
  QDir().mkpath(dirPath);
  auto stage = std::make_shared<int>(0);
  auto waitingDone = std::make_shared<bool>(false);
  auto currentName = std::make_shared<QString>();
  auto deadlineMs = std::make_shared<qint64>(0);

  auto markReady = [dirPath, waitingDone, currentName, deadlineMs](const QString& name) {
    *currentName = name;
    *waitingDone = true;
    *deadlineMs = QDateTime::currentMSecsSinceEpoch() + 8000;
    QFile f(dirPath + QLatin1Char('/') + name + QStringLiteral(".ready"));
    if (f.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
      f.write("ready");
    }
  };

  auto* poller = new QTimer(win);
  poller->setInterval(150);

  auto advanceStage = std::make_shared<std::function<void()>>();
  *advanceStage = [controller, win, dirPath, stage, waitingDone, currentName, deadlineMs,
                   poller, markReady, advanceStage]() {
    const int s = (*stage)++;
    switch (s) {
      case 0:
        QTimer::singleShot(4500, win, [markReady]() {
          markReady(QStringLiteral("01_app_launch_full_map"));
        });
        break;
      case 1:
        controller->setSearchQuery(QStringLiteral("India Gate, New Delhi"));
        controller->submitSearch();
        QTimer::singleShot(4000, win, [markReady]() {
          markReady(QStringLiteral("02_search_suggestions"));
        });
        break;
      case 2:
        if (!controller->suggestions().isEmpty()) {
          controller->selectSuggestion(0);
        }
        QTimer::singleShot(3500, win, [markReady]() {
          markReady(QStringLiteral("03_selected_destination"));
        });
        break;
      case 3:
        controller->setDirectionsOpen(true);
        controller->setOriginQuery(QStringLiteral("Connaught Place, New Delhi"));
        controller->submitOriginSearch();
        QTimer::singleShot(3500, win, [controller, win, markReady]() {
          if (!controller->originSuggestions().isEmpty()) {
            controller->selectOriginSuggestion(0);
          }
          if (controller->routes().isEmpty() && !controller->routeLoading()) {
            controller->calculateRoutes();
          }
          QTimer::singleShot(4000, win, [markReady]() {
            markReady(QStringLiteral("04_route_directions"));
          });
        });
        break;
      case 4:
        controller->startNavigation();
        if (controller->hasOrigin()) {
          emit controller->centerMapRequested(controller->originLat(), controller->originLon(), 15.0);
        }
        QTimer::singleShot(3000, win, [markReady]() {
          markReady(QStringLiteral("05_navigation_mode"));
        });
        break;
      case 5: {
        controller->exitNavigation();
        QGeoPositionInfo info(QGeoCoordinate(28.6129, 77.2295), QDateTime::currentDateTimeUtc());
        info.setAttribute(QGeoPositionInfo::HorizontalAccuracy, 18.0);
        controller->locationProviderForTest()->injectPositionForTest(info);
        QMetaObject::invokeMethod(win, "openStatusDialog");
        QTimer::singleShot(800, win, [markReady]() {
          markReady(QStringLiteral("06_location_device_status"));
        });
        break;
      }
      case 6:
        controller->locationProviderForTest()->injectErrorForTest(
            QGeoPositionInfoSource::AccessError);
        QTimer::singleShot(600, win, [markReady]() {
          markReady(QStringLiteral("07_location_permission_required"));
        });
        break;
      case 7:
        QMetaObject::invokeMethod(win, "closeStatusDialog");
        controller->clearDestination();
        controller->setDirectionsOpen(false);
        emit controller->centerMapRequested(22.5937, 78.9629, 4.8);
        win->resize(960, 680);
        QTimer::singleShot(2500, win, [markReady]() {
          markReady(QStringLiteral("08_desktop_window_resized"));
        });
        break;
      default:
        poller->stop();
        QCoreApplication::quit();
        break;
    }
  };

  QObject::connect(poller, &QTimer::timeout, win, [poller, waitingDone, currentName, deadlineMs,
                                                   dirPath, advanceStage]() {
    if (!*waitingDone) return;
    const QString doneFile = dirPath + QLatin1Char('/') + *currentName + QStringLiteral(".done");
    if (QFile::exists(doneFile) || QDateTime::currentMSecsSinceEpoch() > *deadlineMs) {
      *waitingDone = false;
      (*advanceStage)();
    }
  });
  poller->start();
  (*advanceStage)();
}
}  // namespace

int main(int argc, char* argv[]) {
  gLogFilePath = QProcessEnvironment::systemEnvironment().value(QStringLiteral("JATAYU_LOG_FILE"));
  if (!gLogFilePath.isEmpty()) {
    qInstallMessageHandler(jatayuMessageHandler);
  }
  QCoreApplication::setOrganizationName(QStringLiteral("JATAYU"));
  QCoreApplication::setApplicationName(QStringLiteral("JatayuDesktop"));
  QCoreApplication::setApplicationVersion(QStringLiteral("0.3.0"));

  bool forceSoftware = false;
  for (int i = 1; i < argc; ++i) {
    if (QString::fromLocal8Bit(argv[i]) == QStringLiteral("--software-render")) {
      forceSoftware = true;
    }
  }

  const auto gfx = jatayu::pc::configureSafeGraphicsBackend(forceSoftware);
  qputenv("QT_QUICK_CONTROLS_STYLE", QByteArray("Basic"));

  QGuiApplication app(argc, argv);
  app.setWindowIcon(QIcon(QStringLiteral(":/icons/jatayu.svg")));

  jatayu::pc::NavigationController controller;
  QString qaWalkthroughDir;
  for (int i = 1; i < argc; ++i) {
    const QString arg = QString::fromLocal8Bit(argv[i]);
    if (arg.startsWith(QStringLiteral("--api-url="))) {
      controller.setApiBaseUrl(arg.mid(10));
    } else if (arg.startsWith(QStringLiteral("--qa-walkthrough="))) {
      qaWalkthroughDir = arg.mid(17);
    }
  }

  QQmlApplicationEngine engine;
  engine.rootContext()->setContextProperty(QStringLiteral("navController"), &controller);
  engine.rootContext()->setContextProperty(QStringLiteral("graphicsBackend"), gfx.selectedBackend);
  engine.rootContext()->setContextProperty(QStringLiteral("gpuAdapterName"), gfx.adapterDescription);

  const QUrl url(QStringLiteral("qrc:/qt/qml/JatayuPc/qml/Main.qml"));
  QObject::connect(
      &engine, &QQmlApplicationEngine::objectCreationFailed, &app,
      []() { QCoreApplication::exit(-1); }, Qt::QueuedConnection);
  engine.load(url);

  controller.start();
  if (!qaWalkthroughDir.isEmpty() && !engine.rootObjects().isEmpty()) {
    if (auto* win = qobject_cast<QQuickWindow*>(engine.rootObjects().first())) {
      startQaWalkthrough(qaWalkthroughDir, &controller, win);
    }
  }
  return app.exec();
}
