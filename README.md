# Sylwester 2026/2027 — MEMORIES Kraków

Projekt frontendowy w Angularze (bez backendu).

## Uruchomienie lokalne
```bash
npm install
npm start
```

## Wrzucenie na GitHuba
```bash
git init
git branch -M main
git add .
git commit -m "Sylwester MEMORIES 2026/2027 - strona startowa"
git remote add origin https://github.com/TWOJ-LOGIN/sylwester-memories.git
git push -u origin main
```

## Szybka aktualizacja danych
Edytuj obiekt `PARTY_CONFIG` na samej górze pliku `src/app/app.ts` (`pizzaExcelUrl`, `venueCostUpdate`, `doorCode`, `wifiSsid`, `wifiPassword`).
