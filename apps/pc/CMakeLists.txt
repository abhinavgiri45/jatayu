cmake_minimum_required(VERSION 3.21)

project(JatayuPc VERSION 0.3.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_AUTOMOC ON)

find_package(Qt6 REQUIRED COMPONENTS Core Gui Quick Qml Network Positioning Location Svg Test)

qt_standard_project_setup(REQUIRES 6.5)

add_library(jatayu_pc_core STATIC
    src/core/Types.hpp
    src/core/AppSettings.hpp
    src/core/AppSettings.cpp
    src/location/WindowsLocationProvider.hpp
    src/location/WindowsLocationProvider.cpp
    src/networking/JatayuApiClient.hpp
    src/networking/JatayuApiClient.cpp
    src/routing/NavigationController.hpp
    src/routing/NavigationController.cpp
    src/platform/WindowsGraphicsHelper.hpp
    src/platform/WindowsGraphicsHelper.cpp
)

target_include_directories(jatayu_pc_core PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/src
    ${CMAKE_CURRENT_SOURCE_DIR}/include
)

target_link_libraries(jatayu_pc_core PUBLIC
    Qt6::Core
    Qt6::Gui
    Qt6::Quick
    Qt6::Qml
    Qt6::Network
    Qt6::Positioning
    Qt6::Location
)

if (WIN32)
    target_link_libraries(jatayu_pc_core PUBLIC dxgi)
endif()

qt_add_executable(jatayu-pc
    WIN32
    src/main.cpp
)

set_source_files_properties(qml/styles/Theme.qml PROPERTIES QT_QML_SINGLETON_TYPE TRUE)

qt_add_qml_module(jatayu-pc
    URI JatayuPc
    VERSION 1.0
    QML_FILES
        qml/Main.qml
        qml/styles/Theme.qml
        qml/components/SearchBar.qml
        qml/components/PlaceDirectionsPanel.qml
        qml/components/MapControls.qml
        qml/components/NavigationOverlay.qml
        qml/components/StatusModal.qml
)

qt_add_resources(jatayu-pc "jatayu_assets"
    PREFIX "/"
    BASE "resources"
    FILES
        resources/icons/jatayu.svg
        resources/assets/india-boundary.geojson
)

target_link_libraries(jatayu-pc PRIVATE
    jatayu_pc_core
    Qt6::Svg
)

enable_testing()

add_executable(jatayu_pc_tests
    tests/TestJatayuPc.cpp
)

qt_add_resources(jatayu_pc_tests "jatayu_test_assets"
    PREFIX "/"
    BASE "resources"
    FILES
        resources/assets/india-boundary.geojson
)

target_link_libraries(jatayu_pc_tests PRIVATE
    jatayu_pc_core
    Qt6::Test
)

add_test(NAME JatayuPcTests COMMAND jatayu_pc_tests)
