# Synqo

Use your Android phone as a gamepad for Windows over USB or Wi-Fi. Synqo supports up to four players, four control layouts and button remapping.

## Getting started

1. Download Synqo.apk and Synqo-Windows.zip from Releases.
2. Extract the Windows ZIP and open Synqo.exe.
3. Install the Android app and connect using USB or the room code / QR on the same Wi-Fi network.
4. Choose a layout in Android settings and test your inputs in the Hub.

## Requirements

Windows needs the virtual gamepad driver for Xbox controller emulation. USB mode requires Android USB debugging. Wi-Fi mode requires both devices on the same network.

## Source code

- [Full guide: controls, layouts, limits and build steps](work/native/README.md)
- `work/native`: Android app, Windows Hub and build scripts
- `work/latency`: checks for input, pairing and layouts
