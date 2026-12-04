import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import JatayuPc

Item {
    id: root
    visible: navController.navigating
    anchors.fill: parent

    signal recentreRequested()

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

    Rectangle {
        anchors.top: parent.top
        anchors.topMargin: 14
        anchors.horizontalCenter: parent.horizontalCenter
        width: Math.min(540, parent.width - 28)
        radius: 14
        color: "#0F172A"
        implicitHeight: topCol.implicitHeight + 24

        ColumnLayout {
            id: topCol
            anchors.fill: parent
            anchors.margins: 12
            spacing: 4

            RowLayout {
                Layout.fillWidth: true
                Label {
                    Layout.fillWidth: true
                    text: "JATAYU NAVIGATION (" + navController.travelProfile.toUpperCase() + ")"
                    color: "#38BDF8"
                    font.pixelSize: 11
                    font.bold: true
                }
                Label {
                    text: "Visual guidance • Voice TTS not yet implemented"
                    color: "#94A3B8"
                    font.pixelSize: 11
                }
            }

            Label {
                Layout.fillWidth: true
                text: navController.nextInstruction
                color: "#F8FAFC"
                font.pixelSize: 17
                font.bold: true
                wrapMode: Text.WordWrap
            }

            Label {
                visible: !navController.hasLocation
                Layout.fillWidth: true
                text: "Live Windows position unavailable — showing planned route preview."
                color: "#FCD34D"
                font.pixelSize: 11
                wrapMode: Text.WordWrap
            }
        }
    }

    Rectangle {
        anchors.bottom: parent.bottom
        anchors.bottomMargin: 16
        anchors.horizontalCenter: parent.horizontalCenter
        width: Math.min(540, parent.width - 28)
        radius: 14
        color: Theme.surfaceSolid
        border.color: Theme.borderSubtle
        implicitHeight: botRow.implicitHeight + 20

        RowLayout {
            id: botRow
            anchors.fill: parent
            anchors.margins: 10
            spacing: 10

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2
                Label {
                    text: root.formatDuration(navController.remainingDurationSeconds) + " • Planned route"
                    color: Theme.brandEmerald
                    font.pixelSize: 15
                    font.bold: true
                }
                Label {
                    text: "Distance: " + root.formatDistance(navController.remainingDistanceMeters)
                    color: Theme.textSecondary
                    font.pixelSize: 12
                }
            }

            Button {
                text: "Re-centre"
                onClicked: root.recentreRequested()
            }

            Button {
                text: "Exit"
                onClicked: navController.exitNavigation()
                contentItem: Text {
                    text: parent.text
                    color: "#FFFFFF"
                    font.bold: true
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                }
                background: Rectangle {
                    radius: 8
                    color: Theme.brandSaffron
                }
            }
        }
    }
}
