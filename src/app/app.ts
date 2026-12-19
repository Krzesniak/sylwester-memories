import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  signal
} from '@angular/core';

interface PartyConfig {
  venueName: string;
  address: string;
  targetIso: string;
  startWindow: string;
  pickupTime: string;
  ageGroup: string;
  decisionDeadline: string;
  pizzeriaName: string;
  deliveryDeadline: string;
  discountPercent: number;
  orderDateNote: string;
  pizzaExcelUrl: string;
  organizerName: string;
  organizerContactUrl: string;
  djName: string;
  djContactUrl: string;
  coHostName: string;
  coHostContactUrl: string;
  doorCode: string;
  wifiSsid: string;
  wifiPassword: string;
  venueCostUpdate: string;
  sponsorName: string;
  sponsorSlogan: string;
}

export const PARTY_CONFIG: PartyConfig = {
  venueName: 'MEMORIES',
  address: 'ul. Józefa Dietla 46a, Kraków',
  targetIso: '2026-12-31T19:00:00+01:00',
  startWindow: '19:00 – 19:30',
  pickupTime: 'ok. 15:00',
  ageGroup: 'ok. 21–27 lat (plus/minus)',
  decisionDeadline: '27 grudnia',
  pizzeriaName: 'Capri',
  deliveryDeadline: 'do 21:00',
  discountPercent: 10,
  orderDateNote: 'Z rana 27 grudnia',
  pizzaExcelUrl: '',
  organizerName: 'Organizator',
  organizerContactUrl: '',
  djName: 'Konrad Kalita',
  djContactUrl: '',
  coHostName: 'Kinga Uliasz',
  coHostContactUrl: '',
  doorCode: '',
  wifiSsid: '',
  wifiPassword: '',
  venueCostUpdate: '',
  sponsorName: 'Jim Beam',
  sponsorSlogan: 'Jim Beam: Bo wielkie marzenia zasługują na dobry początek.'
};

interface SlideMeta {
  id: string;
  num: string;
  title: string;
  shortLabel: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="min-h-[100svh] md:min-h-[100dvh] bg-[#140f0c] text-[#f5ecdc] selection:bg-[#d88928] selection:text-[#140f0c]"
    >
      <!-- Górny pasek z uwzględnieniem Safe Area (iPhone Dynamic Island / notch) -->
      <header
        class="fixed top-0 inset-x-0 z-40 border-b border-[#d88928]/25 bg-[#140f0c]/90 backdrop-blur-md"
        [style.padding-top]="'env(safe-area-inset-top, 0px)'"
      >
        <div class="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
          <button
            type="button"
            (click)="goToSlide(0)"
            class="flex items-center gap-2.5 text-left min-h-[44px] pr-2"
          >
            <span
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#b3262d] text-[#f5ecdc] text-xs font-bold tracking-wider border border-[#d88928]/60"
            >
              JB
            </span>
            <div>
              <div class="text-sm font-bold tracking-wide text-[#f5ecdc]">
                {{ config.venueName }} <span class="text-[#d88928]">· KRAKÓW</span>
              </div>
              <div class="text-[11px] text-[#f5ecdc]/70">
                Sylwester 2026/27 · Start {{ config.startWindow }}
              </div>
            </div>
          </button>

          <div class="flex items-center gap-2">
            <span class="hidden sm:inline-block text-xs font-semibold text-[#e6b35a] px-2.5 py-1 rounded bg-[#231913] border border-[#d88928]/30">
              Slajd {{ activeSlide() + 1 }} / {{ slides.length }}
            </span>
            <button
              type="button"
              (click)="toggleToc()"
              class="min-h-[44px] px-3.5 rounded-lg bg-[#231913] hover:bg-[#2f221a] active:scale-[0.98] text-sm font-semibold text-[#f5ecdc] border border-[#d88928]/40 transition"
            >
              Spis
            </button>
          </div>
        </div>
      </header>

      <!-- Dolny panel spisu sekcji (iOS Bottom Sheet) -->
      @if (tocOpen()) {
        <div
          class="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs"
          (click)="tocOpen.set(false)"
        >
          <div
            class="w-full max-w-xl rounded-t-2xl bg-[#1d1510] border-t border-x border-[#d88928]/40 p-4 shadow-2xl"
            [style.padding-bottom]="'calc(1rem + env(safe-area-inset-bottom, 0px))'"
            (click)="$event.stopPropagation()"
          >
            <div class="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#d88928]/40"></div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-base font-bold text-[#e6b35a]">Przejdź do sekcji</h3>
              <button
                type="button"
                (click)="tocOpen.set(false)"
                class="min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#f5ecdc]/80 hover:text-white"
              >
                Zamknij
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60svh] overflow-y-auto">
              @for (s of slides; track s.id; let idx = $index) {
                <button
                  type="button"
                  (click)="goToSlide(idx); tocOpen.set(false)"
                  class="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left min-h-[44px] border transition"
                  [class]="activeSlide() === idx
                    ? 'bg-[#d88928]/20 border-[#d88928] text-[#f5ecdc]'
                    : 'bg-[#140f0c]/80 border-[#d88928]/15 text-[#f5ecdc]/85 hover:border-[#d88928]/40'"
                >
                  <span class="text-xs font-bold text-[#d88928]">{{ s.num }}</span>
                  <span class="text-sm font-medium truncate">{{ s.shortLabel }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      }

      <!-- Powiadomienie toast -->
      @if (toastMessage()) {
        <div
          class="fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
          [style.bottom]="'calc(5.2rem + env(safe-area-inset-bottom, 0px))'"
        >
          <div
            class="max-w-md rounded-xl bg-[#f5ecdc] text-[#140f0c] px-4 py-3 text-sm font-semibold shadow-xl border border-[#d88928]"
          >
            {{ toastMessage() }}
          </div>
        </div>
      }

      <!-- Główny kontener slajdów z obsługą swipe -->
      <main
        class="snap-y snap-proximity overflow-y-auto scroll-smooth"
        [style.padding-top]="'calc(4.2rem + env(safe-area-inset-top, 0px))'"
        [style.padding-bottom]="'calc(5.5rem + env(safe-area-inset-bottom, 0px))'"
        (touchstart)="onTouchStart($event)"
        (touchend)="onTouchEnd($event)"
      >
        <!-- SLAJD 1: START, KRAKÓW, JIM BEAM & ODLICZNIK -->
        <section
          id="slide-0"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/35 bg-gradient-to-b from-[#231812] via-[#19120e] to-[#140f0c] p-5 sm:p-8 shadow-2xl">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span class="inline-flex items-center gap-2 rounded-full bg-[#b3262d] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#f5ecdc]">
                Sponsor imprezy: {{ config.sponsorName }}
              </span>
              <span class="text-xs font-medium text-[#e6b35a]">
                Ekipa: {{ config.ageGroup }}
              </span>
            </div>

            <h1 class="text-3xl sm:text-5xl font-bold tracking-tight text-[#f5ecdc] leading-tight">
              Sylwester 2026/2027 w lokalu <span class="text-[#e6b35a]">{{ config.venueName }}</span>
            </h1>

            <p class="mt-2 text-base sm:text-lg font-medium text-[#d88928]">
              {{ config.address }} · Start {{ config.startWindow }}
            </p>

            <blockquote class="mt-4 rounded-xl border-l-4 border-[#d88928] bg-[#f5ecdc] px-4 py-3 text-[#140f0c] font-semibold text-sm sm:text-base">
              „{{ config.sponsorSlogan }}”
            </blockquote>

            <!-- Odlicznik czasu -->
            <div class="mt-6">
              <div class="text-xs uppercase tracking-wider text-[#f5ecdc]/70 mb-2">
                Odliczanie do startu (31.12.2026, 19:00)
              </div>
              @if (countdown().expired) {
                <div class="rounded-xl bg-[#d88928]/20 border border-[#d88928] p-4 text-center text-lg font-bold text-[#e6b35a]">
                  Zaczynamy! Szczęśliwego Nowego Roku!
                </div>
              } @else {
                <div class="grid grid-cols-4 gap-2 sm:gap-3">
                  <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/30 p-3 text-center">
                    <div class="text-2xl sm:text-3xl font-bold text-[#e6b35a]">{{ countdown().days }}</div>
                    <div class="text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-0.5">dni</div>
                  </div>
                  <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/30 p-3 text-center">
                    <div class="text-2xl sm:text-3xl font-bold text-[#e6b35a]">{{ pad2(countdown().hours) }}</div>
                    <div class="text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-0.5">godz.</div>
                  </div>
                  <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/30 p-3 text-center">
                    <div class="text-2xl sm:text-3xl font-bold text-[#e6b35a]">{{ pad2(countdown().minutes) }}</div>
                    <div class="text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-0.5">min</div>
                  </div>
                  <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/30 p-3 text-center">
                    <div class="text-2xl sm:text-3xl font-bold text-[#e6b35a]">{{ pad2(countdown().seconds) }}</div>
                    <div class="text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-0.5">sek</div>
                  </div>
                </div>
              }
            </div>

            <div class="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                (click)="nextSlide()"
                class="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d88928] hover:bg-[#e69a38] text-[#140f0c] font-bold text-sm transition"
              >
                Zobacz szczegóły imprezy →
              </button>
              <a
                href="https://maps.apple.com/?q=Jozefa+Dietla+46a+Krakow"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center min-h-[44px] px-4 py-2.5 rounded-xl bg-[#231812] hover:bg-[#2f2119] text-[#f5ecdc] font-semibold text-sm border border-[#d88928]/35 transition"
              >
                Apple Maps · Dietla 46a
              </a>
            </div>
          </div>
        </section>

        <!-- SLAJD 2: LOKAL MEMORIES, WEJŚCIE NA -1, KOD, ZASIĘG I WI-FI -->
        <section
          id="slide-1"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">02 / Lokal & wejście na -1</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              {{ config.venueName }} — {{ config.address }}
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">Odbiór i start</div>
                <p class="text-[#f5ecdc]/90 leading-relaxed">
                  Lokal odbieram w Sylwestra <strong>{{ config.pickupTime }}</strong> — jak ktoś ma ochotę coś pomóc, zapraszam. Docelowo zaczynamy <strong>{{ config.startWindow }}</strong>.
                </p>
              </div>

              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">Kod do wejścia</div>
                @if (config.doorCode) {
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-base font-bold text-[#f5ecdc]">{{ config.doorCode }}</span>
                    <button
                      type="button"
                      (click)="copyText(config.doorCode, 'Skopiowano kod wejścia')"
                      class="min-h-[44px] px-3 rounded-lg bg-[#d88928] text-[#140f0c] font-bold text-xs"
                    >
                      Kopiuj
                    </button>
                  </div>
                } @else {
                  <p class="text-[#f5ecdc]/90 leading-relaxed">
                    Aby wejść do lokalu, trzeba będzie wpisać kod. <strong>Kod do wejścia podam w dniu imprezy.</strong>
                  </p>
                }
              </div>
            </div>

            <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4 text-sm text-[#f5ecdc]/90 leading-relaxed">
              <div class="font-bold text-[#e6b35a] mb-1">Poziom -1, zasięg i Wi-Fi</div>
              <p>
                Po wejściu schodzi się schodami na <strong>poziom -1</strong>, więc na dole może być problem z zasięgiem GSM i internetem. Jest oczywiście <strong>Wi-Fi</strong>.
              </p>
              @if (config.wifiSsid) {
                <div class="mt-2 pt-2 border-t border-[#d88928]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>Sieć: <strong>{{ config.wifiSsid }}</strong> · Hasło: <strong>{{ config.wifiPassword }}</strong></span>
                  @if (config.wifiPassword) {
                    <button
                      type="button"
                      (click)="copyText(config.wifiPassword, 'Skopiowano hasło Wi-Fi')"
                      class="min-h-[44px] px-3 rounded-lg bg-[#231812] border border-[#d88928]/40 text-[#e6b35a] font-semibold"
                    >
                      Kopiuj hasło
                    </button>
                  }
                </div>
              }
            </div>
          </div>
        </section>

        <!-- SLAJD 3: DRESSCODE -->
        <section
          id="slide-2"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">03 / Dresscode</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Sylwestrowy klimat bez sztywnych ram
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Generalnie wpuszczę każdego w dowolnym ubiorze, jednakże jest to sylwestrowa noc, więc spróbujmy świętować to w eleganckim stroju.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">Panowie</div>
                <p class="text-[#f5ecdc]/90 leading-relaxed">
                  Jakaś koszula mile widziana, nie szalejmy — nie musi być garnitur, chyba że ktoś ma ochotę, to oczywiście nie bronię.
                </p>
              </div>
              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">Dziewczyny</div>
                <p class="text-[#f5ecdc]/90 leading-relaxed">
                  Dziewczyny pewnie pozytywnie zaskoczą.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- SLAJD 4: INTEGRACJA & KONTAKT NA MIEJSCU -->
        <section
          id="slide-3"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">04 / Integracja & kontakt</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Poznajmy się nawzajem
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Zachęcam do zapoznawania się z innymi — nie zamykajmy się na własne grupki. Mam nadzieję, że dzięki Sylwestrowi uda się może jakąś nową parkę stworzyć.
            </p>
            <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4 text-sm text-[#f5ecdc]/90 leading-relaxed space-y-2">
              <p>
                Są osoby, które mnie nie znają, więc jestem otwarty i również głośny. W razie jakichkolwiek problemów śmiało do mnie podbijać — jednakże jak są to jakieś pierdoły, to spróbujmy rozwiązać to we własnym gronie. Też chciałbym się na Sylwku pobawić.
              </p>
              <p>
                Równie dobrze jakieś problemy można zgłaszać do mojej dziewczyny — <strong>{{ config.coHostName }}</strong>.
              </p>
            </div>
          </div>
        </section>

        <!-- SLAJD 5: PIZZA CAPRI & EXCEL -->
        <section
          id="slide-4"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">05 / Pizza & wspólny Excel</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Pizza {{ config.pizzeriaName }} · {{ config.discountPercent }}% rabatu · dowóz {{ config.deliveryDeadline }}
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Stworzymy jeszcze Excela, w którym każdy wpisze sobie ilość i jaką pizzę będzie chciał zamówić. Przed zamówieniem zbiorę kasę, a w momencie odbioru rozdam zgodnie z Excelem. Pizza to <strong>{{ config.pizzeriaName }}</strong>, bo mogą przywieść <strong>{{ config.deliveryDeadline }}</strong> i dogadałem się na <strong>{{ config.discountPercent }}% rabatu</strong> na całość zamówienia.
            </p>
            <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4 text-sm text-[#f5ecdc]/90 leading-relaxed space-y-2">
              <p>
                Wiem, że <strong>22 grudnia</strong> to mało czasu, przez kolejne 4 dni (23–26 grudnia) pizzeria nie pracuje, więc <strong>z rana tego 27 grudnia postaram się zamówić</strong> (27. też jest szansa, bo wysyp zamówień zaczyna się właśnie od 27.).
              </p>
              <p>
                Jak ktoś ma inne propozycje pizzerii, może ma jakieś specjalne zniżki — zapraszam na priv.
              </p>
            </div>

            <div class="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                (click)="openPizzaExcel()"
                class="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d88928] hover:bg-[#e69a38] text-[#140f0c] font-bold text-sm transition"
              >
                Otwórz Excela z pizzą
              </button>
              <button
                type="button"
                (click)="showInfo('Napisz na priv z propozycją innej pizzerii lub zniżką.')"
                class="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#231812] hover:bg-[#2f2119] text-[#f5ecdc] font-semibold text-sm border border-[#d88928]/35 transition"
              >
                Mam inną pizzerię / zniżkę (priv)
              </button>
            </div>
          </div>
        </section>

        <!-- SLAJD 6: PRZEKĄSKI & JEDZENIE -->
        <section
          id="slide-5"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">06 / Przekąski & jedzenie</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Chipsy, przekąski i żarcie we własnym zakresie
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Chipsy, przekąski, żarcie — we własnym zakresie, ciężko oszacować, więc co kto ma ochotę, niech przyniesie.
            </p>
            <p class="text-sm sm:text-base text-[#f5ecdc]/85 leading-relaxed">
              Jak ma ktoś ochotę we własnym zakresie zrobić jakieś przekąski czy sałatki, to wiadomo — zachęcam, ale oczywiście zgaduję, że większości się nie będzie chciało, więc kwestia we własnym zakresie.
            </p>
          </div>
        </section>

        <!-- SLAJD 7: ALKOHOL (JIM BEAM) & NACZYNIA -->
        <section
          id="slide-6"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[#d88928]">07 / Alkohol & naczynia</span>
              <span class="rounded bg-[#b3262d] px-2.5 py-0.5 text-[11px] font-bold text-[#f5ecdc]">
                {{ config.sponsorName }}
              </span>
            </div>

            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Alkohol we własnym zakresie + kubki i sztućce ode mnie
            </h2>

            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Tak samo alkohol — jest niestety tylko jedna lodówka, więc pewnie cała się szybko zapełni. Wszystko we własnym zakresie. Zdajemy sobie sprawę, że flaszki będą się powtarzać, więc starajmy się zrobić tak, aby ktoś komuś nie wypił innej flaszki — w razie czego można podpisać markerem (wezmę mazak).
            </p>

            <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4 text-sm text-[#f5ecdc]/90 leading-relaxed">
              <div class="font-bold text-[#e6b35a] mb-1">Kubeczki, talerzyki i sztućce</div>
              <p>
                Kubki, sztućce i talerzyki plastikowe wezmę dla każdego — kubeczek będzie można podpisać markerem.
              </p>
            </div>

            <div class="text-xs font-semibold text-[#e6b35a]">
              {{ config.sponsorSlogan }}
            </div>
          </div>
        </section>

        <!-- SLAJD 8: MUZYKA, DJ KONRAD KALITA & OTWARTA KONSOLA -->
        <section
          id="slide-7"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">08 / Muzyka & DJ</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              DJ {{ config.djName }} i propozycje muzyczne
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Jeżeli się uda, to możliwie że DJ będzie <strong>{{ config.djName }}</strong> — weźmie sprzęt, możliwe że pogra jakąś godzinkę, więc propozycje muzyczne śmiało do mnie albo do Kondzia.
            </p>
            <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4 text-sm text-[#f5ecdc]/90 leading-relaxed">
              <div class="font-bold text-[#e6b35a] mb-1">Chcesz czasem porobić za DJ-a?</div>
              <p>
                Jak ktoś ma ochotę robić czasami za DJ-a, to śmiało pisać do mnie lub dogadać się z Kondziem.
              </p>
            </div>
          </div>
        </section>

        <!-- SLAJD 9: ZASADY LOKALU, TOALETY & WYJŚCIA NA FAJKĘ -->
        <section
          id="slide-8"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/30 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">09 / Zasady w lokalu i na zewnątrz</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Szanujemy świeżo wyremontowany lokal i sąsiadów
            </h2>

            <div class="space-y-3 text-sm text-[#f5ecdc]/90 leading-relaxed">
              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">Sprzątanie, remont i toalety</div>
                <p>
                  Sprzątanie jest w cenie, więc się tym nie przejmujemy. Jednakże unikałbym rzygania, bo jest to nowo remontowany lokal — tak zapewniają, że kilka tygodni temu coś tam działali. Są <strong>2 toalety</strong>, więc nie jest to duża liczba na tyle osób.
                </p>
              </div>

              <div class="rounded-xl bg-[#140f0c] border border-[#d88928]/25 p-4">
                <div class="font-bold text-[#e6b35a] mb-1">W środku głośno, na zewnątrz na fajce cicho</div>
                <p>
                  Jak ktoś wyjdzie na zewnątrz na fajkę, to proszę zachowywać się cicho albo też przejść się te 100–200 m, bo właściciel wskazywał, że mogą być skargi od osób — natomiast lokal w środku jest wyciszany i można się drzeć.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- SLAJD 10: TERMIN DECYZJI (27 GRUDNIA) & ROZLICZENIE KOSZTÓW LOKALU -->
        <section
          id="slide-9"
          class="snap-start min-h-[calc(100svh-9.7rem)] flex items-center px-4 py-6"
        >
          <div class="mx-auto w-full max-w-3xl rounded-2xl border border-[#d88928]/35 bg-[#1a130e] p-5 sm:p-8 shadow-xl space-y-4">
            <div class="text-xs font-bold uppercase tracking-wider text-[#d88928]">10 / Termin decyzji & koszty lokalu</div>
            <h2 class="text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
              Domykamy listę gości: {{ config.decisionDeadline }}
            </h2>

            <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
              Chciałbym domykać liczbę gości, więc docelowy termin na zmianę decyzji to <strong>{{ config.decisionDeadline }}</strong>.
            </p>

            <div class="rounded-xl bg-[#f5ecdc] text-[#140f0c] border border-[#d88928] p-4 text-sm leading-relaxed">
              <div class="font-bold uppercase tracking-wider text-xs text-[#b3262d] mb-1">
                Rozliczenie kosztów lokalu
              </div>
              @if (config.venueCostUpdate) {
                <p class="font-semibold text-base">
                  Aktualizacja kosztów lokalu: {{ config.venueCostUpdate }}
                </p>
              } @else {
                <p>
                  Po <strong>27 grudnia</strong>, jak będę miał pełną liczbę gości, przeliczę koszta i wrzucę update, ile wyszedł lokal.
                </p>
              }
            </div>

            <div class="pt-2 border-t border-[#d88928]/20 flex flex-wrap items-center justify-between gap-3 text-xs text-[#f5ecdc]/75">
              <span>{{ config.sponsorSlogan }}</span>
              <button
                type="button"
                (click)="shareLink()"
                class="min-h-[44px] px-4 rounded-xl bg-[#d88928] hover:bg-[#e69a38] text-[#140f0c] font-bold text-sm transition"
              >
                Udostępnij link
              </button>
            </div>
          </div>
        </section>
      </main>

      <!-- Dolny pasek nawigacji z uwzględnieniem Safe Area (iPhone Home Indicator) -->
      <nav
        class="fixed bottom-0 inset-x-0 z-40 border-t border-[#d88928]/25 bg-[#140f0c]/95 backdrop-blur-md"
        [style.padding-bottom]="'env(safe-area-inset-bottom, 0px)'"
      >
        <div class="mx-auto flex max-w-4xl items-center justify-between px-4 py-2 gap-2">
          <button
            type="button"
            (click)="prevSlide()"
            [disabled]="activeSlide() === 0"
            class="min-h-[44px] px-4 rounded-xl bg-[#231812] disabled:opacity-40 text-sm font-semibold text-[#f5ecdc] border border-[#d88928]/30"
          >
            ← Poprzedni
          </button>

          <div class="flex items-center gap-1.5 overflow-x-auto py-1">
            @for (s of slides; track s.id; let idx = $index) {
              <button
                type="button"
                (click)="goToSlide(idx)"
                [attr.aria-label]="'Slajd ' + (idx + 1)"
                class="h-2.5 rounded-full transition-all"
                [class]="activeSlide() === idx ? 'w-6 bg-[#d88928]' : 'w-2.5 bg-[#f5ecdc]/25'"
              ></button>
            }
          </div>

          <button
            type="button"
            (click)="nextSlide()"
            [disabled]="activeSlide() === slides.length - 1"
            class="min-h-[44px] px-4 rounded-xl bg-[#d88928] disabled:opacity-40 text-sm font-bold text-[#140f0c]"
          >
            Następny →
          </button>
        </div>
      </nav>
    </div>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  readonly config = PARTY_CONFIG;

  readonly slides: SlideMeta[] = [
    { id: 'slide-0', num: '01', title: 'Start & odliczanie', shortLabel: 'Start & odliczanie' },
    { id: 'slide-1', num: '02', title: 'Lokal & wejście -1', shortLabel: 'Lokal & wejście -1' },
    { id: 'slide-2', num: '03', title: 'Dresscode', shortLabel: 'Dresscode' },
    { id: 'slide-3', num: '04', title: 'Integracja & kontakt', shortLabel: 'Integracja & kontakt' },
    { id: 'slide-4', num: '05', title: 'Pizza Capri & Excel', shortLabel: 'Pizza Capri & Excel' },
    { id: 'slide-5', num: '06', title: 'Przekąski & jedzenie', shortLabel: 'Przekąski & jedzenie' },
    { id: 'slide-6', num: '07', title: 'Alkohol & naczynia', shortLabel: 'Alkohol & naczynia' },
    { id: 'slide-7', num: '08', title: 'Muzyka & DJ', shortLabel: 'Muzyka & DJ' },
    { id: 'slide-8', num: '09', title: 'Zasady lokalu & fajka', shortLabel: 'Zasady lokalu & fajka' },
    { id: 'slide-9', num: '10', title: 'Termin & koszty lokalu', shortLabel: 'Termin & koszty lokalu' }
  ];

  readonly activeSlide = signal(0);
  readonly tocOpen = signal(false);
  readonly toastMessage = signal<string | null>(null);
  readonly countdown = signal({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false
  });

  private timerId: number | null = null;
  private toastTimeoutId: number | null = null;
  private touchStartX = 0;
  private touchStartY = 0;

  ngOnInit(): void {
    this.updateCountdown();
    this.timerId = window.setInterval(() => this.updateCountdown(), 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
    }
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
  }

  private updateCountdown(): void {
    const target = new Date(this.config.targetIso).getTime();
    const diff = target - Date.now();
    if (diff <= 0) {
      this.countdown.set({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    this.countdown.set({ days, hours, minutes, seconds, expired: false });
  }

  pad2(n: number): string {
    return n < 10 ? `0${n}` : `${n}`;
  }

  toggleToc(): void {
    this.tocOpen.update((v) => !v);
  }

  goToSlide(index: number): void {
    const clamped = Math.max(0, Math.min(this.slides.length - 1, index));
    this.activeSlide.set(clamped);
    const el = document.getElementById(this.slides[clamped].id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  nextSlide(): void {
    this.goToSlide(this.activeSlide() + 1);
  }

  prevSlide(): void {
    this.goToSlide(this.activeSlide() - 1);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.nextSlide();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.prevSlide();
    } else if (event.key === 'Escape') {
      this.tocOpen.set(false);
    }
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return;
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - this.touchStartX;
    const dy = event.changedTouches[0].clientY - this.touchStartY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0) {
        this.nextSlide();
      } else {
        this.prevSlide();
      }
    }
  }

  openPizzaExcel(): void {
    if (this.config.pizzaExcelUrl) {
      window.open(this.config.pizzaExcelUrl, '_blank', 'noopener,noreferrer');
    } else {
      this.showInfo('Link do Excela z pizzą wrzucę wkrótce — zamówienie składam z rana 27 grudnia.');
    }
  }

  copyText(value: string, label: string): void {
    navigator.clipboard?.writeText(value).then(
      () => this.showInfo(label),
      () => this.showInfo(`${label}: ${value}`)
    );
  }

  shareLink(): void {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: `Sylwester 2026/2027 — ${this.config.venueName}`,
        text: `Info o Sylwestrze w lokalu ${this.config.venueName} (${this.config.address}), start ${this.config.startWindow}.`,
        url
      }).catch(() => {});
    } else {
      this.copyText(url, 'Skopiowano link do strony');
    }
  }

  showInfo(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = window.setTimeout(() => {
      this.toastMessage.set(null);
    }, 3200);
  }
}
