import QtLocation
import QtPositioning
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import "./components"
import JatayuPc

ApplicationWindow {
    id: window
    visible: true
    width: navController.savedWindowWidth()
    height: navController.savedWindowHeight()
    minimumWidth: 640
    minimumHeight: 480
    title: "JATAYU — One Nation. Independent Navigation."

    onClosing: {
        navController.saveWindowAndMapState(
                    window.width,
                    window.height,
                    mapView.center.latitude,
                    mapView.center.longitude,
                    mapView.zoomLevel)
    }

    Connections {
        target: navController
        function onCenterMapRequested(lat, lon, zoom) {
            mapView.center = QtPositioning.coordinate(lat, lon)
            mapView.zoomLevel = zoom
        }
    }

    // Native keyboard shortcuts
    Shortcut { sequence: "Ctrl+F"; onActivated: searchBar.focusSearchInput() }
    Shortcut { sequence: "Ctrl+L"; onActivated: navController.requestLocationUpdate() }
    Shortcut { sequence: "+"; onActivated: mapView.zoomLevel = Math.min(mapView.maximumZoomLevel, mapView.zoomLevel + 1) }
    Shortcut { sequence: "-"; onActivated: mapView.zoomLevel = Math.max(mapView.minimumZoomLevel, mapView.zoomLevel - 1) }
    Shortcut {
        sequence: "F11"
        onActivated: window.visibility = (window.visibility === Window.FullScreen ? Window.Windowed : Window.FullScreen)
    }
    Shortcut {
        sequence: "Escape"
        onActivated: {
            if (navController.navigating) navController.exitNavigation()
            else if (navController.directionsOpen) navController.directionsOpen = false
            else if (window.visibility === Window.FullScreen) window.visibility = Window.Windowed
        }
    }
    Shortcut { sequence: "Ctrl+Q"; onActivated: window.close() }

    Plugin {
        id: osmPlugin
        name: "osm"
        PluginParameter {
            name: "osm.useragent"
            value: "JATAYU-PC/0.3.0 (+https://github.com/abhinavgiri45/jatayu)"
        }
        PluginParameter {
            name: "osm.mapping.providersrepository.disabled"
            value: "true"
        }
        PluginParameter {
            name: "osm.mapping.custom.host"
            value: "https://tile.openstreetmap.org/"
        }
    }

    Map {
        id: mapView
        anchors.fill: parent
        plugin: osmPlugin
        center: QtPositioning.coordinate(navController.savedCenterLat(), navController.savedCenterLon())
        zoomLevel: navController.savedZoom()
        copyrightsVisible: true

        Component.onCompleted: {
            if (supportedMapTypes.length > 0) {
                activeMapType = supportedMapTypes[supportedMapTypes.length - 1]
            }
        }

        // Official Survey-of-India-aligned composite India boundary overlay
        MapItemView {
            model: navController.showIndiaBoundary ? navController.indiaBoundaryPolygons : []
            delegate: MapPolyline {
                required property var modelData
                path: modelData
                line.width: mapView.zoomLevel > 9 ? 1.5 : 2.2
                line.color: Theme.indiaBorderBlue
                opacity: mapView.zoomLevel > 9 ? 0.35 : 0.85
            }
        }

        // Calculated route polyline
        MapPolyline {
            visible: navController.activeRouteGeometry.length > 1
            path: navController.activeRouteGeometry
            line.width: 5
            line.color: Theme.brandSaffron
        }

        // Origin marker
        MapQuickItem {
            visible: navController.hasOrigin && (navController.directionsOpen || navController.navigating)
            coordinate: QtPositioning.coordinate(navController.originLat, navController.originLon)
            anchorPoint.x: 8
            anchorPoint.y: 8
            sourceItem: Rectangle {
                width: 16; height: 16; radius: 8
                color: Theme.brandEmerald
                border.color: "#0F172A"; border.width: 2
            }
        }

        // User location marker
        MapQuickItem {
            visible: navController.hasLocation
            coordinate: QtPositioning.coordinate(navController.userLat, navController.userLon)
            anchorPoint.x: 9
            anchorPoint.y: 9
            sourceItem: Rectangle {
                width: 18; height: 18; radius: 9
                color: Theme.brandBlue
                border.color: "#FFFFFF"; border.width: 3
            }
        }

        // Selected destination marker
        MapQuickItem {
            visible: navController.hasSelectedPlace
            coordinate: QtPositioning.coordinate(navController.selectedLat, navController.selectedLon)
            anchorPoint.x: 10
            anchorPoint.y: 10
            sourceItem: Rectangle {
                width: 20; height: 20; radius: 10
                color: Theme.brandSaffron
                border.color: "#FFFFFF"; border.width: 3
            }
        }

        PinchHandler {
            id: pinch
            target: null
            onScaleChanged: (delta) => {
                mapView.zoomLevel += Math.log2(delta)
            }
        }

        DragHandler {
            id: drag
            target: null
            onTranslationChanged: (delta) => {
                mapView.pan(-delta.x, -delta.y)
            }
        }

        WheelHandler {
            acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
            onWheel: (event) => {
                mapView.zoomLevel += event.angleDelta.y / 120 * 0.5
            }
        }

        TapHandler {
            onTapped: (eventPoint) => {
                var coord = mapView.toCoordinate(eventPoint.position)
                if (coord.isValid) {
                    navController.reverseGeocodePoint(coord.latitude, coord.longitude)
                }
            }
        }
    }

    // Floating top-left Search + Place/Directions stack
    ColumnLayout {
        visible: !navController.navigating
        anchors.top: parent.top
        anchors.left: parent.left
        anchors.margins: 14
        width: Math.min(400, parent.width - 28)
        spacing: 10

        SearchBar {
            id: searchBar
            Layout.fillWidth: true
            onOpenDirectionsRequested: navController.directionsOpen = true
            onOpenStatusRequested: statusDialog.open()
        }

        PlaceDirectionsPanel {
            Layout.fillWidth: true
        }
    }

    // Dedicated Navigation Mode
    NavigationOverlay {
        onRecentreRequested: {
            if (navController.hasLocation) {
                mapView.center = QtPositioning.coordinate(navController.userLat, navController.userLon)
                mapView.zoomLevel = 15
            } else if (navController.hasOrigin) {
                mapView.center = QtPositioning.coordinate(navController.originLat, navController.originLon)
                mapView.zoomLevel = 14
            }
        }
    }

    // Bottom-right controls
    MapControls {
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        anchors.rightMargin: 14
        anchors.bottomMargin: navController.navigating ? 110 : 34
        supportedMapTypes: mapView.supportedMapTypes
        activeMapTypeIndex: {
            for (var i = 0; i < mapView.supportedMapTypes.length; i++) {
                if (mapView.supportedMapTypes[i] === mapView.activeMapType) return i
            }
            return 0
        }
        onMapTypeSelected: (idx) => {
            if (idx >= 0 && idx < mapView.supportedMapTypes.length) {
                mapView.activeMapType = mapView.supportedMapTypes[idx]
            }
        }
        onLocateRequested: {
            navController.requestLocationUpdate()
            if (navController.hasLocation) {
                mapView.center = QtPositioning.coordinate(navController.userLat, navController.userLon)
                mapView.zoomLevel = Math.max(mapView.zoomLevel, 14)
            } else {
                statusDialog.open()
            }
        }
        onResetCompassRequested: {
            mapView.bearing = 0
            mapView.center = QtPositioning.coordinate(22.5937, 78.9629)
            mapView.zoomLevel = 5
        }
        onZoomInRequested: mapView.zoomLevel = Math.min(mapView.maximumZoomLevel, mapView.zoomLevel + 1)
        onZoomOutRequested: mapView.zoomLevel = Math.max(mapView.minimumZoomLevel, mapView.zoomLevel - 1)
    }

    // Bottom-left simple location-source pill
    Rectangle {
        visible: !navController.navigating
        anchors.left: parent.left
        anchors.bottom: parent.bottom
        anchors.margins: 14
        radius: 16
        color: Theme.surface
        border.color: Theme.borderSubtle
        implicitWidth: pillRow.implicitWidth + 20
        implicitHeight: 30

        RowLayout {
            id: pillRow
            anchors.centerIn: parent
            spacing: 6
            Rectangle {
                width: 8; height: 8; radius: 4
                color: navController.locationMode === "NAVIC_VERIFIED"
                       ? Theme.brandEmerald
                       : (navController.locationMode === "DEVICE_LOCATION" ? Theme.brandBlue : "#F59E0B")
            }
            Label {
                text: navController.locationStatusLabel
                font.pixelSize: 12
                font.bold: true
                color: Theme.textSecondary
            }
        }

        MouseArea {
            anchors.fill: parent
            cursorShape: Qt.PointingHandCursor
            onClicked: statusDialog.open()
        }
    }

    StatusModal {
        id: statusDialog
    }

    function openStatusDialog() {
        statusDialog.open()
    }

    function closeStatusDialog() {
        statusDialog.close()
    }
}
