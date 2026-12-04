import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import JatayuPc

ColumnLayout {
    id: root
    spacing: 8

    property bool layersOpen: false
    property var supportedMapTypes: []
    property int activeMapTypeIndex: 0

    signal mapTypeSelected(int index)
    signal locateRequested()
    signal resetCompassRequested()
    signal zoomInRequested()
    signal zoomOutRequested()

    Rectangle {
        visible: root.layersOpen
        Layout.alignment: Qt.AlignRight
        radius: 12
        color: Theme.surface
        border.color: Theme.borderSubtle
        implicitWidth: 195
        implicitHeight: layersCol.implicitHeight + 16

        ColumnLayout {
            id: layersCol
            anchors.fill: parent
            anchors.margins: 8
            spacing: 4

            Label {
                text: "Map Layers (OSM)"
                font.pixelSize: 11
                font.bold: true
                color: Theme.textMuted
            }

            Repeater {
                model: root.supportedMapTypes
                delegate: Button {
                    required property int index
                    required property var modelData
                    Layout.fillWidth: true
                    text: modelData.description || modelData.name
                    onClicked: {
                        root.mapTypeSelected(index)
                        root.layersOpen = false
                    }
                    background: Rectangle {
                        radius: 7
                        color: index === root.activeMapTypeIndex ? "#FFF7ED" : "transparent"
                    }
                }
            }

            CheckBox {
                text: "Official India Border"
                checked: navController.showIndiaBoundary
                onToggled: navController.showIndiaBoundary = checked
                font.pixelSize: 12
            }
        }
    }

    Rectangle {
        Layout.alignment: Qt.AlignRight
        radius: 12
        color: Theme.surface
        border.color: Theme.borderSubtle
        implicitWidth: 42
        implicitHeight: 126

        ColumnLayout {
            anchors.fill: parent
            spacing: 0
            ToolButton {
                Layout.fillWidth: true
                Layout.fillHeight: true
                text: "☰"
                font.pixelSize: 15
                ToolTip.visible: hovered
                ToolTip.text: "Map layers & India boundary"
                onClicked: root.layersOpen = !root.layersOpen
            }
            ToolButton {
                Layout.fillWidth: true
                Layout.fillHeight: true
                text: "◎"
                ToolTip.visible: hovered
                ToolTip.text: "Current location"
                onClicked: root.locateRequested()
            }
            ToolButton {
                Layout.fillWidth: true
                Layout.fillHeight: true
                text: "N"
                font.bold: true
                ToolTip.visible: hovered
                ToolTip.text: "Compass / Reset India view"
                onClicked: root.resetCompassRequested()
            }
        }
    }

    Rectangle {
        Layout.alignment: Qt.AlignRight
        radius: 12
        color: Theme.surface
        border.color: Theme.borderSubtle
        implicitWidth: 42
        implicitHeight: 84

        ColumnLayout {
            anchors.fill: parent
            spacing: 0
            ToolButton {
                Layout.fillWidth: true
                Layout.fillHeight: true
                text: "+"
                font.pixelSize: 17
                font.bold: true
                onClicked: root.zoomInRequested()
            }
            ToolButton {
                Layout.fillWidth: true
                Layout.fillHeight: true
                text: "−"
                font.pixelSize: 17
                font.bold: true
                onClicked: root.zoomOutRequested()
            }
        }
    }
}
