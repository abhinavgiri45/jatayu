import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import JatayuPc

Rectangle {
    id: root
    visible: navController.hasSelectedPlace || navController.directionsOpen
    radius: 14
    color: Theme.surface
    border.color: Theme.borderSubtle
    border.width: 1
    implicitHeight: Math.min(contentCol.implicitHeight + 24, 540)

    property bool showSteps: false

    function formatDistance(meters) {
        if (meters < 1000) return Math.round(meters) + " m"
        return (meters / 1000).toFixed(1) + " km"
    }

    function formatDuration(seconds) {
        var mins = Math.round(seconds / 60)
        if (mins < 60) return Math.max(1, mins) + " min"
        var hrs = Math.floor(mins / 60)
        var rem = mins % 60
        return rem === 0 ? hrs + " hr" : hrs + " hr " + rem + " min"
    }

    Flickable {
        anchors.fill: parent
        anchors.margins: 12
        contentHeight: contentCol.implicitHeight
        clip: true
        boundsBehavior: Flickable.StopAtBounds

        ColumnLayout {
            id: contentCol
            width: parent.width
            spacing: 10

            RowLayout {
                Layout.fillWidth: true
                spacing: 8
                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 2
                    Label {
                        Layout.fillWidth: true
                        text: navController.directionsOpen ? "Directions" : navController.selectedPlaceName
                        font.pixelSize: 16
                        font.bold: true
                        color: Theme.textPrimary
                        wrapMode: Text.WordWrap
                    }
                    Label {
                        visible: !navController.directionsOpen
                        Layout.fillWidth: true
                        text: navController.selectedPlaceAddress
                        font.pixelSize: 12
                        color: Theme.textSecondary
                        wrapMode: Text.WordWrap
                    }
                }
                ToolButton {
                    text: "✕"
                    onClicked: {
                        if (navController.directionsOpen) {
                            navController.directionsOpen = false
                        } else {
                            navController.clearDestination()
                        }
                    }
                }
            }

            // Place selection actions
            ColumnLayout {
                visible: !navController.directionsOpen && navController.hasSelectedPlace
                Layout.fillWidth: true
                spacing: 8

                Label {
                    text: navController.selectedLat.toFixed(5) + "°, " + navController.selectedLon.toFixed(5) + "°"
                    font.pixelSize: 11
                    color: Theme.textMuted
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 8
                    Button {
                        Layout.fillWidth: true
                        text: "Get Directions"
                        onClicked: navController.directionsOpen = true
                        contentItem: Text {
                            text: parent.text
                            color: "#FFFFFF"
                            font.bold: true
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                        }
                        background: Rectangle {
                            radius: 9
                            color: parent.hovered ? Theme.brandSaffronHover : Theme.brandSaffron
                        }
                    }
                    Button {
                        text: "Clear"
                        onClicked: navController.clearDestination()
                        background: Rectangle {
                            radius: 9
                            color: Theme.surfaceSolid
                            border.color: Theme.borderSubtle
                        }
                    }
                }
            }

            // Directions mode
            ColumnLayout {
                visible: navController.directionsOpen
                Layout.fillWidth: true
                spacing: 8

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 6
                    TextField {
                        Layout.fillWidth: true
                        placeholderText: "Starting point (type city or place)"
                        text: navController.originQuery
                        onTextEdited: navController.originQuery = text
                        onAccepted: navController.submitOriginSearch()
                        font.pixelSize: 13
                    }
                    Button {
                        text: "Locate"
                        onClicked: navController.useCurrentLocationAsOrigin()
                    }
                }

                Repeater {
                    model: navController.originSuggestions
                    delegate: Rectangle {
                        required property int index
                        required property var modelData
                        Layout.fillWidth: true
                        implicitHeight: origCol.implicitHeight + 10
                        radius: 6
                        color: origMouse.containsMouse ? Theme.surfaceSubtle : Theme.surfaceSolid
                        border.color: Theme.borderSubtle
                        ColumnLayout {
                            id: origCol
                            anchors.fill: parent
                            anchors.margins: 5
                            Label { text: modelData.name; font.bold: true; font.pixelSize: 12 }
                            Label { text: modelData.displayName; font.pixelSize: 11; color: Theme.textMuted; elide: Text.ElideRight; Layout.fillWidth: true }
                        }
                        MouseArea {
                            id: origMouse
                            anchors.fill: parent
                            hoverEnabled: true
                            onClicked: navController.selectOriginSuggestion(index)
                        }
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    Label {
                        Layout.fillWidth: true
                        text: "Start: " + (navController.hasOrigin ? navController.originLabel : "Select starting point")
                        font.pixelSize: 11
                        color: Theme.textMuted
                        elide: Text.ElideRight
                    }
                    Button {
                        visible: navController.hasOrigin && navController.hasSelectedPlace
                        text: "⇅ Swap"
                        font.pixelSize: 11
                        onClicked: navController.swapEndpoints()
                    }
                }

                Rectangle {
                    Layout.fillWidth: true
                    radius: 8
                    color: Theme.surfaceSubtle
                    implicitHeight: destLbl.implicitHeight + 12
                    Label {
                        id: destLbl
                        anchors.fill: parent
                        anchors.margins: 6
                        text: "To: " + (navController.hasSelectedPlace ? navController.selectedPlaceName : "Search or click map")
                        font.pixelSize: 12
                        color: Theme.textPrimary
                        elide: Text.ElideRight
                    }
                }

                RowLayout {
                    Layout.fillWidth: true
                    spacing: 6
                    Button {
                        Layout.fillWidth: true
                        text: "Driving"
                        onClicked: navController.travelProfile = "driving"
                        background: Rectangle {
                            radius: 8
                            color: navController.travelProfile === "driving" ? "#EFF6FF" : Theme.surfaceSolid
                            border.color: navController.travelProfile === "driving" ? Theme.brandBlue : Theme.borderSubtle
                        }
                    }
                    Button {
                        Layout.fillWidth: true
                        text: "Walking"
                        onClicked: navController.travelProfile = "walking"
                        background: Rectangle {
                            radius: 8
                            color: navController.travelProfile === "walking" ? "#EFF6FF" : Theme.surfaceSolid
                            border.color: navController.travelProfile === "walking" ? Theme.brandBlue : Theme.borderSubtle
                        }
                    }
                }

                Button {
                    Layout.fillWidth: true
                    enabled: !navController.routeLoading
                    text: navController.routeLoading ? "Calculating route..." : "Calculate Route"
                    onClicked: navController.calculateRoutes()
                }

                Rectangle {
                    visible: navController.routeError.length > 0
                    Layout.fillWidth: true
                    radius: 8
                    color: Theme.errorBg
                    implicitHeight: rErrLbl.implicitHeight + 12
                    Label {
                        id: rErrLbl
                        anchors.fill: parent
                        anchors.margins: 6
                        text: navController.routeError
                        color: Theme.errorText
                        wrapMode: Text.WordWrap
                        font.pixelSize: 12
                    }
                }

                Repeater {
                    model: navController.routes
                    delegate: Rectangle {
                        required property int index
                        required property var modelData
                        Layout.fillWidth: true
                        implicitHeight: rRow.implicitHeight + 14
                        radius: 9
                        color: index === navController.selectedRouteIndex ? "#FFF7ED" : Theme.surfaceSolid
                        border.color: index === navController.selectedRouteIndex ? Theme.brandSaffron : Theme.borderSubtle

                        RowLayout {
                            id: rRow
                            anchors.fill: parent
                            anchors.margins: 7
                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 1
                                Label {
                                    text: root.formatDuration(modelData.durationSeconds)
                                    font.bold: true
                                    font.pixelSize: 14
                                }
                                Label {
                                    Layout.fillWidth: true
                                    text: "Route " + (index + 1) + ": " + modelData.summary
                                    font.pixelSize: 11
                                    color: Theme.textMuted
                                    elide: Text.ElideRight
                                }
                            }
                            Label {
                                text: root.formatDistance(modelData.distanceMeters)
                                font.bold: true
                                color: Theme.brandSaffron
                                font.pixelSize: 13
                            }
                        }
                        MouseArea {
                            anchors.fill: parent
                            cursorShape: Qt.PointingHandCursor
                            onClicked: navController.selectRoute(index)
                        }
                    }
                }

                Button {
                    visible: navController.activeRouteSteps.length > 0
                    Layout.fillWidth: true
                    text: root.showSteps ? "Hide Turn Steps" : "View Turn Steps (" + navController.activeRouteSteps.length + ")"
                    onClicked: root.showSteps = !root.showSteps
                }

                Repeater {
                    model: root.showSteps ? navController.activeRouteSteps : []
                    delegate: Label {
                        required property int index
                        required property var modelData
                        Layout.fillWidth: true
                        text: (index + 1) + ". " + modelData.instruction + " (" + root.formatDistance(modelData.distanceMeters) + ")"
                        font.pixelSize: 11
                        color: Theme.textSecondary
                        wrapMode: Text.WordWrap
                    }
                }

                Button {
                    visible: navController.routes.length > 0
                    Layout.fillWidth: true
                    text: "Start Navigation"
                    onClicked: navController.startNavigation()
                    contentItem: Text {
                        text: parent.text
                        color: "#FFFFFF"
                        font.bold: true
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                    }
                    background: Rectangle {
                        radius: 9
                        color: parent.hovered ? Theme.brandSaffronHover : Theme.brandSaffron
                    }
                }
            }
        }
    }
}
