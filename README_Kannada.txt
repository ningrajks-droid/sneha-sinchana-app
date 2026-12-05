SNEHA SINCHANA — ಅಂತಿಮ ಪ್ಯಾಕೇಜ್ v9 (ಮಕ್ಕಳಿಗೂ ಅರ್ಥವಾಗುವ ಹಂತಗಳು)

ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ (ಒಂದು ಕತೆ)
- ಆಪ್ (index.html) = ಅಂಗಡಿಯ ಮುಂಭಾಗ. ಎಲ್ಲರೂ ಇದನ್ನು ಫೋನ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತಾರೆ. GitHub Pages ಉಚಿತವಾಗಿ ಇದನ್ನು ಇಂಟರ್ನೆಟ್‌ನಲ್ಲಿ ಇಡುತ್ತದೆ.
- Apps Script (Code.gs) = ಅಂಗಡಿಯ ಒಳಗಿನ ಗೋದಾಮು ಮತ್ತು ಕಾವಲುಗಾರ. ಲೆಕ್ಕ ಇಲ್ಲಿರುತ್ತದೆ. ಯಾರು ಏನು ಮಾಡಬಹುದು ಎಂದು ಇವನೇ ಪರಿಶೀಲಿಸುತ್ತಾನೆ.
- Google Sheet = ಲೆಕ್ಕದ ಪುಸ್ತಕ. Google Drive = ಪ್ರತಿಗಳ ಕಪಾಟು (Backup).

ಈ ಆವೃತ್ತಿಯಲ್ಲಿ ಹೊಸದು
1. ಸುಲಭ PIN ನಿರಾಕರಣೆ (ಸರ್ವರ್‌ನಲ್ಲಿ): 111111, 123456, 000000, 121212, 654321 ಇಂತಹವು ಸ್ವೀಕಾರವಾಗುವುದಿಲ್ಲ.
2. Drive ನಲ್ಲಿ ದಿನದ Archive ಫೈಲ್‌ಗಳು ಕೊನೆಯ 30 ಮಾತ್ರ ಉಳಿಯುತ್ತವೆ; ಹಳೆಯವು Drive Bin ಗೆ ಹೋಗುತ್ತವೆ (30 ದಿನ ಮರಳಿ ಪಡೆಯಬಹುದು). BEFORE_RESTORE ಪ್ರತಿಗಳು ಕೊನೆಯ 10.
3. Backup / Restore / JSON ಡೌನ್‌ಲೋಡ್ = Super Admin ಒಬ್ಬರಿಗೆ ಮಾತ್ರ (ಖಜಾಂಚಿ, Admin, ನಿರ್ದೇಶಕರಿಗೆ ಇಲ್ಲ). SYNC_KEY ಮತ್ತು ADMIN_PIN ನಿಮ್ಮ Script Properties ನಲ್ಲಿ ಮಾತ್ರ.
4. ರಾತ್ರಿ ಸ್ವಯಂ Backup: setupDailyBackup ಒಮ್ಮೆ Run ಮಾಡಿ (ರಾತ್ರಿ ~2 ಗಂಟೆಗೆ Google ತಾನೇ Backup ಮಾಡುತ್ತದೆ).
5. ಹಣಕಾಸಿನ ಹಕ್ಕು ಸರ್ವರ್‌ನಲ್ಲಿ: ಖಜಾಂಚಿ ಇದ್ದು "ಗೈರು" ಎಂದು ಗುರುತಿಸದಿದ್ದರೆ ಸಾಮಾನ್ಯ Admin ಲೆಕ್ಕ/ಪಾವತಿ ಬದಲಿಸಿದರೂ ಸರ್ವರ್ ಅದನ್ನು ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ (ಬ್ರೌಸರ್ ತಿರುಚಿದರೂ).
6. ಸ್ವಯಂ ಜೋಡಣೆ: ಇಬ್ಬರು ಒಂದೇ ಸಮಯ ಉಳಿಸಿದರೆ, ಬೇರೆ ಬೇರೆ ಸಾಲುಗಳನ್ನು ಬದಲಿಸಿದ್ದರೆ ಎರಡೂ ಬದಲಾವಣೆ ತಾನೇ ಸೇರುತ್ತವೆ. ಒಂದೇ ಸಾಲನ್ನು ಇಬ್ಬರೂ ಬದಲಿಸಿದರೆ ಮಾತ್ರ ಹಳೆಯಂತೆ Draft ಆಗಿ ಉಳಿಯುತ್ತದೆ.
7. Content-Security-Policy ಸೇರಿದೆ; PDF ಲೈಬ್ರರಿಗೆ SRI (integrity) ಸೇರಿದೆ.

ಹಂತ 0 — ಮೊದಲು ನಿಮ್ಮ Google ಖಾತೆಗೆ 2-Step Verification (ತುಂಬಾ ಮುಖ್ಯ!)
ಇಡೀ ವ್ಯವಸ್ಥೆಯ ಕೀಲಿ ಆ ಖಾತೆ. ಯಾರಾದರೂ ಆ ಖಾತೆ ತೆರೆದರೆ ಎಲ್ಲಾ ಹೋಯಿತು.
1. myaccount.google.com ತೆರೆಯಿರಿ > Security.
2. "2-Step Verification" ಒತ್ತಿ > Get started. ಫೋನ್ ನಂಬರ್/Google prompt ಆರಿಸಿ. ಮುಗಿಸಿ.
3. ಅದೇ ಪುಟದಲ್ಲಿ "Backup codes" ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಕಾಗದದಲ್ಲಿ ಬರೆದಿಡಿ.
4. Recovery phone/email ಸರಿಯಾಗಿದೆಯೇ ನೋಡಿ. ಈ ಖಾತೆಯ ಪಾಸ್‌ವರ್ಡ್ ಬೇರೆಲ್ಲೂ ಬಳಸಬೇಡಿ.

ಹಂತ 1 — Apps Script (ಗೋದಾಮು)
1. script.google.com > New project. ಹೆಸರು: Sneha Sinchana Backend.
2. ಹಳೆಯ ಕೋಡ್ ಅಳಿಸಿ, ZIP ನ Code.gs ಪೂರ್ತಿ Paste ಮಾಡಿ. Save (Ctrl+S).
3. ಎಡಬದಿ ⚙ Project Settings > Script Properties > Add:
   SYNC_KEY  = 24+ ಅಕ್ಷರದ ನಿಮ್ಮದೇ ರಹಸ್ಯ ವಾಕ್ಯ (ಯಾರಿಗೂ ಹೇಳಬೇಡಿ)
   ADMIN_PIN = ನಿಮ್ಮ 6 ಅಂಕಿ PIN (ಸುಲಭವಾದದ್ದು ಬೇಡ! 123456 ಇತ್ಯಾದಿ ತಿರಸ್ಕಾರ)
   (ಐಚ್ಛಿಕ) ABLY_KEY_NAME ಮತ್ತು ABLY_SECRET — ably.com ಉಚಿತ ಖಾತೆಯಿಂದ; ಇದ್ದರೆ ತಕ್ಷಣ ಕಾಣುತ್ತದೆ, ಇಲ್ಲದಿದ್ದರೆ 30 ಸೆಕೆಂಡ್‌ಗೆ ಒಮ್ಮೆ.
4. ಮೇಲಿನ ಪಟ್ಟಿಯಲ್ಲಿ authorizeSnehaBackend ಆರಿಸಿ > Run > Allow ಒತ್ತಿ.
5. setupDailyBackup ಆರಿಸಿ > Run (ರಾತ್ರಿ ಸ್ವಯಂ Backup ಆನ್).
6. Deploy > New deployment > ⚙ Web app. Execute as: Me. Who has access: Anyone. Deploy.
7. ಸಿಗುವ ".../exec" ವಿಳಾಸವನ್ನು Copy ಮಾಡಿ.
(Code.gs ಮತ್ತೆ ಬದಲಿಸಿದಾಗ: Deploy > Manage deployments > ✏ > Version: New version > Deploy.)

ಹಂತ 2 — ವಿಳಾಸ ಆಪ್‌ಗೆ ಹಾಕಿ (ಒಮ್ಮೆ ಮಾತ್ರ)
1. index.html ಅನ್ನು Notepad ನಲ್ಲಿ ತೆರೆಯಿರಿ. Ctrl+F > PASTE_APPS_SCRIPT_WEB_APP_URL_HERE ಹುಡುಕಿ.
2. ಅದರ ಜಾಗದಲ್ಲಿ ನಿಮ್ಮ .../exec ವಿಳಾಸ ಹಾಕಿ (ಉಲ್ಲೇಖ ಚಿಹ್ನೆ ' ' ಉಳಿಸಿ). Save.

ಹಂತ 3 — GitHub Pages (ಆಪ್ ಅನ್ನು ಇಂಟರ್ನೆಟ್‌ಗೆ)
1. github.com ನಲ್ಲಿ ಖಾತೆ ಮಾಡಿ > New repository > ಹೆಸರು sneha-sinchana-app > Public > Create.
2. "uploading an existing file" ಒತ್ತಿ. ಈ 5 ಫೈಲ್ ಮಾತ್ರ ಎಳೆದು ಹಾಕಿ: index.html, manifest.webmanifest, sw.js, icon-192.png, icon-512.png. (Code.gs ಮತ್ತು README ಹಾಕಬೇಡಿ.) Commit changes.
3. Settings > Pages > Source: Deploy from a branch > Branch: main, folder: / (root) > Save.
4. 1–2 ನಿಮಿಷ ಕಾಯಿರಿ. ಮೇಲೆ ವಿಳಾಸ ಕಾಣುತ್ತದೆ: https://ನಿಮ್ಮಹೆಸರು.github.io/sneha-sinchana-app/

ಹಂತ 4 — ನೀವೇ ಮೊದಲು ಪರೀಕ್ಷಿಸಿ
1. ಆ ವಿಳಾಸ ತೆರೆಯಿರಿ. ಹೆಸರು "Super Admin" + ADMIN_PIN ಹಾಕಿ ಲಾಗಿನ್.
2. ನನ್ನ ಖಾತೆ > PIN ಬದಲಿಸಿ ಮತ್ತು Recovery Code ಬರೆದಿಡಿ.
3. ಹಳೆಯ ಡೇಟಾ ಇದ್ದರೆ: Backup ಟ್ಯಾಬ್ > Restore ಮೂಲಕ ಹಳೆಯ JSON ಹಾಕಿ.
4. ಸದಸ್ಯರು > ಲಾಗಿನ್/PIN ಹೊಂದಿಸಿ. ಖಜಾಂಚಿ ಮತ್ತು Admin ಮಾಡಿ.
5. PDF ಪರೀಕ್ಷೆ: ಯಾವುದಾದರೂ ವರದಿಯ PDF ಒತ್ತಿ. ಬಂದರೆ ಸರಿ. "PDF ಲೈಬ್ರರಿ ಪರಿಶೀಲನೆ ವಿಫಲ" ಎಂದು ಬಂದರೆ: index.html ನಲ್ಲಿ html2pdf ಇರುವ ಸಾಲಿನಿಂದ integrity="....." ಭಾಗವನ್ನು ಅಳಿಸಿ ಮತ್ತೆ Upload ಮಾಡಿ (ಅಥವಾ cdnjs.com ನಲ್ಲಿ html2pdf.js 0.10.1 ಗೆ "Copy SRI" ಹಾಕಿ).
6. Backup ಟ್ಯಾಬ್ > "ಈಗಲೇ Drive Backup" ಒತ್ತಿ. Drive ನಲ್ಲಿ "Sneha Sinchana Backups" ಫೋಲ್ಡರ್ ನೋಡಿ.
7. ಎರಡು ಫೋನ್‌ಗಳಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ: ಒಂದರಲ್ಲಿ ಬದಲಾವಣೆ ಮಾಡಿದರೆ ಇನ್ನೊಂದರಲ್ಲಿ ತಾನೇ ಕಾಣಬೇಕು.
8. (ಐಚ್ಛಿಕ) Apps Script ನಲ್ಲಿ findWeakPins Run ಮಾಡಿ — ಹಳೆಯ ಸುಲಭ PIN ಇರುವವರ ಹೆಸರು ತೋರಿಸುತ್ತದೆ; ಅವರಿಗೆ PIN ಬದಲಿಸಲು ಹೇಳಿ.

ಹಂತ 5 — ಎಲ್ಲರಿಗೂ ಆಪ್ ಕೊಡುವುದು (50 ಸದಸ್ಯರು)
1. ನಿಮ್ಮ GitHub ವಿಳಾಸವನ್ನು WhatsApp ಗುಂಪಿಗೆ ಕಳುಹಿಸಿ.
2. Android: Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ > ⋮ (ಮೂರು ಚುಕ್ಕಿ) > "Install app" ಅಥವಾ "Add to Home screen" > Install. ಮುಖಪುಟದಲ್ಲಿ ಆಪ್ ಐಕಾನ್ ಬರುತ್ತದೆ.
3. iPhone: Safari ನಲ್ಲಿ ತೆರೆಯಿರಿ > ಹಂಚಿಕೆ ಬಟನ್ (ಚೌಕದಿಂದ ಮೇಲೆ ಬಾಣ) > "Add to Home Screen" > Add.
4. ಲಾಗಿನ್: ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ + ನಿಮ್ಮ PIN (Super Admin ನೀಡಿದ್ದು). ಮೊದಲ ಬಾರಿ PIN ಬದಲಿಸಲು ಹೇಳಿ.
5. ಬೇರೆ ಏನನ್ನೂ ಹಾಕಬೇಕಿಲ್ಲ. URL / Key ಕೇಳುವುದಿಲ್ಲ.
6. ಆಪ್ ಹೊಸ ಆವೃತ್ತಿ ಬಂದಾಗ: GitHub ನಲ್ಲಿ index.html ಮತ್ತೆ Upload ಮಾಡಿ. ಎಲ್ಲರ ಫೋನ್‌ನಲ್ಲಿ ತಾನೇ ಹೊಸದಾಗುತ್ತದೆ.

PIN ಮರೆತರೆ
- ಸದಸ್ಯರು: ಲಾಗಿನ್ ಪುಟದಲ್ಲಿ "PIN ಮರೆತಿರಾ" + Recovery Code; ಅಥವಾ Super Admin ಹೊಸ PIN ಹೊಂದಿಸಬಹುದು.
- Super Admin: Recovery Code; ಅಥವಾ Apps Script ನಲ್ಲಿ ADMIN_PIN ಬದಲಿಸಿ resetSuperAdminPin Run ಮಾಡಿ.

ಗಮನಿಸಿ
- ಈ ಪ್ಯಾಕೇಜ್ ಅನ್ನು ನಿಜವಾದ Google ಖಾತೆಯಲ್ಲಿ Deploy ಮಾಡಿ ಪರೀಕ್ಷಿಸಿಲ್ಲ. ನಿಜ ಡೇಟಾ ಹಾಕುವ ಮೊದಲು ಹಂತ 4 ರ ಪರೀಕ್ಷೆ ಮಾಡಿ.
- Ably ಸ್ಕ್ರಿಪ್ಟ್‌ಗೆ SRI ಹಾಕಿಲ್ಲ (ಅದು ಆವೃತ್ತಿ ಬದಲಾಗುವ ಲಿಂಕ್). Ably ಬೇಡವಾದರೆ ಬಳಸಬೇಡಿ; ಆಪ್ 30 ಸೆಕೆಂಡ್‌ಗೆ ತಾನೇ ಪರಿಶೀಲಿಸುತ್ತದೆ.
- Owner ಅವರ JSON Backup ಫೈಲ್‌ನಲ್ಲಿ ಲಾಗಿನ್ ಮಾಹಿತಿ ಇರುತ್ತದೆ — ಗೌಪ್ಯವಾಗಿಡಿ.
