# KScope — instrukcja obsługi

([English](MANUAL.md) · [Български](MANUAL.bg.md))

KScope 1.0.0 wraz z aplikacją radiową KScope-PC 1.0.0, przeznaczone dla Quansheng UV-K1 / UV-K5 V3 z firmware F4HWN. Radio mierzy sygnały i odbiera je; strona otwarta w przeglądarce wyświetla widmo i wodospad podobne do SDR, bardzo szybko skanuje kanały pamięci radia oraz odtwarza dźwięk z radia przez ten sam przewód USB.

**Spis treści:** 1. Możliwości · 2. Instalacja i pierwsze uruchomienie · 3. Aplikacja radiowa KScope-PC · 4. Przyciski · 5. Strona internetowa · 6. Dźwięk na komputerze · 7. Ustawienia i zapisywane dane · 8. Zasada działania · 9. Poziomy sygnału i dokładność · 10. Skanowanie w konkretnych sytuacjach · 11. Ograniczenia · 12. Rozwiązywanie problemów · 13. Testowanie bez radia · 14. Budowanie · 15. Wersje

## 1. Możliwości

KScope składa się z **dwóch współpracujących części**. **KScope-PC** to niewielka aplikacja uruchamiana w radiu. Przestraja odbiornik w zadanym zakresie lub po liście kanałów pamięci, odczytuje poziom sygnału w każdym punkcie, zatrzymuje skanowanie po wykryciu sygnału i umożliwia jego odsłuch. Poziomy sygnału — a na żądanie również dźwięk — przesyłane są przewodem USB-C. **Strona internetowa** działa w przeglądarce Chrome lub Edge na komputerze. Wysyła polecenia do radia, rysuje każde przemiatanie jako widmo i wodospad, prowadzi listę odebranych sygnałów oraz odtwarza i nagrywa dźwięk.

Radio staje się w ten sposób **skanerem z wizualizacją**: można obserwować zakres o dowolnej szerokości, z nazwami kanałów pamięci umieszczonymi nad ich częstotliwościami, albo kanały pamięci przedstawione jako słupki. Skanowanie jest wielokrotnie powtarzane w ciągu sekundy. Dostępny jest próg detekcji dostosowujący się do poziomu szumów oraz możliwość kliknięcia w dowolnym miejscu widma, aby rozpocząć odsłuch. Dźwięk może być odtwarzany przez głośniki komputera bez dodatkowego przewodu audio.

Sama aplikacja KScope-PC jedynie oczekuje na połączenie z komputerem — stąd „PC” w nazwie. KScope nigdy nie nadaje, a strona nie wysyła żadnych danych do internetu.

## 2. Instalacja i pierwsze uruchomienie

Potrzebne są: radio UV-K1 lub UV-K5 V3 z firmware F4HWN v7 (poziom API aplikacji 4), zwykły przewód USB-C–USB-A obsługujący transmisję danych oraz przeglądarka Chrome lub Edge (na Androidzie: Chrome 148 lub nowszy).

**Przewód** należy podłączyć jednym końcem do portu **USB-C** radia, a drugim do portu USB-A komputera. Musi to być przewód do ładowania i przesyłania danych, taki jak używany do podłączania telefonu. Przewód przeznaczony wyłącznie do ładowania nie udostępni portu. **Nie używaj** przewodu programującego Kenwood z dwiema okrągłymi wtyczkami (K1) podłączanego do bocznego gniazda. KScope komunikuje się z radiem wyłącznie przez USB-C, więc przy użyciu takiego przewodu strona nie wykryje radia. **Nie działa również przewód USB-C–USB-C**. Jeśli komputer lub telefon ma wyłącznie porty USB-C, przed przewodem USB-C–USB-A zastosuj adapter USB-C–USB-A (OTG).

![Zwykły przewód USB-C–USB-A do transmisji danych, a nie dwu-pinowy przewód programujący Kenwood](images/usb-cable-a.svg)

1. Otwórz stronę [dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/) i pobierz z niej plik `KScope-PC.app`: Ustawienia (⚙) → **Download the radio app**. Strona przechowuje plik razem ze sobą, dlatego pobranie jest możliwe również bez internetu. Plik jest także dołączany do każdego [wydania](https://github.com/dobrishinov/uvk1-kscope/releases/latest). Zainstaluj aplikację za pomocą UV Studio. Następnie zamknij UV Studio — tylko jeden program może jednocześnie korzystać z portu radia.
2. W radiu otwórz listę aplikacji (`F`, `7`) i uruchom **KScope-PC**. Radio wyświetli adres strony i będzie oczekiwać na połączenie.

   ![Oczekiwanie na komputer](images/radio-waiting.png)

3. Na komputerze otwórz [dobrishinov.github.io/uvk1-kscope](https://dobrishinov.github.io/uvk1-kscope/), naciśnij **Connect radio** i wybierz port radia.
4. Skanowanie rozpocznie się automatycznie (przy pierwszym uruchomieniu 430–440 MHz). Wybierz sposób skanowania w karcie **Scan**.

   ![Strona — skanowanie zakresu](images/kscope-range.png)

Aby najpierw zapoznać się z działaniem programu, naciśnij **Try without a radio**. Uruchomi się symulowane radio z kilkoma stacjami.

**Instalacja strony jako aplikacji** jest opcjonalna. W Chrome lub Edge naciśnij przycisk instalacji po prawej stronie paska adresu albo wybierz z menu przeglądarki *Install KScope* (w Edge: *Apps > Install this site as an app*). KScope otrzyma własne okno i ikonę. Niezależnie od instalacji, po pierwszym odwiedzeniu strona zostaje zapisana w przeglądarce, a jej adres można otwierać **bez połączenia z internetem**. Nowa wersja zostanie pobrana automatycznie przy kolejnej wizycie z dostępem do internetu.

## 3. Aplikacja radiowa: KScope-PC

Na liście aplikacji radia program nazywa się **KScope-PC**; w rogu jego ekranu widnieje napis `KSCOPE`. Wszystkie ustawienia wybiera się na stronie internetowej. Ekran radia informuje o aktualnie wykonywanej czynności.

![Ekrany aplikacji KScope-PC](images/radio.png)

Górny wiersz jest taki sam na wszystkich ekranach:

| Element | Przykład | Znaczenie |
|---|---|---|
| Lewy górny róg | `KSCOPE` | nazwa aplikacji |
| Środek u góry | `USB` | strona jest połączona. `PAUSED`: skanowanie wstrzymane. `LISTEN`: zatrzymano na sygnale. `STAY`: odsłuch częstotliwości wskazanej na stronie. Brak napisu: brak połączenia z komputerem |
| Prawy górny róg | `65%` i symbol baterii | poziom naładowania akumulatora, zgodnie ze wskazaniem firmware |
| Dolny wiersz | `[M] PAUSE` `[EXIT] STOP` | aktualne funkcje przycisków |

### 3.1. Brak komputera i połączenie

![Oczekiwanie na komputer](images/radio-waiting.png)

| Element | Przykład | Znaczenie |
|---|---|---|
| Tekst | `CONNECT USB-C TO A COMPUTER AND OPEN IN CHROME OR EDGE:` | instrukcja podłączenia |
| Adres | `DOBRISHINOV.GITHUB.IO/UVK1-KSCOPE` | adres strony |
| Lewy dolny róg | `WAITING` | pomiary nie są wykonywane, dopóki komputer nie zostanie podłączony |
| Prawy dolny róg | `[EXIT] CLOSE` | zamknięcie KScope-PC |

![Połączenie aktywne](images/radio-connected.png)

Komunikat `CONNECTED: CHOOSE ON THE PAGE` oznacza, że strona jest połączona, a radio czeka na wybór skanowania.

### 3.2. Skanowanie zakresu

![Skanowanie zakresu](images/radio-range.png)

| Element | Przykład | Znaczenie |
|---|---|---|
| Górna liczba | `430.000 MHZ` | częstotliwość początkowa przemiatania |
| Dolna liczba | `TO 440.000 MHZ` | częstotliwość końcowa |
| Lewy dolny róg | `[M] PAUSE` | przycisk `MENU` wstrzymuje przemiatanie, tak samo jak Pause na stronie |
| Prawy dolny róg | `[EXIT] STOP` | zatrzymuje skanowanie i zamyka KScope-PC |

Poziomy sygnału są przesyłane na stronę — radio samo nie rysuje widma.

![Wstrzymane przemiatanie](images/radio-range-paused.png)

Komunikat `PAUSED` pojawia się niezależnie od tego, czy skanowanie wstrzymano przyciskiem radia, czy na stronie. `[M] RESUME` wznawia pracę od miejsca zatrzymania.

### 3.3. Skanowanie kanałów pamięci

![Skanowanie kanałów pamięci](images/radio-channels.png)

| Element | Przykład | Znaczenie |
|---|---|---|
| Pierwszy wiersz | `40 CHANNELS` | liczba kanałów pamięci objętych skanowaniem |
| Drugi wiersz | `LIST 1 ROAD` | grupa wybrana na stronie: lista skanowania z nazwą albo wszystkie kanały (`All`) |
| Pasek | | postęp skanowania kanałów |

### 3.4. Odsłuch

![Zatrzymanie na sygnale](images/radio-listen.png)

| Element | Przykład | Znaczenie |
|---|---|---|
| Środek u góry | `LISTEN` | sygnał przekroczył próg i skanowanie zatrzymało się na tej częstotliwości. Po zakończeniu sygnału skanowanie wznowi się automatycznie (Carry on na stronie) |
| Liczba | `433.500` | aktualnie odbierana częstotliwość |
| Pod nią po lewej | `KARDZHALI` | nazwa kanału, jeśli zatrzymanie nastąpiło podczas skanowania kanałów pamięci |
| Pod nią po prawej | `-72 DBM` i pasek | poziom sygnału |
| Dolny wiersz | `[M] CONTINUE` `[F] SKIP` `[EXIT] STOP` | natychmiastowe wznowienie skanowania; wznowienie z pominięciem tej częstotliwości; zatrzymanie i wyjście |

![Odsłuch częstotliwości wskazanej na stronie](images/radio-stay.png)

`STAY` oznacza, że częstotliwość została wybrana na stronie — kliknięciem w widmo, kanał lub pozycję w Activity. Radio pozostaje na tej częstotliwości niezależnie od obecności sygnału.

### 3.5. Odsłuch z dźwiękiem na komputerze

![Dźwięk na komputerze](images/radio-listen-usb.png)

Po wybraniu na stronie **Audio Out: Computer** głośnik radia zostaje wyciszony. Ekran radia jest rysowany jeden raz, a następnie pozostaje nieruchomy: nie zmieniają się poziom ani pasek sygnału, ponieważ są one wyświetlane na stronie. Przyciski nadal działają normalnie.

### 3.6. Stacja radiofoniczna FM

![Stacja FM obok przemiatania](images/radio-fm.png)

| Element | Przykład | Znaczenie |
|---|---|---|
| Środkowy wiersz | `FM 105.400 ON FM CHIP` | stacja wybrana na stronie jest odbierana przez osobny układ odbiornika FM radia, podczas gdy skanowanie trwa dalej |
| Lewy dolny róg | `[M] FM OFF` | `MENU` wyłącza odbiór stacji. Pozostaje on wyłączony: strona nie włącza samoczynnie kolejnej stacji w odbiorniku FM, dopóki użytkownik jej nie kliknie lub nie naciśnie Start. Następnie wiersz ponownie pokazuje `PAUSE` |

![Stacja FM przy wstrzymanym skanowaniu](images/radio-fm-paused.png)

Widoczne tu `PAUSED` wynika z ustawienia na stronie: w widoku Audio skanowanie jest wstrzymywane, aby uzyskać czystszy dźwięk (sekcja 6).

## 4. Przyciski

Na radiu:

| Przycisk | Oczekiwanie / połączenie | Skanowanie | Odsłuch | Odtwarzanie stacji FM |
|---|---|---|---|---|
| `MENU` | — | wstrzymanie / wznowienie | wznowienie skanowania | wyłączenie stacji |
| `F` | — | — | pominięcie: wznowienie skanowania z pominięciem tej częstotliwości | — |
| `EXIT` | zamknięcie KScope-PC | zatrzymanie i wyjście | zatrzymanie i wyjście | wyłączenie stacji i wyjście |

Pozostałe przyciski oraz PTT nie działają podczas pracy KScope-PC.

Na stronie:

| Przycisk | Działanie |
|---|---|
| `Space` | Start / Pause / Resume |
| `←` `→` | przesunięcie widoku o jedną czwartą; w trybie Frequency: dostrojenie o jeden krok |
| `↑` `↓` | zmiana progu o 1 dB; z `Shift` — o 5 dB |
| `Esc` | zamknięcie pomocy lub menu |

Obsługa myszą została opisana w sekcji 5.7.

## 5. Strona internetowa

- **Górny pasek:** stan połączenia, Connect / Disconnect oraz radio demonstracyjne. Po prawej stronie: Audio Out (po wybraniu Computer także szybkość transmisji, REC i regulacja głośności), przewodnik (ikona książki; na telefonie o szerokości poniżej 385 px dostępny tylko w ustawieniach) oraz ustawienia (⚙).
- **Lewa strona:** karta Spectrum — widmo nad wodospadem — a pod nią Activity.
- **Prawa strona:** karta górna (aktualny stan radia), następnie Scan, Receiver i Threshold.
- Na wąskim ekranie elementy są układane w jednej kolumnie. Przeciągnij linię między panelami, aby zmienić ich rozmiar. Kliknij tytuł karty, aby ją zwinąć.
- Znak **?** obok elementu sterującego wyświetla objaśnienie. Znak **?** nad wykresem pokazuje obsługę myszy i klawiatury.
- **Przewodnik** (ikona książki na górnym pasku lub ostatni wiersz ustawień) objaśnia stronę i radio w prosty sposób, w 18 tematach: rozpoczęcie pracy, skanowanie zakresu i kanałów, próg, odsłuch, dźwięk na komputerze, przyciski, wskazówki, ustawienia, pomoc i używane pojęcia. Wyszukiwarka znajduje słowa we wszystkich tematach. Przewodnik otwiera się na ostatnio czytanym temacie. Zamkniesz go klawiszem Esc, przyciskiem X lub kliknięciem poza oknem. Jest dostępny po angielsku (czcionka strony nie obsługuje cyrylicy); niniejsza instrukcja zawiera pełny tekst, również po bułgarsku.

### 5.1. Karta górna

| Element | Przykład | Znaczenie |
|---|---|---|
| Duża wartość | `433.500 MHz` `KARDZHALI` | częstotliwość odbioru i nazwa kanału albo skanowany zakres |
| Status po prawej | `RUNNING`, `WARM-UP`, `STOPPED`, `LISTENING`, `FM`, `PAUSED`, `NOT RUNNING` | aktualny stan: skanowanie; pomiar szumów po uruchomieniu; zatrzymanie na sygnale; odsłuch wskazanej częstotliwości; odtwarzanie stacji FM |
| Pasek poziomu | znacznik `noise`, skala `+10 +20 ...` | poziom podczas odsłuchu i jego przewaga nad poziomem szumów |
| Wiersz poniżej | `-91 dBm · +32 dB · back to the sweep when it ends` | poziom, przewaga nad szumami i następne działanie; jeśli występuje — ton podakustyczny (CTCSS / DCS) |
| **Squelch** | Auto, Open, Off | Auto: dźwięk tylko przy sygnale przekraczającym próg. Open: dźwięk zawsze, również szum. Off: cisza. Dotyczy głośnika radia przy Audio Out: Radio oraz dźwięku komputera przy Computer |
| **Continue** | | podczas odsłuchu: natychmiastowe wznowienie skanowania |
| **Skip** | | wznowienie skanowania z pominięciem tej częstotliwości. Pominięte częstotliwości są wyświetlane pod przyciskami; symbol × przywraca częstotliwość. Lista jest zapamiętywana |
| **Start / Pause / Resume** | | uruchamia skanowanie wybrane w karcie Scan, wstrzymuje je i wznawia |

### 5.2. Scan: Range (zakres)

| Element | Przykład | Znaczenie |
|---|---|---|
| **Range** | From `430.000` To `440.000` | częstotliwości graniczne albo środek zakresu i jego szerokość po obu stronach (Center ± width). Można wpisać dowolną częstotliwość |
| **Bands** | `70 cm`, `2 m`, `Air`, `PMR`, `FM bc` | typowe zakresy wybierane jednym kliknięciem |
| **Points** | `512` | liczba punktów, od 16 do 1024; krok wynika z szerokości zakresu |
| **Step** | `25k` | można też określić sam krok: od 2,5 kHz do 1 MHz. **8.33k** oznacza odstęp kanałowy pasma lotniczego, dokładnie 25/3 kHz (ustawia go opcja Air; Points nigdy nie dobiera takiego kroku; wymaga aplikacji radiowej 1.0.1) |
| **Speed** | Fast, Normal, Precise | czas oczekiwania radia w punkcie przed odczytem: odpowiednio brak dodatkowego oczekiwania, 1 ms lub 5 ms. Szybsze przemiatanie daje niższe odczyty (sekcja 9) |

Na wykresie widoczne są: linia ostatniego przemiatania, funkcja Peak Hold, przerywana linia progu oraz nazwy kanałów pamięci umieszczone nad odpowiadającymi im częstotliwościami.

### 5.3. Scan: Channels (kanały)

![Strona — kanały](images/kscope-channels.png)

Kanały pamięci i listy skanowania są odczytywane bezpośrednio z radia. Każdy wybrany kanał jest przedstawiony jako słupek i kolumna wodospadu.

| Element | Przykład | Znaczenie |
|---|---|---|
| **Groups** | All, VHF, UHF, `List 1 · ROAD`, Marked | wybór grupy kanałów wyświetlanej na liście; **Only these** zaznacza wyłącznie kanały z wybranej grupy |
| Pole wyboru | | określa, czy kanał bierze udział w skanowaniu |
| Gwiazdka | | oznacza kanał na wykresie; grupa Marked zawiera kanały oznaczone gwiazdką |
| **▶** | | rozpoczęcie odsłuchu danego kanału |
| **Speed** | Fast | jak dla skanowania zakresu |
| Znaczniki nad słupkami | | indywidualny próg danego kanału (przy włączonej opcji „A threshold per channel”) |

Radio przemiata każdy zaznaczony kanał — w razie potrzeby wszystkie 1024 kanały pamięci. Najpierw, według numerów, skanowane są kanały obsługiwane przez wejście VHF (poniżej 280 MHz), a następnie kanały wejścia UHF. Częstotliwość każdego kanału jest odczytywana z pamięci radia. Dzięki temu podczas jednego cyklu odbiornik zmienia pasmo tylko dwa razy, a każdy poziom jest odczytywany po ustabilizowaniu odbiornika. Na wykresie kanały mogą być uporządkowane według częstotliwości lub numeru pamięci (⚙ Channels by). Liczby pod wodospadem pokazują zmierzoną szybkość skanowania.

### 5.4. Scan: Frequency (częstotliwość)

Odbiór jednej wpisanej częstotliwości. Przyciski − i + dostrajają odbiornik o jeden krok, a wykres pokazuje widmo w jej otoczeniu. Ostatnio używane częstotliwości można wybrać jednym kliknięciem.

### 5.5. Threshold (próg) i reakcja na sygnał

| Element | Przykład | Znaczenie |
|---|---|---|
| **Auto / Manual** | Auto | Auto: próg podąża za poziomem szumów. Manual: próg ustawiony ręcznie — przez wpisanie wartości, przeciągnięcie przerywanej linii albo klawisze `↑` i `↓`. Każde naciśnięcie Start ponownie włącza tryb Auto |
| **Margin** | `+15` | w trybie Auto określa, o ile dB próg ma być wyższy od poziomu szumów |
| **A threshold per channel** | włączone | skanowanie kanałów: próg każdego kanału wynika z jego własnego poziomu szumów. Po wyłączeniu wszystkie kanały używają jednej wartości |
| **Ignore channels noisy from the start** | włączone | skanowanie kanałów: sygnał obecny i głośny już podczas pierwszych przemiatań jest traktowany jako szum danego kanału i nie zatrzymuje skanowania. Stacja nadająca już w chwili rozpoczęcia skanowania również zostanie uznana za szum tak długo, jak pozostaje aktywna |
| **On a signal** | Listen, Note it, Ignore | Listen: zatrzymanie, odsłuch i wznowienie po zakończeniu sygnału. Note it: tylko dodanie wpisu do Activity |
| **Carry on** | `2 s` | czas od zakończenia sygnału do powrotu radia do skanowania; na końcu zakresu suwaka: nigdy — radio czeka na Continue |
| **Warm-up** | `2 sweeps` | skanowanie zakresu: liczba przemiatań pomiarowych po naciśnięciu Start, podczas których radio nie może jeszcze zatrzymać się na sygnale |

Po naciśnięciu Start karta górna pokazuje `WARM-UP` i odlicza czas. Najpierw mierzony jest poziom szumów, aby przypadkowy sygnał nie zatrzymał skanowania.

### 5.6. Receiver (odbiornik)

| Element | Opcje | Znaczenie |
|---|---|---|
| **Mode** | Auto, FM, AM, USB | Auto wybiera AM w paśmie lotniczym (108–137 MHz), a poza nim FM. Ustawienie określa sposób odsłuchu oraz — od aplikacji radiowej 1.0.1 — tryb automatycznego zatrzymania skanowania na stacji |
| **Filter** | Auto, VFO, 25k, 12.5k, 6.25k | filtr kanałowy odbiornika. Auto: szeroki filtr dla zakresu z krokiem co najmniej 15 kHz, w pozostałych przypadkach filtr VFO |
| **Gain** | Auto, Max, High, Mid, Low | Auto oznacza działanie AGC radia. Stałe obniżenie wzmocnienia pomaga przy silnych pobliskich sygnałach |

### 5.7. Obsługa myszą

| Miejsce | Działanie | Wynik |
|---|---|---|
| Widmo | kliknięcie | odsłuch wybranej częstotliwości |
| Widmo | przeciągnięcie przez obszar | powiększenie wybranego zakresu |
| Widmo | kółko myszy | powiększanie i pomniejszanie wokół położenia wskaźnika |
| Widmo | kliknięcie prawym przyciskiem | wyśrodkowanie zakresu w klikniętym miejscu |
| Widmo | przeciągnięcie przerywanej linii | ręczna zmiana progu (Manual) |
| ↶ ↷ | kliknięcie | cofnięcie / ponowienie powiększenia |
| Słupek lub wodospad | kliknięcie | odsłuch wybranego kanału |
| Skala dBm po lewej | kółko lub przeciągnięcie | zmiana rozciągnięcia skali lub jej przesunięcie |
| Skala dBm | dwukrotne kliknięcie | przywrócenie automatycznego ustawienia |
| Kontrast pod wodospadem | przeciągnięcie | określa zakres dB reprezentowany przez kolory; dwukrotne kliknięcie przywraca poprzednie ustawienie |

Pod wodospadem, po prawej stronie, wyświetlane są zmierzone parametry przemiatania: liczba punktów, czas jednego przemiatania oraz liczba przemiatań na sekundę.

### 5.8. Radiofoniczne pasmo FM

Wybierz **FM bc** w Bands i kliknij stację. Opcja **Listen on** wybiera odbiornik: **FM** — osobny układ odbiornika FM radia (szerokie FM; skanowanie głównego odbiornika trwa równolegle) albo **Main** — główny odbiornik (wąski filtr, taki jak podczas pomiaru; skanowanie zatrzymuje się na tej częstotliwości). **FM stations** to stacje zapisane w radiu: ▶ uruchamia odbiór stacji, **+ Add playing** dodaje aktualnie odtwarzaną stację, a **Save to radio** zapisuje listę w radiu.

### 5.9. Activity, Skipped, Saved

- **Activity:** lista częstotliwości, których radio słuchało lub które odnotowało — czas, częstotliwość, maksymalny poziom i czas trwania. Aktualnie odtwarzana pozycja znajduje się w pierwszym wierszu. Kliknięcie częstotliwości przełącza radio na jej odbiór. Wiersze Activity nie są zachowywane po zamknięciu strony; ⚙ umożliwia eksport do CSV.
- **Skipped:** częstotliwości pomijane podczas skanowania. Pozostają na liście do czasu jej wyczyszczenia. Symbol × przywraca częstotliwość, a kliknięcie rozpoczyna jej odsłuch.
- **Saved** (na końcu karty Scan): zapisane konfiguracje z nazwą — obejmują skanowany zakres lub kanały oraz ustawienia Speed, Receiver, Threshold i On a signal. Kliknięcie przywraca konfigurację. Można zapisać maksymalnie 12 konfiguracji.

## 6. Dźwięk na komputerze

Radio samo z siebie nie przesyła dźwięku przez USB. Robi to KScope-PC, używając tego samego przewodu USB co do pozostałej komunikacji. Nie jest potrzebny dodatkowy przewód audio.

![Widok Audio: dźwięk stacji FM, jego widmo i wodospad](images/kscope-audio.png)

| Audio Out | Głośnik radia | Komputer |
|---|---|---|
| **Radio** | odtwarza dźwięk | cisza |
| **Computer** | cisza | odtwarza dźwięk odbierany przez radio — podczas odsłuchu oraz odtwarzania stacji FM |
| **Mute** | cisza | cisza |

Ustawienie Audio Out nie jest zachowywane między wizytami. Przeglądarka może zezwalać na odtwarzanie dźwięku dopiero po kliknięciu użytkownika.

Po wybraniu **Computer** na górnym pasku dostępne są:

| Element | Przykład | Znaczenie |
|---|---|---|
| Wtyczka | `66.1 kB/s` | szybkość transmisji danych; kolor bursztynowy i licznik oznaczają utratę danych; komunikat `no sound now` pojawia się między zatrzymaniami |
| **REC** | `REC 0:12` | nagrywanie dźwięku z radia do pliku WAV w postaci, w jakiej został odebrany. Głośność, filtr głosu i blokada szumów nie zmieniają nagrania |
| Głośnik | suwak | regulacja głośności |

Karta **Spectrum** udostępnia wtedy przełącznik **RF | Audio**. Widok Audio pokazuje widmo samego dźwięku — od 0 do połowy częstotliwości próbkowania — oraz wodospad obejmujący ostatnie 18 sekund. Wodospad zachowuje oś czasu: gdy nie ma dźwięku, jego kolejne wiersze są puste, więc cisza tworzy ciemny pas.

W ⚙, w sekcji **USB audio**:

| Element | Opcje | Znaczenie |
|---|---|---|
| **Path** | STD, RAW | STD (standard): dźwięk taki, jaki trafia do głośnika radia. RAW: bezpośrednio z odbiornika, przed filtrem audio radia — jaśniejszy, bardziej zaszumiony i odpowiedni dla dekodera. RAW jest dostępny wyłącznie dla głównego odbiornika w trybie FM; stacja radiofoniczna FM zawsze używa STD |
| **Rate** | 9.6k, 19.2k, 38.4k | liczba próbek na sekundę. 9,6 kHz wystarcza do mowy, 38,4 kHz przenosi pełne pasmo dźwięku, również muzykę. Transmisja USB wymaga odpowiednio 16, 33 lub 66 kB/s |
| **Voice filter** | włączony / wyłączony | komputer odtwarza tylko zakres 200–3400 Hz, w którym mieści się mowa. Filtr nie działa podczas odbioru stacji FM |
| **Pause sweep for FM in Audio** | włączony / wyłączony | gdy karta pokazuje Audio i odtwarzana jest stacja FM, skanowanie zostaje wstrzymane. Bez tej opcji przemiatanie byłoby słyszalne jako cichy szum pod stacją |

Poniżej znajdują się parametry strumienia: zmierzona szybkość transmisji, liczba utraconych danych oraz wielkość buforów radia i komputera.

## 7. Ustawienia i zapisywane dane

Menu ⚙ znajduje się po prawej stronie górnego paska:

| Element | Znaczenie |
|---|---|
| **Start on connect** | po połączeniu radia skanowanie rozpoczyna się automatycznie: uruchamiana jest ostatnio używana konfiguracja, a przy pierwszym uruchomieniu domyślny zakres |
| **Top card always visible** | karta górna pozostaje widoczna, a przewijane są tylko karty pod nią |
| **Auto waterfall colours** | kolory są dostosowywane do poziomu szumów każdego przemiatania |
| **Smooth animation** | zanikający sygnał płynnie opada zamiast nagle przeskakiwać; linia dźwięku również stopniowo zanika po zakończeniu dźwięku. Wyłączenie tej opcji zmniejsza obciążenie wolnego komputera lub telefonu |
| **Channels by** | sposób porządkowania kanałów na wykresie i liście: według częstotliwości albo numeru pamięci |
| **Trace** | sposób rysowania linii widma i słupków. Live: każde przemiatanie osobno. Average: szum tworzy stabilną linię, dzięki czemu wyróżniają się słabe, długotrwałe sygnały. F4HWN: obraz odpowiada widmu wyświetlanemu przez samo radio. Wodospad, próg i zatrzymania zawsze wykorzystują rzeczywiste odczyty |
| **USB audio** | ustawienia opisane w sekcji 6 |
| **Export the activity (CSV)** | zapis listy Activity do pliku |
| **Export the settings**, **Import settings** | eksport wszystkich zapisywanych ustawień do pliku i ich późniejszy import |
| **Reset the pane sizes** | przywrócenie domyślnych rozmiarów paneli |
| **Download the radio app** | pobranie `KScope-PC.app`, aplikacji radiowej przeznaczonej do współpracy z tą stroną (jej wersja jest wyświetlana obok). Plik jest przechowywany razem ze stroną, więc można go pobrać również bez internetu |
| **The KScope guide** | przewodnik dostępny również jako ikona książki na górnym pasku (sekcja 5) |
| Dolny wiersz | wersja strony oraz — po połączeniu z radiem — wersja aplikacji. **Releases** otwiera najnowsze wydanie w GitHub; **GitHub** otwiera repozytorium |

**Zapisywane** są w tej przeglądarce, na tym komputerze i nigdzie indziej: wszystkie powyższe wybory i ustawienia kart, zakres, wybrane i oznaczone kanały, pominięte częstotliwości, ręczny próg, zapisane konfiguracje, rozmiary paneli i stan zwinięcia kart. **Niezapisywane:** wiersze Activity, powiększenie widma, Audio Out oraz wybór RF / Audio. Na radiu nie są zapisywane żadne dane, z wyjątkiem stacji FM po użyciu funkcji Save to radio.

Ustawienia domyślne dla nowego użytkownika:

| Miejsce | Element | Wartość domyślna |
|---|---|---|
| ⚙ | Start on connect, Top card always visible, Auto waterfall colours, Smooth animation | włączone |
| ⚙ | Channels by · Trace | Frequency · Live |
| ⚙ USB audio | Path · Rate | RAW · 38.4k |
| ⚙ USB audio | Voice filter, Pause sweep for FM in Audio | włączone |
| Górny pasek | Audio Out · głośność | Radio · środkowe ustawienie |
| Karta górna | Squelch | Auto |
| Scan | tryb | Range, 430.000–440.000 MHz |
| Scan, Range | Points · Speed | 512 (krok 25 kHz: 401 punktów) · Fast |
| Scan, Channels | grupa · Speed | All · Fast |
| Receiver | Mode, Filter, Gain | Auto |
| Broadcast FM | Listen on | FM |
| Threshold | Auto / Manual · Margin | Auto · +15 dB |
| Threshold | A threshold per channel, Ignore channels noisy from the start | włączone |
| Threshold | On a signal · Carry on · Warm-up | Listen · 2 s · 2 przemiatania |

## 8. Zasada działania

**Przemiatanie.** Dla każdego punktu aplikacja przestraja odbiornik, odczekuje czas określony przez Speed, pozwala odbiornikowi się ustabilizować, odczytuje poziom i przesyła go do komputera. Zakres jest określany przez częstotliwość początkową, krok i liczbę punktów. Lista kanałów oznacza kanały pamięci radia, odczytywane według zapisanych w nich częstotliwości odbioru. W razie potrzeby przełączane są dwa wejścia odbiornika (poniżej i powyżej 280 MHz), dlatego zakres lub lista mogą obejmować dowolne pasmo, niezależnie od częstotliwości ustawionej na VFO.

**Wizualizacja.** Strona rysuje każde otrzymane przemiatanie: linię widma, słupki oraz nowy wiersz wodospadu. Radio przesyła poziomy sygnału, a nie próbki całego pasma. Każdy punkt oznacza poziom zmierzony przez filtr kanałowy odbiornika dla danej częstotliwości.

**Próg.** W trybie Auto strona wyznacza poziom szumów z każdego przemiatania — jest to poziom, poniżej którego znajduje się jedna czwarta punktów — a następnie ustawia próg wyżej o wartość Margin. Przy skanowaniu kanałów każdy kanał ma własny poziom szumów i próg; strona przesyła te wartości do radia.

**Zatrzymanie i wznowienie.** Radio samodzielnie zatrzymuje skanowanie, gdy punkt przekroczy próg, i rozpoczyna odsłuch. Odczyt podczas przemiatania jest niższy niż podczas zwykłego odsłuchu (sekcja 9). Dlatego po naciśnięciu Start strona mierzy przez sekundę ciszy tę różnicę i przekazuje ją do radia. Podczas odsłuchu radio porównuje poziom z progiem powiększonym o tę różnicę. Do skanowania wraca, gdy poziom sygnału pozostaje poniżej tej wartości przez czas określony przez Carry on.

**Dźwięk.** Podczas odsłuchu lub odtwarzania stacji FM aplikacja próbkuje tor audio radia 9600, 19200 albo 38400 razy na sekundę i przesyła próbki między pozostałymi ramkami danych. Strona odtwarza je z niewielkim opóźnieniem (0,15 s) i kontroluje liczbę próbek — utrata danych nie pozostaje niezauważona. Dźwięk nie włącza się ani nie wyłącza skokowo: narasta i zanika w ciągu 1/50 sekundy. Dotyczy to rozpoczęcia i zakończenia odtwarzania, otwarcia blokady szumów, przełączenia między odbiornikiem FM i głównym odbiornikiem oraz wyboru Radio lub Mute. Pamięć wykorzystywana przez aplikację do obsługi dźwięku jest tą samą pamięcią, z której rysowany jest ekran radia. Dlatego ekran radia pozostaje w tym czasie nieruchomy.

**Odbiornik FM.** Radiofoniczne FM jest odbierane przez drugi układ odbiornika — ten sam, który obsługuje radio FM w urządzeniu. Stacja jest odtwarzana w trybie szerokiego FM, podczas gdy główny odbiornik nadal skanuje.

**Bez internetu i konta.** Strona komunikuje się wyłącznie z radiem przez Web Serial przeglądarki. Jej pliki są przechowywane przez przeglądarkę (service worker): najpierw sprawdzana jest sieć, aby nowa wersja była dostępna od razu; jeśli sieć nie odpowie w ciągu 3 sekund, używana jest zapisana wersja. Dotyczy to na przykład Wi-Fi bez dostępu do internetu lub słabego sygnału. **Karta działająca w tle** nie przerywa pracy radia: strona odpowiada na każdą ramkę wysyłaną przez radio, a regularny komunikat „I am here” jest generowany przez worker, którego przeglądarka nie spowalnia.

Pomiary wykonane na UV-K1 (wyniki w Twoim radiu mogą nieznacznie się różnić):

| Skanowanie | Speed | Czas jednego przemiatania |
|---|---|---|
| 123 kanały pamięci | Fast | 0,5 s |
| 123 kanały pamięci | Normal | 0,6 s |
| Zakres: 131 punktów, krok 100 kHz | Fast | 0,5 s |
| Zakres: 261 punktów | Precise | 3,2 s |

## 9. Poziomy sygnału i dokładność

1. **Wskazania dBm radia nie są skalibrowane.** Są to odczyty układu odbiornika z korekcją zastosowaną przez firmware. Należy używać ich do porównań, a nie jako wartości pomiarowych.
2. **Podczas przemiatania odczyt jest niższy niż podczas odsłuchu**, ponieważ po zmianie częstotliwości poziom sygnału nie zdążył jeszcze osiągnąć wartości ustalonej. Pomiary wykonane na UV-K1:

   | Speed | Czas oczekiwania w punkcie | Odczyt niższy od poziomu podczas odsłuchu o około |
   |---|---|---|
   | Fast | — | 25 dB |
   | Normal | 1 ms | 17 dB |
   | Precise | 5 ms | 5–6 dB |

   Wartości na wykresie zależą więc od ustawienia Speed. Słabe stacje łatwiej wykryć w trybie Precise.
3. **Przewaga sygnału nad szumami nie zależy od tych różnic.** Podczas odsłuchu karta górna pokazuje, o ile dB sygnał przewyższa poziom szumów odczytywany przez radio na tej częstotliwości. To właśnie ta wartość jest najbardziej miarodajna.

Wskazówka: jeśli pasmo jest pełne fałszywych sygnałów pochodzących od pobliskiego silnego nadajnika, stałe obniżenie wzmocnienia (High, Mid, Low) zwykle poprawi sytuację skuteczniej niż zmiana samego progu.

## 10. Skanowanie w konkretnych sytuacjach

**1. Pierwsze zapoznanie się z programem, bez radia.** Wybierz Try without a radio. Uruchomi się symulowane radio z kilkoma stacjami — część nadaje stale, a część pojawia się i znika. Wszystkie funkcje strony działają tak jak przy prawdziwym radiu.

**2. Obserwacja pasma.** Wybierz Scan: Range, zakres z Bands i On a signal: **Note it**. Skanowanie nie zatrzymuje się, a Activity wypełnia się sygnałami przekraczającymi próg. Powiększ interesujący fragment wykresu za pomocą myszy.

**3. Skanowanie kanałów pamięci.** Wybierz Scan: Channels, grupę kanałów i Start. Ustawienia domyślne są przygotowane do tego zastosowania: Fast, osobny próg dla każdego kanału, Listen i Carry on 2 s.

**4. Kanał, na którym stale występuje szum.** Przy domyślnie włączonej opcji „Ignore channels noisy from the start” skanowanie nie zatrzymuje się na takim kanale — próg jest ustawiony powyżej jego własnego poziomu szumów. Jeśli kanał zacznie być zaszumiony dopiero później, naciśnij **Skip**, gdy radio zatrzyma się na tym kanale.

**5. Stacja nadająca już w chwili naciśnięcia Start.** Przy włączonej opcji „Ignore channels noisy from the start” jej sygnał zostanie uznany za poziom szumów danego kanału i skanowanie nie zatrzyma się na nim, dopóki stacja nadaje. Gdy emisja ustanie, próg kanału ponownie się obniży — początkowo do maksymalnie 25 dB powyżej poziomu szumów kanału, a następnie stopniowo. Kolejna transmisja zatrzyma skanowanie, jeśli będzie wystarczająco silna. Aby zatrzymać się na stacji od samego początku, wyłącz opcję „Ignore channels noisy from the start” albo naciśnij Start ponownie, gdy kanał będzie cichy.

**6. Słabe sygnały.** Ustaw Speed na **Precise**, Margin na **+6** lub **+10**, a w razie potrzeby ustaw próg ręcznie (przeciągnij przerywaną linię). Węższy filtr obniża poziom szumów.

**7. Silne pobliskie sygnały.** Wybierz Gain **High**, **Mid** lub **Low** i zwiększ Margin.

**8. Pasmo lotnicze.** Wybierz Bands: **Air** (ustawia krok 8.33k — każdy punkt odpowiada jednemu kanałowi pasma lotniczego). Tryb Mode Auto zapewnia odbiór AM, również po automatycznym zatrzymaniu skanowania na stacji (aplikacja radiowa 1.0.1).

**9. Odsłuch na komputerze.** Wybierz Audio Out: **Computer** i Squelch Auto. Użyj **REC**, aby nagrać dźwięk, oraz przełącznika RF | **Audio**, aby wyświetlić jego widmo.

**10. Radiofoniczne FM podczas skanowania.** Wybierz Bands: **FM bc**, kliknij stację i ustaw Listen on **FM**. Przy wybranym Computer i widoku Audio skanowanie jest w tym czasie wstrzymywane, aby dźwięk stacji był czysty.

**11. Brak internetu w miejscu docelowym.** Otwórz stronę przynajmniej raz w domu (lub zainstaluj ją). Później jej adres będzie działał bez internetu. Można też zabrać ze sobą pojedynczy plik `kscope-page-vX.html`.

**12. Telefon.** Wymagany jest Android z Chrome 148 lub nowszym oraz przewód USB-C–USB-A podłączony do telefonu przez adapter USB-C–USB-A (OTG). Przewód USB-C–USB-C nie działa. Interfejs jest układany w jednej kolumnie; wyłączenie Smooth animation zmniejsza obciążenie urządzenia.

| Sytuacja | Czego oczekiwać | Co zrobić |
|---|---|---|
| Obserwacja pasma | skanowanie się nie zatrzymuje, Activity zapełnia się wpisami | Range, Note it |
| Kanały pamięci | zatrzymanie na wykrytym sygnale i wznowienie po 2 s | Channels, ustawienia domyślne |
| Zaszumiony kanał | zostaje pominięty | nic; użyj Skip, jeśli kanał zacznie być zaszumiony później |
| Stacja nadaje już w chwili Start | jest ignorowana, dopóki nadaje | wyłącz „Ignore channels noisy from the start” albo ponownie naciśnij Start |
| Słabe sygnały | mogą zostać pominięte w Fast | Precise, Margin +6 |
| Silne pobliskie sygnały | fałszywe sygnały w całym paśmie | stałe obniżenie Gain |
| Dźwięk na komputerze | radio milczy, komputer odtwarza dźwięk | Audio Out: Computer |
| Brak internetu | strona otwiera się z kopii zapisanej przez przeglądarkę | wcześniej otwórz ją przynajmniej raz lub zainstaluj |

## 11. Ograniczenia

- **Wygląda jak SDR, ale nim nie jest.** Radio przesyła poziomy sygnału mierzone punkt po punkcie, a nie próbki I/Q. Widmo nie przedstawia szerokiego pasma obserwowanego jednocześnie; w danej chwili można słuchać tylko jednej częstotliwości.
- Odbiornik przestraja się w zakresach 18–630 MHz oraz 840–1300 MHz.
- Wskazania dBm radia nie są skalibrowane, a odczyt podczas przemiatania jest niższy niż podczas odsłuchu (sekcja 9).
- KScope nigdy nie nadaje; przycisk PTT nie działa podczas pracy KScope-PC.
- Podczas działania KScope-PC aplikacja zajmuje port USB radia. UV Studio nie może w tym czasie z niego korzystać.
- RAW jest dostępny wyłącznie dla głównego odbiornika w trybie FM.
- Przy odtwarzaniu dźwięku na komputerze ekran radia pozostaje nieruchomy.
- Kanały zapisane w konfiguracji są identyfikowane numerami pamięci. W innym radiu te same numery mogą oznaczać inne kanały.
- Silny nadajnik znajdujący się blisko przewodu może powodować rozłączanie radia z USB.
- To, co wolno odbierać i co wolno robić z odebranymi treściami, zależy od prawa obowiązującego w danym kraju.

## 12. Rozwiązywanie problemów

| Objaw | Prawdopodobna przyczyna | Rozwiązanie |
|---|---|---|
| Brak portu do wyboru lub nie można go otworzyć | port jest zajęty przez inny program; przewód nie ma linii danych; użyto dwu-pinowego przewodu programującego (K1) zamiast USB-C; użyto przewodu USB-C–USB-C; przeglądarka nie obsługuje Web Serial | zamknij UV Studio; użyj przewodu USB-C–USB-A do transmisji danych, podłączonego do portu USB-C radia; użyj Chrome lub Edge |
| Na górnym pasku widnieje `Radio App ...: update it` | aplikacja w radiu jest starsza niż wersja wymagana przez stronę | zainstaluj w radiu plik `KScope-PC.app` pobrany ze strony (⚙ > Download the radio app) |
| Na górnym pasku widnieje `Radio App ...: newer than this page` | aplikacja w radiu jest przeznaczona do nowszej wersji strony (ma inny pierwszy numer wersji) | otwórz stronę ponownie z dostępem do internetu, aby pobrać najnowszą wersję, albo zainstaluj w radiu aplikację dołączoną do tej wersji strony |
| Połączenie jest aktywne, ale nic się nie zmienia | skanowanie jest wstrzymane albo aplikacja została zamknięta | naciśnij Start na stronie; jeśli radio pokazuje `PAUSED`, naciśnij `MENU`; w razie potrzeby ponownie uruchom KScope-PC |
| Skanowanie stale zatrzymuje się na szumach | próg jest zbyt blisko poziomu szumów | zwiększ Margin; pozostaw włączone obie opcje dotyczące progów kanałów; pomiń problematyczną częstotliwość przez Skip |
| Skanowanie nigdy nie zatrzymuje się na słabej stacji | podczas przemiatania sygnał jest odczytywany poniżej progu | zmniejsz Margin, wybierz Speed Precise albo ustaw próg ręcznie |
| Skanowanie nie zatrzymuje się na stacji, która nadawała już w chwili Start | opcja „Ignore channels noisy from the start” uznała ją za szum kanału; znacznik nad słupkiem pokazuje próg tego kanału | wyłącz tę opcję albo ponownie naciśnij Start, gdy kanał będzie cichy |
| Dźwięk trzeszczy lub rośnie licznik `lost` | komputer albo przewód nie nadąża z transmisją | ustaw Rate 19.2k; zamknij obciążające karty; użyj innego portu USB lub przewodu |
| Pod stacją FM słychać cichy szum | słyszalne jest przemiatanie | w widoku Audio włącz „Pause sweep for FM in Audio” albo wstrzymaj skanowanie |
| Na liście aplikacji radia są dwie pozycje: KScope i KScope-PC | starsza wersja została zainstalowana pod poprzednią nazwą | usuń starą pozycję |
| Po aktualizacji strona nie wygląda na nową | przeglądarka nadal wyświetla zapisaną kopię | wykonaj jedno przeładowanie strony z dostępem do internetu |

## 13. Testowanie bez radia

Funkcja **Try without a radio** na stronie uruchamia symulowane radio, które odpowiada tak jak aplikacja radiowa. Pozwala to poznać działanie strony.

Prawdziwą aplikację można uruchomić w emulatorze [UV-K1 app bench](https://github.com/dobrishinov/uvk1-app-bench). Gdy katalog emulatora znajduje się obok tego repozytorium:

- `bash app/build.sh` — buduje `app/KScope-PC.app`
- `WEB=../uvk1-app-bench/web node tests/test_kscope.js` — testuje aplikację przez port szeregowy, tak jak strona komunikuje się z radiem
- `WEB=../uvk1-app-bench/web node tests/test_audio.js` — testuje dźwięk aplikacji przesyłany przez USB
- `python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web` — testuje stronę i prawdziwą aplikację razem w przeglądarce
- `python3 tests/e2e_page.py` — testuje stronę z symulowanym radiem w przeglądarce

Plik [TESTING.md](TESTING.md) zawiera listę kontrolną testów wykonywanych na prawdziwym radiu.

## 14. Budowanie

Aplikacja radiowa: polecenie `bash app/build.sh` wymaga `arm-none-eabi-gcc` (13.2) oraz Pythona 3 i zapisuje wynik jako `app/KScope-PC.app`. Każde kolejne budowanie daje identyczny plik bajt po bajcie.

Strona nie wymaga etapu budowania — jej pliki znajdują się w katalogu `web/`. Polecenie `python3 tools/bundle.py web kscope-page-vX.html` łączy je w jeden plik. Obrazy ekranów radia zamieszczone w tej instrukcji są generowane przez `tools/doc/` na podstawie rzeczywistej aplikacji uruchomionej w emulatorze.

Plik [PROTOCOL.md](PROTOCOL.md) opisuje komunikację między obiema częściami programu.

## 15. Wersje

Strona i aplikacja radiowa mają osobne numery wersji składające się z trzech liczb; pierwsza liczba jest wspólna. Strona w wersji 1.x współpracuje z każdą aplikacją KScope-PC 1.x od wersji 1.0.0 wzwyż. Informuje o zbyt starej aplikacji (wymagana aktualizacja) albo o aplikacji przeznaczonej do nowszej wersji strony (inna pierwsza liczba wersji).

Sama aktualizacja strony nie oznacza konieczności ponownej instalacji aplikacji radiowej. Strona zawiera aplikację, z którą została przetestowana (Ustawienia → Download the radio app).

Wersja 1.0.0 jest pierwszym wydaniem publicznym. Wcześniej strona miała wersję 0.8.0, a aplikacja 0.2.1 (we wcześniejszym zapisie z dwiema liczbami: strona 0.74 oznacza 0.7.4, a aplikacja 0.19 oznacza 0.1.9).

Historia zmian znajduje się w pliku [CHANGELOG.md](../CHANGELOG.md).
