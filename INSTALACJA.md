# Atomer – instalacja na telefonie z Androidem

Atomer to aplikacja webowa (PWA). Po instalacji ma ikonę na ekranie głównym,
otwiera się na pełnym ekranie bez paska przeglądarki i działa offline.

Telefon może zainstalować grę tylko z adresu **https://**, więc folder gry trzeba
raz umieścić na darmowym hostingu.

## 1. Umieść grę w internecie (raz)

**Netlify Drop (najprościej, bez konta na start)**
1. Otwórz https://app.netlify.com/drop na komputerze.
2. Przeciągnij na stronę plik `atomer-pwa.zip` (albo cały folder `atomer`).
3. Po chwili dostaniesz adres w stylu `https://nazwa-123.netlify.app`.
   Bez zalogowania strona jest usuwana po godzinie – załóż darmowe konto, żeby została.

**GitHub Pages (jeśli masz konto GitHub)**
1. Utwórz repozytorium (np. `atomer`) i wgraj do niego zawartość folderu `atomer`
   razem z ukrytym plikiem `.nojekyll`.
2. Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)` → Save.
3. Po 1–2 minutach adres: `https://<twoj-login>.github.io/<repozytorium>/`.
   Kolejne `git push` na `main` same aktualizują stronę.

## 2. Zainstaluj na telefonie

1. Otwórz ten adres w **Chrome** na Androidzie. Gra otworzy się w przeglądarce – to normalne.
2. Na górze gry pojawi się pasek z przyciskiem **ZAINSTALUJ** – dotknij go i potwierdź.
   Jeśli paska nie ma: menu **⋮** (prawy górny róg Chrome) → **Zainstaluj aplikację**
   albo **Dodaj do ekranu głównego → Zainstaluj**.
3. Ikona Atomer pojawi się na ekranie głównym. Uruchamiaj grę z tej ikony – otworzy się
   na pełnym ekranie, bez paska adresu, i działa także bez internetu.

Pasek pokaże komunikat o https://, jeśli gra jest otwarta z adresu bez szyfrowania
(np. `http://192.168…` z komputera w domowej sieci) – z takiego adresu instalacja nie działa.

Przechylanie karty działa żyroskopem – przechyl telefon.

## Aktualizacja gry

Wgraj nowe pliki na hosting. Gdy telefon ma internet, gra zawsze pobiera najnowszą wersję;
bez internetu uruchamia ostatnią zapisaną. Przy dodaniu nowego pliku dopisz go do listy w `sw.js`
i podbij wersję (`atomer-v3` → `atomer-v4`).
