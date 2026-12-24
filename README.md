<div align="center">

<img src="docs/onyx.svg" width="100%" alt="Onyx — See how your accounts connect.">

**[Download for Windows x64](https://github.com/MishaSok/Onyx/releases/latest/download/Onyx.exe)** &nbsp; · &nbsp; [Russian build](https://github.com/MishaSok/Onyx/releases/latest/download/Onyx-ru.exe) &nbsp; · &nbsp; [Release notes](https://github.com/MishaSok/Onyx/releases/latest) &nbsp; · &nbsp; [Build from source](#build-from-source)

</div>

Which services still use your old email address? Link them to that mailbox in Onyx, then select it to see every connection you recorded. Keep a note on each account as you work through the changes.

Onyx is a Windows desktop app written in C++ with an embedded WebView2 interface. You add accounts and links yourself. No Onyx sign-in or cloud sync is required.

## Explore the graph

![Onyx in the Plum theme showing a mailbox connected to work, photos, cloud storage and messages](docs/graph.png)

**Create a connection.** Add two accounts, open one of them, select **Link accounts**, choose the other and press **Done**. A pulse follows the new line. Links work in both directions.

**Shape the layout.** Drag nodes, scroll to zoom and right-click to pin a node. Use the sliders on the graph to adjust attraction, repulsion and link distance. Turn off **Smooth animations** in Settings for a static view.

**Keep context.** Give an account a custom icon and as many notes as you need. Search account names, logins and note text with **Ctrl + K**.

## Work with several accounts

![Onyx table showing three selected accounts and batch actions, with one favorite protected from deletion](docs/table.png)

Choose **Select** or hold **Ctrl** while clicking. Link the selection to a common account, pin nodes or mark favorites. Deletion skips favorites and asks you to confirm the remaining names.

| Shortcut | Action |
| --- | --- |
| Ctrl + N | Add an account |
| Ctrl + F | Focus the account filter |
| Ctrl + K | Jump to an account or note |
| Ctrl + A | Select visible accounts outside a text field |
| Shift + click | Select a range |
| Esc | Leave the current dialog, selection or account panel |

## Get started

1. Download one of the two executables from [Releases](https://github.com/MishaSok/Onyx/releases). Both use the same local database. Close the other build before switching languages.
2. Run the executable on Windows x64. If needed, install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
3. Follow the first-run tour. It uses temporary practice accounts. Replay it from **Settings → Take the tour**.

## Where your data lives

Onyx stores accounts, optional passwords, notes, custom icons and preferences in `%LOCALAPPDATA%\OrbitAccounts\accounts.dat`. The folder name is retained for compatibility with earlier versions. Moving the executable to another folder on the same PC does not move your data.

The database is encrypted with Windows DPAPI for the current user. This does **not** prevent someone using your unlocked Windows session from opening Onyx. There is no separate master password. Do not rely on copying the database alone to restore access under another Windows profile.

**Keep real data out of Git.** Never attach your database, backups, WebView2 profile or personal screenshots to an issue. The screenshots here use fictional accounts under `example.test`.

## Build from source

Use an **x64 Native Tools Command Prompt for Visual Studio** with the Desktop development with C++ workload, Windows SDK and Python 3.10 or later.

```bat
git clone https://github.com/MishaSok/Onyx.git
cd Onyx
git config --local core.hooksPath .githooks
python build.py
python build.py --lang ru
```

The build script verifies a pinned Microsoft WebView2 SDK package, embeds the interface and links the loader statically. Outputs are `build/en/Onyx.exe` and `build/ru/Onyx-ru.exe`. The first build needs internet access to download the SDK.

| Source | Purpose |
| --- | --- |
| [Onyx.cpp](src/Onyx.cpp) | Windows host, encrypted storage and WebView2 bridge |
| [app.js](src/app.js) | Graph simulation, onboarding, search and editing |
| [app.css](src/app.css) · [index.html](src/index.html) | Themes and layout |
| [ru.json](src/ru.json) | Russian translations for the English strings in double brackets |

### Safe screenshots and commits

Run `Onyx.exe --preview` or `Onyx.exe --preview-table` from an empty scratch directory to produce `graph.png` or `table.png`. Both modes use fictional data and a separate WebView2 profile. Inspect images before replacing the files in `docs/`.

New files are ignored by default. The optional local [pre-commit hook](.githooks/pre-commit) also rejects unapproved paths and checks for common secret patterns. Enable it in each clone using the command above. Review `git diff --cached` before publishing. These checks cannot identify all private information inside approved files.

### Third-party notices

Microsoft WebView2 SDK [license](WebView2-LICENSE.txt) and [notices](WebView2-NOTICE.txt).
