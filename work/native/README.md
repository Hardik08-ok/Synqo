# Synqo • Android 0.4.2

## Windows Hub
The pairing panel shows the room code, QR and PC IP. Use Invite players for a larger QR. Click the IP or the copy icon beside the code to copy it. The refresh icon generates a replacement code after confirmation. Lock room hides the pairing information and keeps current players connected. Select any connected player to open their input test or disconnect them.

## Connect and play
1. Keep Synqo.exe beside its DLLs. Open it on the PC. Each launch creates a fresh six-digit room code.
2. On Android 8 or later, open Synqo and enter a name. Choose a connection.
   - **USB** — Connect one phone with a data cable. Allow USB debugging only on a PC you trust. In the Windows Hub click USB, then Enable USB. When the Hub says USB ready, select USB on the phone, enter the room code and tap Join room.
   - **Wi-Fi** — Connect both devices to the same trusted local network. Scan the Hub QR code in Synqo on Android. Scanning chooses Wi-Fi even if your last connection used USB. The optional camera is used locally. You can also select Wi-Fi, enter the PC IPv4 address and room code and tap Join room.
3. Tap Open gamepad. The PC registers one virtual Xbox 360 controller per phone. Check Input test in Synqo or press Win + R and run joy.cpl. The monitor is read-only and your game continues to receive input.
4. Leave the Hub running and the phone app in the foreground. Launch your game after connecting. A game must support local multiplayer to use several controllers. Connect the primary player first. The P number is the player in the Synqo room. The Xbox number is the Windows XInput slot used by games. When Windows assigns a higher slot despite an empty lower one, the Hub tries one additional virtual controller during pairing and keeps the lower confirmed slot. Other controllers are left connected. If a game only accepts Xbox 1, connect Synqo before other controllers and open the game after pairing.
5. Both sticks start at neutral wherever you touch inside them. Drag to move and lift to centre. The first 8% of travel filters small accidental movements. A quick centre tap clicks L3 or R3. Open the sliders to turn off centre clicks or fixed sticks, adjust sensitivity, swap the D-pad position or change haptics. Triggers currently send full pull or release. Slide one thumb around the D-pad to change direction. Between two arrows it presses both.
6. The arrow returns to your room. Choose Leave room to finish or switch connection types.

## Choose a layout and remap buttons
Tap the sliders on the Android pairing screen or gamepad, select a preview card and tap **Done**. Windows continues to see an Xbox 360 controller.

- **Synqo Original** is the default. The original layout and Xbox button names stay the same.
- **PlayStation** uses symmetric sticks. Cross, circle, square and triangle send A, B, X and Y respectively. L1 and R1 are the bumpers. L2 and R2 are the triggers.
- **Nintendo** puts A on the right and B at the bottom. The letters send matching Xbox letters. L and R are the bumpers. ZL and ZR are the triggers.
- **Custom** uses your saved positions and sizes. Upgrading with an active edited layout automatically selects Custom to preserve it.

Choose **Remap buttons** to see each phone button and its Xbox action. Tap any two buttons to exchange their outputs. **Save** applies the selected layout and mappings. **Layouts** returns to the cards with your edits pending until you tap **Done**. Closing without saving discards pending changes. **Reset** restores the selected layout’s original assignments. A green tag on the gamepad shows a changed output. Stick taps can be remapped independently of analog movement. Keep centre taps enabled to use them.

## Edit the Android gamepad
Tap **Edit custom** in Controller settings. Saving switches to Custom. You can edit before connecting. During editing the phone keeps the connection neutral.

1. Drag a stick, button or the D-pad. The four D-pad arrows move together. You can position A, B, X and Y individually.
2. Tap a control and use **−** or **+** to resize it from 70% to 150%. Move red controls away from each other or the fixed toolbar, logo and player name before saving.
3. Use **Undo** to step back, **Cancel** to discard edits, or **Reset** followed by **Save** to restore the original positions and sizes.
4. Tap **Save** to store your layout on this phone. The standard layout and the one with **Swap left stick & D-pad** enabled each retain their own positions. The Windows input test uses a standard diagram.

## USB setup
The test build uses the Android SDK Platform-Tools installation at `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`. One wired phone and up to three Wi-Fi phones can share the Hub. USB uses a loopback connection over ADB reverse on phone port 38428. It needs no new inbound firewall rule. Enable USB again each time you launch the Hub. After unplugging, reconnect the cable, disable and re-enable USB in the Hub, then rejoin. You can turn off USB debugging when finished.

For Sekiro, start with one controller. On default controls, try moving the left stick, turning the camera with the right stick, tapping the right stick centre to lock on, and tapping LB to deflect. Try a low-pressure area before testing combat. If the game ignores the pad, confirm the input in joy.cpl, disconnect competing controllers and restart the game while Synqo is connected.

## Connectivity and limits
- UDP 38427. If the port is busy on launch, the Hub starts in USB-only mode and retries the same address every two seconds. Use a trusted shared LAN. Avoid guest Wi-Fi with device isolation. The Hub binds to one local IPv4 address, preferring adapters connected to a router, then Wi-Fi. Restart it after changing networks. Only allow the intended subnet, adapter, program and port through Windows Firewall. The rule created on the development PC is scoped to that PC's original IP address and installation path. A change to either may require a rule update.
- The latency number is sampled phone-to-Hub round-trip time. Display, touch processing and game timing contribute additional delay. Changes are sent immediately. If a Wi-Fi delay delivers several presses at once, the Hub shows each one for about 20 ms so games can see it. Wi-Fi repeats recent changes about every 8 ms, then backs off to 16 ms and finally 32 ms. USB refreshes idle state about every 32 ms. The Android app requests low-latency Wi-Fi on supported devices while playing wirelessly. The host centres the controls after roughly 300 ms without input and removes a silent pad after five seconds. Switching away from the Android app can disconnect it. Rejoin to resume.
- Pairing uses a short room code with a random challenge and authenticated input packets. Traffic is not encrypted. Keep the code private, lock the room after joining, and never forward this port to the internet. The code has limited entropy. This is a development build for trusted networks.
- Windows x64 requires .NET Framework 4.8, WebView2 Runtime and ViGEmBus. The last component is an archived driver. The signed final installer was tested on the development PC. See https://github.com/nefarius/ViGEmBus/releases/tag/v1.22.0
- Close the Hub to release virtual controllers. The firewall rule can be removed in Windows Defender Firewall with Advanced Security under Inbound Rules, named Synqo Hub - Wi-Fi 192.168.0.0-24. The driver can be uninstalled from Installed apps if no other apps depend on it.

## Build from the source archive
Use PowerShell 7 on Windows x64, Node.js 20+, Android Studio JBR (tested JDK 25), Android SDK build-tools 36.0.0 and platform android-37.0. Set JAVA_HOME and ANDROID_HOME if installed outside their standard locations. Expand the source archive in an empty directory. From that directory run the commands below.

    ./work/native/dependencies.ps1
    ./work/native/android.ps1
    ./work/native/windows.ps1

The scripts download pinned libraries, embed the shared UI locally, compile the Java and C# apps and place the builds under outputs. Build scripts do not change drivers or firewall rules. The first Android build generates a private development signing key under work/signing. Keep that directory private and backed up. The original key is excluded from the archive. An APK signed with a different key cannot update the existing installation in place. Rebuild in the original workspace to retain the original signing key.

Hub.cs owns the Windows UDP receiver, validation, watchdog and ViGEm output. UsbBridge.cs handles the wired connection. Synqo.cs hosts the Windows interface. Link.java implements both transports. Main.java handles lifecycle, TouchDriver.java handles native touch events and TouchPad.java tracks controller state. Scan.java implements the camera scanner. common.js, design.css and art.js contain the shared controls and artwork. Android and Windows have separate JS entry points. Verify.cs and Probe.cs are standalone developer checks for XInput.

To check stick behaviour and input queuing from the extracted archive with a JDK on PATH, run

    javac -d work/latency work/native/TouchPad.java work/native/Link.java work/latency/PadChecks.java
    java -cp work/latency app.synqo.pad.PadChecks

## Components
ZXing core 3.5.3 is licensed under Apache 2.0. QRCoder 1.9.0 and ViGEmClient from Nefarius.ViGEm.Client 1.21.256 use MIT licenses. Manrope and Space Grotesk use the SIL Open Font License. License texts are included in the source folder. The Windows output includes the Microsoft WebView2 SDK license and notice.
