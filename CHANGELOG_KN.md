# ಬದಲಾವಣೆಗಳ ಪಟ್ಟಿ — 06-12-2026

## EMI / ಸಾಲದ ಲೆಕ್ಕ
- Settings‌ನ Historical Opening ನಲ್ಲಿ `ಇದುವರೆಗೆ ಪಾವತಿಸಿದ EMI ಅಸಲು ₹` ಎಂಬ ಐಚ್ಛಿಕ field ಸೇರಿಸಲಾಗಿದೆ.
- EMI ಮೂಲ ಸಾಲ, ತಿಂಗಳ EMI, ಒಟ್ಟು EMI ತಿಂಗಳು, ಪಾವತಿಸಿದ EMI ಸಂಖ್ಯೆ ಮತ್ತು ನಿಜವಾಗಿ ಪಾವತಿಸಿದ ಅಸಲು ಇವುಗಳ ನಡುವಿನ validation ಸೇರಿಸಲಾಗಿದೆ.
- ಹಳೆಯ EMI principal paid ಮೊತ್ತವನ್ನು opening balance, ಮುಂದಿನ ತಿಂಗಳ EMI, Loan Account, Finance ಮತ್ತು Member Exit ಲೆಕ್ಕಗಳಿಗೆ ಕೊಂಡಿದೆ.
- ಉದಾ: ಮೂಲ EMI ಸಾಲ ₹1,20,000; ಈಗಾಗಲೇ ಪಾವತಿಸಿದ ಅಸಲು ₹1,00,000 → ಉಳಿದ ಅಸಲು ₹20,000.
- ₹50,000 / 11 ತಿಂಗಳು / ₹5,000 EMI ಮಾದರಿ ಲೆಕ್ಕ ಪರೀಕ್ಷಿಸಲಾಗಿದೆ.
- ಸಾಮಾನ್ಯ ಸಾಲದ opening field ಈಗಿನ ಉಳಿದ ಅಸಲು ಬಾಕಿ ಎಂದು ಸ್ಪಷ್ಟಪಡಿಸಲಾಗಿದೆ.
- `createSelectedMonth` EMI ಬಡ್ಡಿ ಮತ್ತು ಸಾಮಾನ್ಯ ಸಾಲದ ಬಡ್ಡಿಯನ್ನು ಬೇರ್ಪಡಿಸಿ ದಾಖಲಿಸುತ್ತದೆ.

## ಸದಸ್ಯರ ಲೆಕ್ಕ
- ಸದಸ್ಯತ್ವ ಪ್ರಾರಂಭ ದಿನಾಂಕ ಸೇರಿಸಲಾಗಿದೆ; ಹೊಸ ಸದಸ್ಯನಿಗೆ ಸೇರುವ ತಿಂಗಳಿಗಿಂತ ಹಿಂದಿನ ಕಂತುಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೇರಿಸುವುದಿಲ್ಲ.
- ಹಳೆಯ ಸದಸ್ಯರನ್ನು import ಮಾಡುವಾಗ “ಹೊಸ ಸದಸ್ಯ” checkbox ತೆಗೆದು equal-share entry fee ಮರುಕಳಿಸದಂತೆ ಮಾಡಬಹುದು.
- ಹೊಸ ಸದಸ್ಯನ opening record ರಚನೆ ಮತ್ತು ಲಭ್ಯವಿರುವ ನಂತರದ Ledger ತಿಂಗಳುಗಳಿಗೆ backfill ಸೇರಿಸಲಾಗಿದೆ.
- Exit ಲೆಕ್ಕದಲ್ಲಿ ಆ ತಿಂಗಳಿಗೆ ನಿಜವಾಗಿ ಸದಸ್ಯತ್ವ ಹೊಂದಿರುವ ಸಕ್ರಿಯ ಸದಸ್ಯರನ್ನಷ್ಟೇ ಎಣಿಸುತ್ತದೆ.
- ನಿಜವಾದ ಸದಸ್ಯರನ್ನು Exit ಮೂಲಕ ಹೊರಗಿಟ್ಟರೆ ಇತಿಹಾಸ ಉಳಿಯುತ್ತದೆ; ಹಣಕಾಸಿನ ಇತಿಹಾಸವಿರುವವರ permanent delete ಗೆ `DELETE` ದೃಢೀಕರಣ ಬೇಕು.

## Apps Script deployment
- `doGet()` ಈಗ `index.html` ಅನ್ನು ನೇರವಾಗಿ Apps Script Web App ಆಗಿ ನೀಡುತ್ತದೆ.
- `google.script.run` ಮೂಲಕ ಸುರಕ್ಷಿತ server bridge ಸೇರಿಸಲಾಗಿದೆ.
- ಬೇರೆ HTTPS hosting ಬಳಸುವವರಿಗೆ ಹಳೆಯ `doPost` JSON API ಉಳಿಸಲಾಗಿದೆ.
- Apps Script manifest, PWA assets, ಕನ್ನಡ deployment guide ಮತ್ತು EMI test ಸೇರಿಸಲಾಗಿದೆ.

## ಪರಿಶೀಲನೆ
- HTML inline JavaScript syntax: PASS
- Code.gs JavaScript syntax: PASS
- appsscript.json / manifest.webmanifest JSON parse: PASS
- EMI test cases: 13/13 PASS
- Opening-to-ledger rebuild integration: 3/3 PASS (₹50k EMI schedule, ₹1 lakh historical principal paid, membership start month)
- ನೈಜ Google account deployment / live database migration: ಈ ಪರಿಸರದಿಂದ ನೇರವಾಗಿ ಪರೀಕ್ಷಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ; deploy ಮಾಡಿದ ನಂತರ ಪರೀಕ್ಷಿಸಬೇಕು.
