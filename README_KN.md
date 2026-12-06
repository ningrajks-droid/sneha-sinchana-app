# ಸ್ನೇಹ ಸಿಂಚನ — Google Apps Script Web App

ಈ ಪ್ಯಾಕೇಜ್‌ನಲ್ಲಿ ಪೂರ್ಣ ವೆಬ್ ಆಪ್ ಮತ್ತು Google Apps Script backend ಇದೆ. ನೇರವಾಗಿ Apps Script Web App URL ನಿಂದಲೇ ಆಪ್ ತೆರೆಯಬಹುದು. `google.script.run` ಮೂಲಕ browser-to-server ಸಂಪರ್ಕವಾಗುತ್ತದೆ; ಬೇರೆ HTTPS hosting ಬಳಸಿದರೆ ಅದೇ `Code.gs` JSON API ಆಗಿಯೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ.

## ಫೈಲ್‌ಗಳು

- `index.html` — ಸಂಪೂರ್ಣ ವೆಬ್ ಆಪ್ UI ಮತ್ತು EMI/ಸದಸ್ಯ/ಲೆಡ್ಜರ್ ಲೆಕ್ಕಗಳು
- `Code.gs` — Google Apps Script backend, login, permissions, Google Sheets database, Drive backup
- `appsscript.json` — Apps Script runtime ಮತ್ತು ಅಗತ್ಯ permissions
- `manifest.webmanifest`, `sw.js` — Netlify ಅಥವಾ ಬೇರೆ HTTPS static hosting ಬಳಸಿದಾಗ PWA assets
- `test_emi_logic.js` — EMI ಲೆಕ್ಕದ ಸ್ವಯಂ ಪರೀಕ್ಷೆಗಳು
- `test_rebuild_logic.js` — Settings opening ನಿಂದ ಮುಂದಿನ Ledger ಗೆ EMI/membership rebuild ಪರೀಕ್ಷೆ

## 1. Google Apps Script ನಲ್ಲಿ ಸ್ಥಾಪನೆ

1. `https://script.google.com` ತೆರೆಯಿರಿ → **New project**.
2. `Code.gs` ಫೈಲ್‌ನಲ್ಲಿರುವ ಹಳೆಯ code ಅಳಿಸಿ, ಈ ZIP‌ನ `Code.gs` ಸಂಪೂರ್ಣ code paste ಮಾಡಿ.
3. **+** → **HTML** ಆಯ್ಕೆ ಮಾಡಿ. ಫೈಲ್ ಹೆಸರು `index` ಎಂದು ಕೊಡಿ. ZIP‌ನ `index.html` ಸಂಪೂರ್ಣ code paste ಮಾಡಿ.
4. Project Settings → **Show "appsscript.json" manifest file** ಅನ್ನು ON ಮಾಡಿ. `appsscript.json` ತೆರೆಯಿರಿ; ZIP‌ನ manifest ಅನ್ನು paste ಮಾಡಿ.
5. Project Settings → Script Properties ನಲ್ಲಿ ಈ ಎರಡು properties ಸೇರಿಸಿ:
   - `SYNC_KEY` = ಕನಿಷ್ಠ 24 ಅಕ್ಷರಗಳ ಖಾಸಗಿ ಉದ್ದದ secret phrase (32+ ಅಕ್ಷರ ಬಳಸುವುದು ಉತ್ತಮ)
   - `ADMIN_PIN` = ದುರ್ಬಲವಲ್ಲದ 6 ಅಂಕಿಯ Super Admin PIN
   - `ABLY_KEY_NAME`, `ABLY_SECRET` ಐಚ್ಛಿಕ. ಇವು ಇಲ್ಲದಿದ್ದರೂ app 30 ಸೆಕೆಂಡ್ polling ಮೂಲಕ sync ಮಾಡುತ್ತದೆ.
6. Function ಪಟ್ಟಿಯಿಂದ `authorizeSnehaBackend` ಆಯ್ಕೆ ಮಾಡಿ → **Run** → Google permissions ಅನುಮತಿಸಿ. ಇದು Google Sheet database ಮತ್ತು Drive backup folder ಸೃಷ್ಟಿಸುತ್ತದೆ.
7. Function ಪಟ್ಟಿಯಿಂದ `setupDailyBackup` ಆಯ್ಕೆ ಮಾಡಿ → **Run**. ಇದು ಪ್ರತಿದಿನ ಸುಮಾರು ರಾತ್ರಿ 2 ಗಂಟೆಗೆ Drive backup trigger ಸೃಷ್ಟಿಸುತ್ತದೆ.
8. **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: ನಿಮ್ಮ ಸದಸ್ಯರು login page ತೆರೆಯಲು ಅನುಮತಿಸುವ ಆಯ್ಕೆ (ಸಾಮಾನ್ಯವಾಗಿ **Anyone**)
9. **Deploy** ಮಾಡಿ. ದೊರೆಯುವ Web App URL ತೆರೆಯಿರಿ. Login ID `Super Admin` ಅಥವಾ `SUPERADMIN`; PIN = ನೀವು `ADMIN_PIN` Script Property ಯಲ್ಲಿ ಇಟ್ಟ PIN.

## 2. ಈಗಾಗಲೇ ಇರುವ Apps Script project update ಮಾಡುವಾಗ

ನಿಮ್ಮ ಹಳೆಯ database ಉಳಿಸಬೇಕಾದರೆ ಹೊಸ project ಮಾಡಬೇಡಿ. ಈಗಾಗಲೇ ಬಳಸುತ್ತಿರುವ ಅದೇ Apps Script project ನಲ್ಲಿ `Code.gs` ಮತ್ತು `index.html` ಅನ್ನು update ಮಾಡಿ. Script Properties ಯಲ್ಲಿರುವ `SYNC_KEY`, `ADMIN_PIN`, `SPREADSHEET_ID`, `BACKUP_FOLDER_ID` ಅನ್ನು ಅಳಿಸಬೇಡಿ. ನಂತರ Deploy → Manage deployments → Edit → **New version** → Deploy ಮಾಡಿ.

## 3. Netlify / ಬೇರೆ HTTPS hosting ಬಳಸಿದರೆ

`index.html`, `manifest.webmanifest`, `sw.js` ಅನ್ನು ಒಂದೇ folder ನಲ್ಲಿ upload ಮಾಡಿ. `index.html` ಒಳಗಿನ `BACKEND_URL` ಅನ್ನು ನಿಮ್ಮ Apps Script Web App URL ಗೆ ಬದಲಾಯಿಸಿ. Static hosting mode ನಲ್ಲಿ app `fetch` ಮೂಲಕ `Code.gs` ನ `doPost` API ಬಳಸುತ್ತದೆ. Apps Script ನಿಂದಲೇ app ತೆರೆದರೆ `google.script.run` ಬಳಸುತ್ತದೆ; `BACKEND_URL` ಅಗತ್ಯವಿಲ್ಲ.

## EMI ಮತ್ತು ಹಳೆಯ ಆರಂಭಿಕ ಲೆಕ್ಕ — ಸರಿಯಾದ ನಮೂದು

### ಉದಾಹರಣೆ: ₹50,000 EMI ಸಾಲ, 11 ತಿಂಗಳು, ತಿಂಗಳಿಗೆ ₹5,000

- EMI ಸಾಲದ ಮೂಲ ಮೊತ್ತ: `50000`
- ತಿಂಗಳ EMI: `5000`
- ಒಟ್ಟು EMI ತಿಂಗಳು: `11`
- ಪಾವತಿಸಿದ EMIಗಳ ಸಂಖ್ಯೆ: ಈಗಾಗಲೇ ಪಾವತಿಸಿದಷ್ಟು (ಇನ್ನೂ ಪಾವತಿಸದಿದ್ದರೆ `0`)
- ಹಿಂದಿನ ಅಸಲು ಪಾವತಿ ನಿಖರವಾಗಿ ಗೊತ್ತಿಲ್ಲದಿದ್ದರೆ `ಇದುವರೆಗೆ ಪಾವತಿಸಿದ EMI ಅಸಲು` ಖಾಲಿ ಬಿಡಿ.

ಒಟ್ಟು ಪಾವತಿ ₹55,000. ಮೂಲ ಅಸಲು ₹50,000; ಒಟ್ಟು EMI ಬಡ್ಡಿ ₹5,000. ಮೊದಲ EMIಯಲ್ಲಿ ಸುಮಾರು ₹4,545.45 ಅಸಲು ಮತ್ತು ₹454.55 EMI ಬಡ್ಡಿ. ಬೇರೆ ಸಾಮಾನ್ಯ ಸಾಲದ ಬಾಕಿ ಇದ್ದರೆ ಅದರ ಬಡ್ಡಿ ಪ್ರತ್ಯೇಕವಾಗಿ ಸೇರುತ್ತದೆ.

### ಈಗಾಗಲೇ ₹1,00,000 ಅಸಲು ಪಾವತಿಸಿದ್ದರೆ

ಉದಾಹರಣೆಗೆ ಮೂಲ EMI ಸಾಲ ₹1,20,000 ಮತ್ತು ನಿಖರವಾಗಿ ₹1,00,000 ಅಸಲು ಪಾವತಿಸಿದ್ದರೆ:

- EMI ಮೂಲ ಸಾಲ: `120000`
- ಇದುವರೆಗೆ ಪಾವತಿಸಿದ EMI ಅಸಲು: `100000`
- ಈಗ ಉಳಿದ EMI ಅಸಲು: ₹20,000

ಇದು `Loan Account`, `Finance`, `ಸದಸ್ಯ ನಿರ್ಗಮನ` ಲೆಕ್ಕಗಳಲ್ಲೂ ಉಳಿದಿರುವ ₹20,000 ಆಗಿ ಬಳಸಲ್ಪಡುತ್ತದೆ. ಪಾವತಿಸಿದ EMIಗಳ ಸಂಖ್ಯೆಯನ್ನೂ ದಾಖಲಿಸಿ; ಉಳಿದ EMI ತಿಂಗಳುಗಳ ಸಂಖ್ಯೆಗೆ ತಕ್ಕಂತೆ ಭವಿಷ್ಯದ ಅಸಲು ಹಂಚಿಕೆ ಆಗುತ್ತದೆ.

**ಮುಖ್ಯ ವ್ಯತ್ಯಾಸ:** ಸಾಮಾನ್ಯ ಸಾಲದ ಆರಂಭಿಕ ಕ್ಷೇತ್ರದಲ್ಲಿ ಮೂಲ ಸಾಲದ ಮೊತ್ತವಲ್ಲ, ಈಗ ಉಳಿದಿರುವ ಅಸಲು ಬಾಕಿಯನ್ನೇ ನಮೂದಿಸಬೇಕು. EMI ವಿಭಾಗದಲ್ಲಿ ಮೂಲ ಸಾಲ ಮತ್ತು ಈಗಾಗಲೇ ಪಾವತಿಸಿದ EMI ಅಸಲು ಪ್ರತ್ಯೇಕವಾಗಿ ನಮೂದಿಸಬಹುದು.

## ಸದಸ್ಯರನ್ನು ಸೇರಿಸುವುದು

- ಹೊಸದಾಗಿ ಸೇರುವ ಸದಸ್ಯರಿಗೆ ಸದಸ್ಯತ್ವ ಪ್ರಾರಂಭ ದಿನಾಂಕವನ್ನು ಇಂದಿನ ದಿನಾಂಕವಾಗಿಯೇ ಬಿಡಿ. ಅವರು ಹಿಂದಿನ ತಿಂಗಳ ಕಂತುಗಳನ್ನು ಪಾವತಿಸಿದವರಂತೆ ಲೆಕ್ಕವಾಗುವುದಿಲ್ಲ.
- ಹಿಂದಿನಿಂದಲೂ ಗುಂಪಿನ ಸದಸ್ಯರಾಗಿದ್ದರೂ ಈಗ app ಗೆ ಸೇರಿಸುತ್ತಿದ್ದರೆ, ಅವರ ನಿಜವಾದ ಹಳೆಯ ಸದಸ್ಯತ್ವ ಪ್ರಾರಂಭ ದಿನಾಂಕ ನಮೂದಿಸಿ. Settings → ಹಳೆಯ ವರ್ಷಗಳ ಲೆಕ್ಕದ ಆರಂಭಿಕ ಸ್ಥಿತಿಯಲ್ಲಿ ಅವರ ಹಿಂದಿನ ಒಟ್ಟು ಕಂತು/ಸಾಲ/EMI ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.
- ಈಗ ಹೊಸದಾಗಿ ಸೇರುವ ಸದಸ್ಯರಿಗೆ “ಸಮಾನ ಪಾಲಿನ ಪ್ರವೇಶ ಮೊತ್ತ ಅನ್ವಯಿಸಿ” checkbox ಆಯ್ಕೆ ಇರಲಿ. ಹಳೆಯ ಸದಸ್ಯರ ಡೇಟಾವನ್ನು import ಮಾಡುವಾಗ ಆ checkbox ತೆಗೆದುಹಾಕಿ; ಆಗ ಪ್ರವೇಶ ಮೊತ್ತವನ್ನು ಮತ್ತೆ ಕೇಳುವುದಿಲ್ಲ. ನಿಜವಾಗಿ ಈಗ ಹೊಸದಾಗಿ ಸೇರುವ ಸದಸ್ಯರಿಗೆ ಮಾತ್ರ ಸಮಾನ ಪಾಲಿನ ಪ್ರವೇಶ ಮೊತ್ತ ಕೇಳುತ್ತದೆ.
- ನಿಜವಾದ ಸದಸ್ಯರನ್ನು ಹೊರಗಿಡಲು ಸದಸ್ಯ ನಿರ್ಗಮನ (Exit) ಬಳಸಿ; ಹಿಂದಿನ ದಾಖಲೆಗಳು ಉಳಿಯುತ್ತವೆ. ಹಣಕಾಸಿನ ಇತಿಹಾಸವಿರುವ ಸದಸ್ಯರನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲು ಹೆಚ್ಚುವರಿ ದೃಢೀಕರಣವಾಗಿ `DELETE` ಟೈಪ್ ಮಾಡಬೇಕು. ಅದರಿಂದ ಸಂಬಂಧಿತ ದಾಖಲೆಗಳೂ ಅಳಿಯುತ್ತವೆ; ಮೊದಲು Backup ತೆಗೆದುಕೊಳ್ಳಿ.

## Backup / ಸುರಕ್ಷತೆ

- Database Google Sheets ನಲ್ಲಿ ಇರುತ್ತದೆ; backup Google Drive folder ನಲ್ಲಿ ಇರುತ್ತದೆ.
- `SYNC_KEY` ಮತ್ತು `ADMIN_PIN` ಅನ್ನು ಯಾರಿಗೂ ಕಳುಹಿಸಬೇಡಿ; app code ಒಳಗೆ ಬರೆಯಬೇಡಿ.
- ನೈಜ ಸದಸ್ಯರ ಡೇಟಾ ಬಳಸುವ ಮೊದಲು Backup ಮತ್ತು Restore ಕಾರ್ಯವನ್ನು ಪರೀಕ್ಷಿಸಿ.
- ಈ ZIP ಅನ್ನು syntax checks, 13 EMI calculation tests ಮತ್ತು 3 opening-to-ledger rebuild tests ಗಳಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ. ನಿಮ್ಮ Google account ನಲ್ಲಿ ನೈಜ deployment, permissions, Drive backup ಮತ್ತು existing live data migration ಅನ್ನು ನೀವು deploy ಮಾಡಿದ ನಂತರ ಪರೀಕ್ಷಿಸಬೇಕು.
