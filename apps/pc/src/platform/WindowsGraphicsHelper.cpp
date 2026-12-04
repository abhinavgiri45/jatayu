#include "platform/WindowsGraphicsHelper.hpp"

#include <QProcessEnvironment>
#include <QQuickWindow>
#include <QSGRendererInterface>

#ifdef _WIN32
#include <windows.h>
#include <dxgi.h>
#endif

namespace jatayu::pc {

static QString queryPrimaryGpuDescription() {
#ifdef _WIN32
  IDXGIFactory1* factory = nullptr;
  if (SUCCEEDED(CreateDXGIFactory1(__uuidof(IDXGIFactory1), reinterpret_cast<void**>(&factory))) &&
      factory) {
    IDXGIAdapter1* adapter = nullptr;
    QString result;
    if (SUCCEEDED(factory->EnumAdapters1(0, &adapter)) && adapter) {
      DXGI_ADAPTER_DESC1 desc{};
      if (SUCCEEDED(adapter->GetDesc1(&desc))) {
        result = QString::fromWCharArray(desc.Description).trimmed();
      }
      adapter->Release();
    }
    factory->Release();
    return result;
  }
#endif
  return QStringLiteral("Unknown GPU");
}

GraphicsBackendReport configureSafeGraphicsBackend(bool forceSoftware) {
  GraphicsBackendReport report;
  report.adapterDescription = queryPrimaryGpuDescription();

  const QString envBackend =
      QProcessEnvironment::systemEnvironment().value(QStringLiteral("QSG_RHI_BACKEND")).trimmed();
  const QString envQuick =
      QProcessEnvironment::systemEnvironment().value(QStringLiteral("QT_QUICK_BACKEND")).trimmed();

  const bool isLegacyIntelHd =
      report.adapterDescription.contains(QStringLiteral("HD Graphics 2000"), Qt::CaseInsensitive) ||
      report.adapterDescription.contains(QStringLiteral("HD Graphics 3000"), Qt::CaseInsensitive) ||
      report.adapterDescription.contains(QStringLiteral("Microsoft Basic Render"), Qt::CaseInsensitive);

  if (forceSoftware || envQuick.compare(QStringLiteral("software"), Qt::CaseInsensitive) == 0 ||
      isLegacyIntelHd) {
    QQuickWindow::setGraphicsApi(QSGRendererInterface::Software);
    report.selectedBackend = QStringLiteral("Software (Qt Quick 2D Renderer)");
    report.softwareFallbackActive = true;
    return report;
  }

  if (envBackend.compare(QStringLiteral("opengl"), Qt::CaseInsensitive) == 0) {
    QQuickWindow::setGraphicsApi(QSGRendererInterface::OpenGL);
    report.selectedBackend = QStringLiteral("OpenGL");
    return report;
  }

  QQuickWindow::setGraphicsApi(QSGRendererInterface::Direct3D11);
  report.selectedBackend = QStringLiteral("Direct3D11");
  return report;
}

}  // namespace jatayu::pc
