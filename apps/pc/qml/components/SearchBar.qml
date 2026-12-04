import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import JatayuPc

ColumnLayout {
    id: root
    spacing: 8

    signal openDirectionsRequested()
    signal openStatusRequested()

    function focusSearchInput() {
        searchField.forceActiveFocus()
    }

    Rectangle {
        Layout.fillWidth: true
        height: 48
        radius: 12
        color: Theme.surface
        border.color: Theme.borderSubtle
        border.width: 1

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 8
            anchors.rightMargin: 8
            spacing: 6

            ToolButton {
                Layout.preferredWidth: 34
                Layout.preferredHeight: 34
                Accessible.name: "JATAYU Location and Settings"
                onClicked: root.openStatusRequested()
                contentItem: Image {
                    source: "qrc:/icons/jatayu.svg"
                    sourceSize.width: 26
                    sourceSize.height: 26
                    fillMode: Image.PreserveAspectFit
                }
                background: Rectangle {
                    radius: 8
                    color: parent.hovered ? Theme.surfaceSubtle : "transparent"
                }
            }

            TextField {
                id: searchField
                Layout.fillWidth: true
                placeholderText: "Search India — cities, streets, landmarks..."
                color: Theme.textPrimary
                placeholderTextColor: Theme.textMuted
                font.pixelSize: 14
                text: navController.searchQuery
                onTextEdited: navController.searchQuery = text
                onAccepted: navController.submitSearch()
                background: Item {}
            }

            ToolButton {
                visible: navController.searchQuery.length > 0
                Layout.preferredWidth: 32
                Layout.preferredHeight: 32
                text: "✕"
                font.pixelSize: 13
                onClicked: navController.clearDestination()
                background: Rectangle {
                    radius: 8
                    color: parent.hovered ? Theme.surfaceSubtle : "transparent"
                }
            }

            ToolButton {
                Layout.preferredWidth: 34
                Layout.preferredHeight: 34
                text: "↱"
                font.pixelSize: 17
                font.bold: true
                onClicked: root.openDirectionsRequested()
                contentItem: Text {
                    text: parent.text
                    font: parent.font
                    color: Theme.brandSaffron
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                }
                background: Rectangle {
                    radius: 8
                    color: parent.hovered ? "#1AEA580C" : "transparent"
                }
            }
        }
    }

    Rectangle {
        Layout.fillWidth: true
        visible: navController.searchLoading
                 || navController.searchError.length > 0
                 || navController.searchEmptyMessage.length > 0
                 || navController.suggestions.length > 0
        radius: 12
        color: Theme.surface
        border.color: Theme.borderSubtle
        border.width: 1
        implicitHeight: dropColumn.implicitHeight + 12

        ColumnLayout {
            id: dropColumn
            anchors.fill: parent
            anchors.margins: 6
            spacing: 4

            Label {
                visible: navController.searchLoading
                Layout.fillWidth: true
                padding: 8
                text: "Searching OpenStreetMap places..."
                color: Theme.textSecondary
                font.pixelSize: 13
            }

            Rectangle {
                visible: !navController.searchLoading && navController.searchError.length > 0
                Layout.fillWidth: true
                radius: 8
                color: Theme.errorBg
                implicitHeight: errLbl.implicitHeight + 12
                Label {
                    id: errLbl
                    anchors.fill: parent
                    anchors.margins: 6
                    text: navController.searchError
                    color: Theme.errorText
                    wrapMode: Text.WordWrap
                    font.pixelSize: 12
                }
            }

            Label {
                visible: !navController.searchLoading && navController.searchError.length === 0
                         && navController.searchEmptyMessage.length > 0
                         && navController.suggestions.length === 0
                Layout.fillWidth: true
                padding: 8
                text: navController.searchEmptyMessage
                color: Theme.textSecondary
                wrapMode: Text.WordWrap
                font.pixelSize: 13
            }

            Repeater {
                model: navController.searchLoading ? [] : navController.suggestions
                delegate: Rectangle {
                    required property int index
                    required property var modelData
                    Layout.fillWidth: true
                    implicitHeight: itemCol.implicitHeight + 14
                    radius: 8
                    color: itemMouse.containsMouse ? Theme.surfaceSubtle : "transparent"

                    ColumnLayout {
                        id: itemCol
                        anchors.fill: parent
                        anchors.margins: 7
                        spacing: 2
                        Label {
                            Layout.fillWidth: true
                            text: modelData.name
                            font.pixelSize: 13
                            font.bold: true
                            color: Theme.textPrimary
                            elide: Text.ElideRight
                        }
                        Label {
                            Layout.fillWidth: true
                            text: modelData.displayName
                            font.pixelSize: 11
                            color: Theme.textMuted
                            elide: Text.ElideRight
                        }
                    }

                    MouseArea {
                        id: itemMouse
                        anchors.fill: parent
                        hoverEnabled: true
                        cursorShape: Qt.PointingHandCursor
                        onClicked: navController.selectSuggestion(index)
                    }
                }
            }
        }
    }
}
