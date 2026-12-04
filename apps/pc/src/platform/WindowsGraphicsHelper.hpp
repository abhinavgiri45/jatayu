#pragma once

#include <QString>

namespace jatayu::pc {

struct GraphicsBackendReport {
  QString selectedBackend;
  QString adapterDescription;
  bool softwareFallbackActive = false;
};

/**
 * Configures Qt 6 Quick rendering safely for modest Windows GPUs
 * (such as Intel HD Graphics 2000, which lacks Direct3D 11 Feature Level 11_0).
 */
GraphicsBackendReport configureSafeGraphicsBackend(bool forceSoftware = false);

}  // namespace jatayu::pc
