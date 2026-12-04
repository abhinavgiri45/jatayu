import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import JatayuPc

Dialog {
    id: root
    objectName: "statusDialog"
    modal: true
    anchors.centerIn: parent
    width: Math.min(480, parent ? parent.width - 32 : 460)
    title: "JATAYU — Location & Backend Status"
    background: Rectangle {
        radius: 14
        color: Theme.surfaceSolid
        border.color: Theme.borderSubtle
        border.width: 1
    }

    ColumnLayout {
        width: parent.width
        spacing: 10

        Rectangle {
            Layout.fillWidth: true
            radius: 8
            color: Theme.noteBg
            implicitHeight: modeLbl.implicitHeight + 14
            Label {
                id: modeLbl
                anchors.fill: parent
                anchors.margins: 7
                text: "Location Mode: " + navController.locationMode + "\n" + navController.locationReason
                color: Theme.noteText
                wrapMode: Text.WordWrap
                font.pixelSize: 12
            }
        }

        CheckBox {
            text: "Strict NavIC-Only Mode (never substitute GPS)"
            checked: navController.requireNavicOnly
            onToggled: navController.requireNavicOnly = checked
            font.pixelSize: 12
        }

        Label {
            Layout.fillWidth: true
            text: "Backend: " + navController.apiStatusText + "\nGraphics: " + graphicsBackend + " (" + gpuAdapterName + ")"
            font.pixelSize: 11
            color: Theme.textSecondary
            wrapMode: Text.WordWrap
        }

        RowLayout {
            Layout.fillWidth: true
            spacing: 6
            TextField {
                id: apiUrlField
                Layout.fillWidth: true
                text: navController.apiBaseUrl
                font.pixelSize: 12
            }
            Button {
                text: "Apply"
                onClicked: navController.apiBaseUrl = apiUrlField.text
            }
        }

        Label {
            Layout.fillWidth: true
            text: "Map data © OpenStreetMap contributors (ODbL 1.0). India boundary overlay CC-0 (DataMeet / SoI-aligned). Licensed under GNU GPL-3.0."
            font.pixelSize: 11
            color: Theme.textMuted
            wrapMode: Text.WordWrap
        }

        Button {
            Layout.alignment: Qt.AlignRight
            text: "Close"
            onClicked: root.close()
        }
    }
}
