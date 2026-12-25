<div align="center">

<img src="docs/onyx.svg" width="100%" alt="Onyx — See how your accounts connect.">

**[Download for Windows x64](https://github.com/MishaSok/Onyx/releases/latest/download/Onyx.exe)** &nbsp; · &nbsp; [Russian build](https://github.com/MishaSok/Onyx/releases/latest/download/Onyx-ru.exe) &nbsp; · &nbsp; [Release notes](https://github.com/MishaSok/Onyx/releases/latest) &nbsp; · &nbsp; [Build from source](#build-from-source)

</div>

Which services still use your old email address? Link them to that mailbox in Onyx, then select it to see every connection you recorded. Keep a note on each account as you work through the changes.

Onyx is a Windows desktop app written in C++ with an embedded WebView2 interface. You add accounts and links yourself. No Onyx sign-in or cloud sync is required.

## Onyx 1.0.2

**Coming from 4.7?** The project has moved to a new version sequence. Install the current release manually once. The historical tag `v4.7.0` is excluded from automatic update offers.

- Change your master password from Settings and unlock your vault each time Onyx opens.
- [Move your entire vault to another computer](#move-to-another-computer) with a password-protected backup.
- Lock immediately with **Ctrl + L** or choose an inactivity timeout.
- Check GitHub Releases in the background and install an update from Settings.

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
| Ctrl + L | Lock the vault immediately |
| Ctrl + N | Add an account |
| Ctrl + F | Focus the account filter |
| Ctrl + K | Jump to an account or note |
| Ctrl + A | Select visible accounts outside a text field |
| Shift + click | Select a range |
| Esc | Leave the current dialog, selection or account panel |

## Get started

1. Download one of the two executables from [Releases](https://github.com/MishaSok/Onyx/releases). Both use the same local database. Close the other build before switching languages.
2. Run the executable on Windows x64. If needed, install the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
3. Create and confirm a master password of at least 12 characters. **There is no password reset.** Keep a copy in a safe place outside Onyx.
4. Follow the first-run tour. It uses temporary practice accounts. Replay it from **Settings → Take the tour**.

## Where your data lives

Onyx stores accounts, optional passwords, notes, custom icons and preferences in `%LOCALAPPDATA%\OrbitAccounts\accounts.dat`. The folder name is retained for compatibility with earlier versions. Moving the executable to another folder on the same PC does not move your data.

### Move to another computer

1. Open **Settings → Portable backups → Create encrypted backup**. Choose a new `.onyx` filename. Enter your current master password and choose a separate backup password of at least 12 characters. **There is no recovery for either password.**
2. Wait for verification. The file includes accounts, saved credentials, all notes, links, favorites, graph positions, settings and the entire custom icon library, including unused icons. Onyx encrypts the full vault with AES-256-GCM using a random 12-byte nonce and a 16-byte authentication tag. The backup password uses PBKDF2-HMAC-SHA256 with a fresh 32-byte salt and 600,000 iterations. The file is independent of the source Windows profile.
3. Transfer the file securely. Keep its password separately. On the destination PC, launch Onyx 1.0.2 or newer and set or enter the **destination** master password. Finish or skip the tour.
4. Choose **Settings → Restore from backup**. Select the file, enter the destination master password and backup password, then review the counts. **Replace and lock** replaces all local data and settings, including favorites. There is no merge. Sign back in using the destination master password. Check the restored data before deleting anything on the original PC.

Before replacement, Onyx saves the destination database as `accounts.dat.before-restore-*.bak` next to `accounts.dat`. This is a local recovery snapshot tied to the destination Windows profile and master password at that time. To roll back, close Onyx, preserve the current database under another name and copy the snapshot to `accounts.dat` in the same folder.

### Master password and locking

Choose **Settings → Security → Change master password**, enter the current password and confirm a different new password of at least 12 characters. Onyx verifies the re-encrypted vault before replacing the active file. Existing portable backups and local snapshots retain their previous passwords.


The app uses [Windows DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata) with additional entropy derived from the master password using [Windows CNG](https://learn.microsoft.com/en-us/windows/win32/api/bcrypt/nf-bcrypt-bcryptderivekeypbkdf2). PBKDF2-HMAC-SHA256 uses 600,000 iterations and a random 32-byte salt. The file contains a format marker, the salt and protected data. The app does not save the master password or derived key in a configuration file.

Unlocking requires both the master password and access to the original Windows profile. The app clears its session key on lock. Protect your Windows account as well. This does not protect an unlocked session against malicious software. These builds have not undergone an independent security audit.

Under **Settings → Security**, choose **1, 2, 5, 10, 15, 30 or 60 minutes**. The default is **5 minutes**. Only activity inside Onyx resets this timer. Use **Lock now** before leaving your computer.

### Upgrading an existing vault

Close older builds first. At the first launch, set the password yourself before allowing anyone else to use the Windows session. Onyx reads the previous database, encrypts a temporary copy, verifies the decrypted contents and keeps a protected migration snapshot beside the database before replacing it. The snapshot also requires your new password and Windows profile. **Earlier builds cannot open the new format.** Older backup files created before this migration retain their original protection. Store them securely.

### In-app updates

Onyx checks the [latest public release](https://github.com/MishaSok/Onyx/releases/latest) on startup, even before unlock. It sends a normal HTTPS request without your GitHub credentials or vault contents. You can work offline if the check fails.

Open **Settings → Check for updates**. When an update is available, choose **Update and restart** and confirm. Onyx downloads the matching language build, checks the size and SHA-256 digest from the GitHub Releases API, waits for pending saves and replaces the executable in its existing folder. It keeps the previous executable with a `.previous` suffix. The vault stays in Local AppData. Enter your master password again after restart.

Use a folder where you can write files. If automatic installation fails, close Onyx and download the latest executable manually. Packages are unsigned. The integrity check relies on the GitHub repository and HTTPS, not a separate publisher signature.

**Keep real data out of Git.** Never attach your database, backups, WebView2 profile or personal screenshots to an issue. The screenshots here use fictional accounts under `example.test`.

## Build from source

Use an **x64 Native Tools Command Prompt for Visual Studio** with the Desktop development with C++ workload, Windows 10/11 SDK with C++/WinRT and Python 3.10 or later.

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
| [vault.hpp](src/vault.hpp) | Password derivation, encryption and verified migration |
| [update.hpp](src/update.hpp) | Release lookup, integrity checks and executable replacement |
| [app.js](src/app.js) | Graph simulation, onboarding, search and editing |
| [app.css](src/app.css) · [index.html](src/index.html) | Themes and layout |
| [ru.json](src/ru.json) | Russian translations for the English strings in double brackets |

### Verify a build

After building the English executable, run `python tests/smoke.py` from the same x64 developer prompt. It uses a temporary test profile, a random test password, fictional records and a local update fixture. It tests setup, migration, incorrect passwords, manual locking, password rotation, portable backup, corrupted files, restore cancellation, simulated inactivity, restart and replacement of a disposable executable. It never uses your normal database or downloads a release.

### Safe screenshots and commits

Run `Onyx.exe --preview` or `Onyx.exe --preview-table` from an empty scratch directory to produce `graph.png` or `table.png`. Both modes use fictional data and a separate WebView2 profile. Inspect images before replacing the files in `docs/`.

New files are ignored by default. The optional local [pre-commit hook](.githooks/pre-commit) also rejects unapproved paths and checks for common secret patterns. Enable it in each clone using the command above. Review `git diff --cached` before publishing. These checks cannot identify all private information inside approved files.

### Third-party notices

Microsoft WebView2 SDK [license](WebView2-LICENSE.txt) and [notices](WebView2-NOTICE.txt).
