import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';

/**
 * ============================================================================
 * KONFIGURACJA IMPREZY (DO SZYBKIEJ EDYCJI PRZEZ ORGANIZATORA)
 * Wklej tutaj link do Excela z pizzą, kod do drzwi w Sylwestra, Wi-Fi
 * albo gotową kwotę składki za lokal po zamknięciu listy gości 27 grudnia.
 * ============================================================================
 */
export const PARTY_CONFIG = {
  venueName: 'MEMORIES',
  venueAddress: 'ul. Józefa Dietla 46a, Kraków',

  // Daty i etykiety godzinowe (strefa czasowa +01:00 CET)
  partyStartIso: '2026-12-31T19:00:00+01:00',
  partyStartLabel: '19:00 – 19:30',
  venuePickupLabel: 'ok. 15:00',
  midnightIso: '2027-01-01T00:00:00+01:00',

  // Link do arkusza Google Sheets / Excela z pizzą (gdy puste '', wyświetla toast)
  pizzaExcelUrl: '',

  // Linki kontaktowe (gdy puste '', wyświetla przyjazny toast z prośbą o priv)
  organizerContactUrl: '',
  kingaContactUrl: '',
  djContactUrl: '',

  // Kod do drzwi: gdy puste '', pokazuje: „Kod do wejścia podam w dniu imprezy.”
  doorCode: '',

  // Wi-Fi na poziomie -1: gdy puste '', informuje że dane będą dostępne na miejscu
  wifiSsid: '',
  wifiPassword: '',

  // NOWE POLE: Koszt lokalu na osobę po zamknięciu listy 27 grudnia (np. '85 zł / os.')
  // Gdy puste '', wyświetla komunikat o przeliczeniu kosztów po 27 grudnia.
  venueCostUpdate: '',

  // Bezpośrednie linki do nawigacji
  appleMapsUrl: 'https://maps.apple.com/?q=J%C3%B3zefa+Dietla+46a,+Krak%C3%B3w',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=J%C3%B3zefa+Dietla+46a,+Krak%C3%B3w',
};

type CountdownMode = 'partyStart' | 'midnight';

interface SlideMeta {
  id: string;
  num: string;
  shortTitle: string;
  subtitle: string;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,700;1,9..144,500&family=Oswald:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap&subset=latin-ext');

    :host {
      display: block;
      width: 100%;
      min-height: 100svh;
      min-height: 100dvh;
      background-color: #140f0c;
      color: #f5ecdc;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      -webkit-tap-highlight-color: transparent;
      -webkit-text-size-adjust: 100%;
      touch-action: manipulation;
    }

    .font-serif-display {
      font-family: 'Fraunces', Georgia, serif;
    }

    .font-bourbon {
      font-family: 'Oswald', 'Arial Narrow', sans-serif;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    /* Kontener 10 slajdów zoptymalizowany pod iOS Safari oraz przeglądarki Messenger/WhatsApp/IG */
    .slides-viewport {
      height: 100dvh;
      width: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior-y: contain;
      scroll-behavior: smooth;
      scroll-snap-type: y proximity;
      scrollbar-width: none;
    }

    @media (min-width: 1024px) and (min-height: 780px) {
      .slides-viewport {
        scroll-snap-type: y mandatory;
      }
    }

    .slides-viewport::-webkit-scrollbar {
      display: none;
    }

    /* Pojedynczy slajd: nigdy nie ucina treści na mniejszych ekranach iPhone'ów */
    .slide-section {
      min-height: 100svh;
      min-height: 100dvh;
      height: auto;
      width: 100%;
      scroll-snap-align: start;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding-top: calc(5.2rem + env(safe-area-inset-top, 0px));
      padding-bottom: calc(6.7rem + env(safe-area-inset-bottom, 0px));
    }

    /* Strefy bezpieczne iOS (Dynamic Island / Notch / Home Indicator) */
    .ios-top-bar {
      padding-top: calc(0.75rem + env(safe-area-inset-top, 0px));
    }

    .ios-progress-top {
      top: env(safe-area-inset-top, 0px);
    }

    .ios-bottom-nav {
      bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    }

    .ios-toast-pos {
      bottom: calc(84px + env(safe-area-inset-bottom, 0px));
    }

    .ios-sheet-padding {
      padding-bottom: calc(1.4rem + env(safe-area-inset-bottom, 0px));
    }

    /* Karty w klimacie wypalanego dębu i etykiety bourbonu Jim Beam */
    .bourbon-card {
      position: relative;
      background: linear-gradient(180deg, rgba(35, 26, 20, 0.95) 0%, rgba(24, 18, 14, 0.98) 100%);
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);
      border: 1px solid rgba(216, 137, 40, 0.35);
      box-shadow:
        0 20px 48px rgba(0, 0, 0, 0.58),
        inset 0 0 0 4px rgba(20, 15, 12, 0.58),
        inset 0 0 0 5px rgba(240, 179, 84, 0.14);
    }

    .bourbon-card-crimson {
      position: relative;
      background: linear-gradient(180deg, rgba(48, 23, 21, 0.95) 0%, rgba(28, 19, 15, 0.98) 100%);
      border: 1px solid rgba(179, 38, 45, 0.56);
      box-shadow:
        0 20px 48px rgba(0, 0, 0, 0.56),
        inset 0 0 0 4px rgba(20, 15, 12, 0.52),
        inset 0 0 0 5px rgba(216, 137, 40, 0.16);
    }

    /* Pergaminowa etykieta Jim Beam */
    .parchment-label {
      background: linear-gradient(180deg, #f5ecdc 0%, #eadac0 100%);
      color: #1c1410;
      border: 1px solid #c99c52;
      box-shadow:
        0 12px 30px rgba(0, 0, 0, 0.36),
        inset 0 0 0 3px #f5ecdc,
        inset 0 0 0 4px rgba(179, 38, 45, 0.42);
    }

    /* Lakowa czerwona pieczęć Jim Beam */
    .wax-seal {
      background: linear-gradient(135deg, #c62c34 0%, #991d23 100%);
      color: #f5ecdc;
      border: 1px solid rgba(240, 179, 84, 0.5);
      box-shadow: 0 6px 18px rgba(179, 38, 45, 0.36);
    }

    .oak-pill {
      background: rgba(28, 20, 16, 0.93);
      -webkit-backdrop-filter: blur(12px);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(216, 137, 40, 0.32);
    }

    .inner-oak-box {
      background: rgba(20, 15, 12, 0.75);
      border: 1px solid rgba(240, 179, 84, 0.18);
    }

    /* Przyciski pod iPhone'a: min 44x44px i font-size >= 16px (brak niechcianego auto-zoomu Safari) */
    .touch-btn {
      min-height: 48px;
      min-width: 44px;
      font-size: 16px;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .touch-nav-btn {
      min-height: 44px;
      min-width: 44px;
      font-size: 16px;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .btn-bourbon {
      background: linear-gradient(135deg, #f6dda4 0%, #f0b354 52%, #d88928 100%);
      color: #1c1410;
      box-shadow: 0 8px 24px rgba(216, 137, 40, 0.25);
    }

    .btn-bourbon:active {
      transform: scale(0.985);
    }

    .btn-outline-oak {
      background: rgba(245, 236, 220, 0.05);
      border: 1px solid rgba(240, 179, 84, 0.32);
      color: #f5ecdc;
    }

    .btn-outline-oak:hover {
      background: rgba(245, 236, 220, 0.1);
    }

    .btn-outline-oak:active {
      transform: scale(0.985);
    }

    @keyframes sparkTwinkle {
      0%, 100% {
        opacity: 0.25;
        transform: scale(0.92);
      }
      50% {
        opacity: 0.85;
        transform: scale(1.06);
      }
    }

    .sparkle-slow {
      animation: sparkTwinkle 5.4s ease-in-out infinite;
    }

    .sparkle-delayed {
      animation: sparkTwinkle 6.4s ease-in-out infinite 2.1s;
    }
  `,
  template: `
    <!-- TŁO: WYPALANY DĄB, ZŁOTO ZIMNYCH OGNI I SYLWETKA NOCNEGO KRAKOWA -->
    <div class="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#140f0c]">
      <div
        class="absolute -top-36 left-1/2 -translate-x-1/2 w-[46rem] h-[27rem] rounded-full opacity-25 blur-[130px]"
        style="background: radial-gradient(circle, #d88928 0%, #b3262d 50%, transparent 76%);"
      ></div>
      <div
        class="absolute bottom-0 left-0 right-0 h-72 opacity-50"
        style="background: linear-gradient(to top, #1c1410 0%, transparent 100%);"
      ></div>

      <!-- Delikatne iskierki zimnych ogni -->
      <svg class="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <g
          class="sparkle-slow"
          style="transform-origin: 85% 15%;"
          stroke="#f0b354"
          stroke-width="1.1"
          stroke-linecap="round"
        >
          <line x1="85%" y1="11.5%" x2="85%" y2="9%" />
          <line x1="85%" y1="18.5%" x2="85%" y2="21%" />
          <line x1="82.5%" y1="15%" x2="80.5%" y2="15%" />
          <line x1="87.5%" y1="15%" x2="89.5%" y2="15%" />
          <line x1="83.2%" y1="12.8%" x2="81.8%" y2="11.2%" />
          <line x1="86.8%" y1="17.2%" x2="88.2%" y2="18.8%" />
          <line x1="86.8%" y1="12.8%" x2="88.2%" y2="11.2%" />
          <line x1="83.2%" y1="17.2%" x2="81.8%" y2="18.8%" />
          <circle cx="85%" cy="15%" r="1.8" fill="#f5ecdc" stroke="none" />
        </g>

        <g
          class="sparkle-delayed"
          style="transform-origin: 14% 20%;"
          stroke="#d88928"
          stroke-width="1.1"
          stroke-linecap="round"
        >
          <line x1="14%" y1="17.5%" x2="14%" y2="15.5%" />
          <line x1="14%" y1="22.5%" x2="14%" y2="24.5%" />
          <line x1="12%" y1="20%" x2="10.2%" y2="20%" />
          <line x1="16%" y1="20%" x2="17.8%" y2="20%" />
          <line x1="12.6%" y1="18.4%" x2="11.4%" y2="17%" />
          <line x1="15.4%" y1="21.6%" x2="16.6%" y2="23%" />
          <line x1="15.4%" y1="18.4%" x2="16.6%" y2="17%" />
          <line x1="12.6%" y1="21.6%" x2="11.4%" y2="23%" />
          <circle cx="14%" cy="20%" r="1.5" fill="#f0b354" stroke="none" />
        </g>

        <circle cx="28%" cy="12%" r="1.3" fill="#f0b354" opacity="0.35" />
        <circle cx="67%" cy="11%" r="1.5" fill="#d88928" opacity="0.32" />
        <circle cx="76%" cy="28%" r="1.2" fill="#f0b354" opacity="0.35" />
        <circle cx="18%" cy="35%" r="1.2" fill="#f5ecdc" opacity="0.25" />
      </svg>

      <!-- Ręcznie zaprojektowana panorama nocnego Krakowa (kamienice Dietla, Wawel, Mariacki) -->
      <svg
        class="absolute bottom-0 left-0 w-full h-28 sm:h-36 md:h-44 opacity-90"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <!-- Drugi plan: baszty Wawelu i dwie wieże Kościoła Mariackiego -->
        <path
          fill="#1c1410"
          d="M0,220 L0,158 L60,158 L78,125 L94,158 L138,158 L152,110 L170,94 L188,110 L188,152 L250,152 L270,132 L292,152 L365,152 L365,118 L377,74 L389,118 L402,118 L416,44 L430,118 L442,118 L442,160 L540,160 L540,145 L630,145 L630,164 L1440,164 L1440,220 Z"
        />
        <circle cx="416" cy="40" r="2.8" fill="#f0b354" opacity="0.85" />

        <!-- Pierwszy plan: krakowskie kamienice wzdłuż ul. Józefa Dietla -->
        <path
          fill="#110c09"
          d="M0,220 L0,176 L115,176 L115,154 L235,154 L235,172 L355,172 L355,162 L495,162 L495,174 L635,174 L635,152 L775,152 L775,170 L920,170 L920,150 L1065,150 L1065,168 L1215,168 L1215,154 L1355,154 L1355,172 L1440,172 L1440,220 Z"
        />

        <!-- Ciepłe, oświetlone okna kamienic -->
        <g fill="#f0b354" opacity="0.54">
          <rect x="138" y="166" width="7" height="11" rx="1" />
          <rect x="154" y="166" width="7" height="11" rx="1" />
          <rect x="188" y="166" width="7" height="11" rx="1" />
          <rect x="386" y="174" width="7" height="10" rx="1" />
          <rect x="404" y="174" width="7" height="10" rx="1" />
          <rect x="662" y="164" width="8" height="12" rx="1" />
          <rect x="680" y="164" width="8" height="12" rx="1" />
          <rect x="716" y="164" width="8" height="12" rx="1" />
          <rect x="950" y="162" width="8" height="12" rx="1" />
          <rect x="970" y="162" width="8" height="12" rx="1" />
          <rect x="1008" y="162" width="8" height="12" rx="1" />
          <rect x="1245" y="166" width="7" height="11" rx="1" />
          <rect x="1264" y="166" width="7" height="11" rx="1" />
        </g>
        <g fill="#d88928" opacity="0.45">
          <rect x="154" y="184" width="7" height="11" rx="1" />
          <rect x="680" y="183" width="8" height="12" rx="1" />
          <rect x="990" y="182" width="8" height="12" rx="1" />
          <rect x="1284" y="166" width="7" height="11" rx="1" />
        </g>
      </svg>
    </div>

    <!-- PASEK POSTĘPU SLAJDÓW POD SAFE-AREA TOP -->
    <div class="fixed left-0 right-0 h-[3px] bg-[#d88928]/15 z-40 pointer-events-none ios-progress-top">
      <div
        class="h-full bg-gradient-to-r from-[#b3262d] via-[#d88928] to-[#f0b354] transition-all duration-300"
        [style.width.%]="progressPercentage()"
      ></div>
    </div>

    <!-- GÓRNY KOMPAKTOWY PASEK Z PIECZĘCIĄ JIM BEAM & PRZYCISKIEM SPISU -->
    <header
      class="fixed top-0 left-0 right-0 z-30 px-3.5 sm:px-8 pb-2 flex items-center justify-between gap-2 pointer-events-none ios-top-bar"
    >
      <div class="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          (click)="goToSlide(0)"
          class="touch-nav-btn oak-pill px-3.5 py-1.5 rounded-full flex items-center gap-2.5 hover:border-[#f0b354]/60 active:scale-95 transition cursor-pointer"
        >
          <svg class="w-6 h-6 shrink-0" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
            <circle cx="16" cy="16" r="14" fill="#b3262d" stroke="#f0b354" stroke-width="1.5" />
            <circle
              cx="16"
              cy="16"
              r="10.5"
              fill="none"
              stroke="#f5ecdc"
              stroke-width="0.7"
              stroke-dasharray="2 1.5"
            />
            <text
              x="16"
              y="19.5"
              text-anchor="middle"
              fill="#f5ecdc"
              font-family="Oswald, sans-serif"
              font-size="9.5"
              font-weight="700"
            >
              JB
            </text>
          </svg>
          <div class="text-left leading-tight">
            <span class="block font-bourbon text-xs sm:text-sm font-bold tracking-wider text-[#f5ecdc]">
              SYLWESTER ’26 • <span class="text-[#f0b354]">MEMORIES</span>
            </span>
            <span class="hidden sm:block font-bourbon text-[10px] text-[#d88928]">
              Sponsor Imprezy • Jim Beam
            </span>
          </div>
        </button>
      </div>

      <div class="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          (click)="toggleSlideMenu()"
          aria-label="Otwórz spis sekcji"
          class="touch-nav-btn oak-pill px-3 sm:px-3.5 rounded-full flex items-center gap-1.5 text-[#f5ecdc] hover:border-[#f0b354]/60 active:scale-95 transition cursor-pointer"
        >
          <svg
            class="w-4 h-4 text-[#f0b354]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          <span class="text-sm font-semibold">Spis</span>
          <span class="font-bourbon text-sm text-[#f0b354] font-bold">
            {{ activeSlide() + 1 }}/{{ slides.length }}
          </span>
        </button>

        <button
          type="button"
          (click)="shareInvite()"
          aria-label="Udostępnij zaproszenie"
          class="touch-nav-btn oak-pill px-3 sm:px-3.5 rounded-full flex items-center justify-center gap-1.5 text-[#f0b354] hover:border-[#f0b354]/60 active:scale-95 transition cursor-pointer"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v13"
            />
          </svg>
          <span class="hidden md:inline text-sm font-semibold">Udostępnij</span>
        </button>
      </div>
    </header>

    <!-- BOCZNE KROPKI NAWIGACYJNE NA DESKTOPIE -->
    <nav
      aria-label="Nawigacja po slajdach"
      class="hidden lg:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-1.5 items-end"
    >
      @for (s of slides; track s.id; let idx = $index) {
        <button
          type="button"
          (click)="goToSlide(idx)"
          class="group flex items-center gap-3 py-1 px-2 rounded-full transition cursor-pointer"
        >
          <span
            class="text-xs font-medium px-3 py-1 rounded-full transition-all duration-200"
            [class]="
              activeSlide() === idx
                ? 'bg-[#b3262d]/95 text-[#f5ecdc] border border-[#f0b354]/50 opacity-100 shadow-md'
                : 'bg-[#1c1410]/95 text-[#f5ecdc]/85 border border-[#d88928]/20 opacity-0 group-hover:opacity-100'
            "
          >
            {{ s.num }} · {{ s.shortTitle }}
          </span>
          <span
            class="block rounded-full transition-all duration-300"
            [class]="
              activeSlide() === idx
                ? 'w-3 h-3 bg-[#f0b354] ring-4 ring-[#b3262d]/40'
                : 'w-2 h-2 bg-[#f5ecdc]/35 group-hover:bg-[#f0b354]'
            "
          ></span>
        </button>
      }
    </nav>

    <!-- WYSUWANY DOLNY PANEL "SPIS SEKCJI" W STYLU iOS BOTTOM SHEET -->
    @if (slideMenuOpen()) {
      <div
        class="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-sm"
        (click)="closeSlideMenu()"
      >
        <div
          class="w-full max-w-lg mx-auto bourbon-card rounded-t-3xl p-5 ios-sheet-padding max-h-[84dvh] overflow-y-auto"
          (click)="$event.stopPropagation()"
        >
          <div class="w-11 h-1.5 rounded-full bg-[#f5ecdc]/30 mx-auto mb-4"></div>

          <div class="flex items-center justify-between mb-4">
            <div>
              <p class="font-bourbon text-xs text-[#d88928]">Szybka nawigacja</p>
              <h3 class="font-serif-display text-xl font-bold text-[#f5ecdc]">
                Spis sekcji (1–{{ slides.length }})
              </h3>
            </div>
            <button
              type="button"
              (click)="closeSlideMenu()"
              aria-label="Zamknij spis sekcji"
              class="touch-nav-btn rounded-xl bg-[#f5ecdc]/10 text-[#f0b354] px-4 font-semibold cursor-pointer"
            >
              Zamknij
            </button>
          </div>

          <div class="grid grid-cols-1 gap-2">
            @for (s of slides; track s.id; let idx = $index) {
              <button
                type="button"
                (click)="selectSlideFromMenu(idx)"
                class="touch-btn w-full px-3.5 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 transition cursor-pointer"
                [class]="
                  activeSlide() === idx
                    ? 'bg-[#b3262d]/35 border border-[#f0b354]/55 text-[#f5ecdc]'
                    : 'inner-oak-box text-[#f5ecdc]/90 hover:border-[#d88928]/45'
                "
              >
                <div class="flex items-center gap-3 min-w-0">
                  <span
                    class="font-bourbon text-sm px-2.5 py-1 rounded-lg shrink-0"
                    [class]="
                      activeSlide() === idx
                        ? 'bg-[#f0b354] text-[#1c1410] font-bold'
                        : 'bg-[#f5ecdc]/10 text-[#f0b354]'
                    "
                  >
                    {{ s.num }}
                  </span>
                  <div class="min-w-0">
                    <div class="font-semibold text-base truncate">{{ s.shortTitle }}</div>
                    <div class="text-xs text-[#f5ecdc]/75 truncate">{{ s.subtitle }}</div>
                  </div>
                </div>
                <span class="text-[#f0b354] text-base shrink-0">→</span>
              </button>
            }
          </div>
        </div>
      </div>
    }

    <!-- POWIADOMIENIE TOAST NAD DOLNYM PASKIEM NAWIGACJI -->
    @if (toastMessage()) {
      <div
        role="status"
        aria-live="polite"
        class="fixed left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:max-w-md z-50 ios-toast-pos"
      >
        <div
          class="bourbon-card border-[#f0b354]/60 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3"
        >
          <p class="text-sm sm:text-base text-[#f5ecdc] leading-snug">
            {{ toastMessage() }}
          </p>
          <button
            type="button"
            (click)="closeToast()"
            aria-label="Zamknij komunikat"
            class="touch-nav-btn shrink-0 rounded-xl bg-[#f5ecdc]/10 text-[#f0b354] hover:bg-[#f5ecdc]/15 flex items-center justify-center font-semibold cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>
    }

    <!-- DOLNY PASEK NAWIGACJI POD KCIUK (WSTECZ / SPIS X/10 / DALEJ) -->
    <div
      class="fixed left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 ios-bottom-nav flex justify-center pointer-events-none"
    >
      <div
        class="pointer-events-auto w-full max-w-md sm:w-auto oak-pill rounded-full p-1.5 flex items-center justify-between gap-1.5 sm:gap-2.5 shadow-2xl"
      >
        <button
          type="button"
          (click)="prevSlide()"
          [disabled]="activeSlide() === 0"
          class="touch-nav-btn px-3.5 sm:px-4 rounded-full font-medium text-[#f5ecdc] hover:bg-[#f5ecdc]/10 disabled:opacity-30 disabled:pointer-events-none transition flex items-center justify-center gap-1 cursor-pointer"
        >
          <span>←</span>
          <span class="text-sm sm:text-base">Wstecz</span>
        </button>

        <button
          type="button"
          (click)="toggleSlideMenu()"
          class="touch-nav-btn px-3.5 rounded-full bg-[#f5ecdc]/5 border border-[#d88928]/35 font-semibold text-[#f0b354] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span class="text-sm truncate max-w-[145px] sm:max-w-[195px]">
            Spis ({{ activeSlide() + 1 }}/{{ slides.length }})
          </span>
          <span class="text-xs">▾</span>
        </button>

        <button
          type="button"
          (click)="nextSlide()"
          [disabled]="activeSlide() === slides.length - 1"
          class="touch-nav-btn px-4 sm:px-5 rounded-full font-bold btn-bourbon disabled:opacity-30 disabled:pointer-events-none transition flex items-center justify-center gap-1 cursor-pointer"
        >
          <span class="text-sm sm:text-base">
            {{ activeSlide() === slides.length - 1 ? 'Koniec' : 'Dalej' }}
          </span>
          <span>→</span>
        </button>
      </div>
    </div>

    <!-- ===================================================================== -->
    <!-- GŁÓWNY KONTENER 10 SLAJDÓW INFORMACYJNYCH                             -->
    <!-- ===================================================================== -->
    <main
      #slidesViewport
      (scroll)="onViewportScroll()"
      (touchstart)="onTouchStart($event)"
      (touchend)="onTouchEnd($event)"
      class="slides-viewport relative z-10"
    >
      <!-- =================================================================== -->
      <!-- 01 / START & ODLICZNIK (SYLWESTER 2026/2027 • KRAKÓW)               -->
      <!-- =================================================================== -->
      <section id="slide-0" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-3xl mx-auto">
          <div class="bourbon-card rounded-3xl p-5 sm:p-8 text-center relative overflow-hidden">
            <!-- Pieczęć Sponsora Imprezy: Jim Beam -->
            <div class="flex flex-col items-center mb-3">
              <div class="wax-seal inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-2">
                <span class="w-2 h-2 rounded-full bg-[#f0b354]"></span>
                <span class="font-bourbon text-xs sm:text-sm font-semibold tracking-wider">
                  SPONSOR IMPREZY • JIM BEAM
                </span>
              </div>

              <p class="font-serif-display italic text-sm sm:text-base text-[#f0b354] max-w-lg">
                „Jim Beam: Bo wielkie marzenia zasługują na dobry początek.”
              </p>
            </div>

            <!-- Ręcznie zaprojektowana winieta SVG nocnego Krakowa -->
            <div class="mx-auto max-w-xs sm:max-w-sm mb-2.5">
              <svg
                viewBox="0 0 320 68"
                class="w-full h-13 sm:h-15 mx-auto"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M25,61 Q160,-8 295,61"
                  fill="none"
                  stroke="#d88928"
                  stroke-width="1"
                  stroke-dasharray="3 4"
                  opacity="0.45"
                />
                <g stroke="#f0b354" stroke-width="1.2" stroke-linecap="round">
                  <line x1="88" y1="14" x2="88" y2="22" />
                  <line x1="84" y1="18" x2="92" y2="18" />
                  <line x1="232" y1="16" x2="232" y2="24" />
                  <line x1="228" y1="20" x2="236" y2="20" />
                </g>
                <circle cx="160" cy="11" r="2.2" fill="#b3262d" />
                <path
                  fill="#1c1410"
                  stroke="#f0b354"
                  stroke-width="0.9"
                  stroke-opacity="0.55"
                  d="M35,61 L35,45 L58,45 L65,33 L72,45 L95,45 L95,35 L122,35 L122,47 L146,47 L146,29 L153,12 L160,29 L166,29 L172,19 L178,29 L178,45 L204,45 L204,33 L236,33 L236,46 L262,46 L262,37 L285,37 L285,61 Z"
                />
                <g fill="#f0b354">
                  <rect x="103" y="41" width="4" height="6" rx="0.5" />
                  <rect x="111" y="41" width="4" height="6" rx="0.5" />
                  <rect x="212" y="39" width="4" height="6" rx="0.5" />
                  <rect x="220" y="39" width="4" height="6" rx="0.5" />
                  <rect x="220" y="49" width="4" height="6" rx="0.5" fill="#d88928" />
                  <rect x="270" y="43" width="4" height="6" rx="0.5" />
                </g>
              </svg>
            </div>

            <p class="font-bourbon text-xs sm:text-sm text-[#d88928] mb-1">
              Kraków • Ekipa 21–27 lat (+/-)
            </p>

            <h1
              class="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-[#f5ecdc] leading-[1.12] mb-2"
            >
              Sylwester <span class="italic font-normal text-[#f0b354]">2026 / 2027</span>
            </h1>

            <p class="text-base sm:text-lg text-[#f0b354] font-semibold mb-4">
              Lokal <strong class="text-[#f5ecdc]">{{ config.venueName }}</strong> ·
              {{ config.venueAddress }}
            </p>

            <!-- Szybkie pigułki informacyjne -->
            <div class="flex flex-wrap items-center justify-center gap-2 mb-5">
              <span class="px-3 py-1 rounded-full inner-oak-box text-xs sm:text-sm text-[#f5ecdc]">
                🕖 Start docelowo <strong class="text-[#f0b354]">{{ config.partyStartLabel }}</strong>
              </span>
              <span class="px-3 py-1 rounded-full inner-oak-box text-xs sm:text-sm text-[#f5ecdc]">
                🔑 Odbiór lokalu <strong class="text-[#f0b354]">{{ config.venuePickupLabel }}</strong>
              </span>
              <span
                class="px-3 py-1 rounded-full bg-[#b3262d]/30 border border-[#b3262d]/60 text-xs sm:text-sm text-[#f5ecdc] font-semibold"
              >
                🗓️ Lista gości & koszta po <strong class="text-[#f0b354]">27.12</strong>
              </span>
            </div>

            <!-- Żywy odlicznik czasu z przełącznikiem -->
            <div class="inner-oak-box rounded-2xl p-3.5 sm:p-5 mb-5">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3.5">
                <button
                  type="button"
                  (click)="setCountdownMode('partyStart')"
                  class="touch-btn px-3.5 py-2.5 rounded-xl font-semibold transition cursor-pointer"
                  [class]="
                    countdownMode() === 'partyStart'
                      ? 'btn-bourbon font-bold'
                      : 'bg-[#f5ecdc]/5 text-[#f5ecdc]/75 hover:text-[#f5ecdc]'
                  "
                >
                  Do startu imprezy (31.12, 19:00)
                </button>
                <button
                  type="button"
                  (click)="setCountdownMode('midnight')"
                  class="touch-btn px-3.5 py-2.5 rounded-xl font-semibold transition cursor-pointer"
                  [class]="
                    countdownMode() === 'midnight'
                      ? 'btn-bourbon font-bold'
                      : 'bg-[#f5ecdc]/5 text-[#f5ecdc]/75 hover:text-[#f5ecdc]'
                  "
                >
                  Do północy (00:00)
                </button>
              </div>

              @if (!countdown().isExpired) {
                <div class="grid grid-cols-4 gap-2 sm:gap-3">
                  <div class="bg-[#140f0c]/95 border border-[#d88928]/30 rounded-xl py-2.5 sm:py-3 px-1">
                    <div class="font-bourbon text-2xl sm:text-4xl font-bold text-[#f0b354] tabular-nums">
                      {{ countdown().days }}
                    </div>
                    <div class="font-bourbon text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-1">
                      {{ countdown().daysLabel }}
                    </div>
                  </div>
                  <div class="bg-[#140f0c]/95 border border-[#d88928]/30 rounded-xl py-2.5 sm:py-3 px-1">
                    <div class="font-bourbon text-2xl sm:text-4xl font-bold text-[#f5ecdc] tabular-nums">
                      {{ countdown().hours }}
                    </div>
                    <div class="font-bourbon text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-1">
                      {{ countdown().hoursLabel }}
                    </div>
                  </div>
                  <div class="bg-[#140f0c]/95 border border-[#d88928]/30 rounded-xl py-2.5 sm:py-3 px-1">
                    <div class="font-bourbon text-2xl sm:text-4xl font-bold text-[#f5ecdc] tabular-nums">
                      {{ countdown().minutes }}
                    </div>
                    <div class="font-bourbon text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-1">
                      {{ countdown().minutesLabel }}
                    </div>
                  </div>
                  <div class="bg-[#140f0c]/95 border border-[#b3262d]/60 rounded-xl py-2.5 sm:py-3 px-1">
                    <div class="font-bourbon text-2xl sm:text-4xl font-bold text-[#d88928] tabular-nums">
                      {{ countdown().seconds }}
                    </div>
                    <div class="font-bourbon text-[11px] sm:text-xs text-[#f5ecdc]/75 mt-1">
                      {{ countdown().secondsLabel }}
                    </div>
                  </div>
                </div>
              } @else {
                <div class="py-4 px-4 rounded-xl bg-[#d88928]/15 border border-[#f0b354]/45">
                  <p class="font-serif-display text-lg sm:text-2xl font-bold text-[#f0b354]">
                    {{ countdown().expiredMessage }}
                  </p>
                </div>
              }
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
              <button
                type="button"
                (click)="goToSlide(1)"
                class="touch-btn sm:min-w-[235px] px-6 py-3.5 rounded-2xl font-bold btn-bourbon transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Przejdź do konkretów</span>
                <span>↓</span>
              </button>

              <button
                type="button"
                (click)="downloadIcs()"
                class="touch-btn px-5 py-3.5 rounded-2xl font-semibold btn-outline-oak transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dodaj do Kalendarza (.ics)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 02 / LOKAL & WEJŚCIE NA -1                                          -->
      <!-- =================================================================== -->
      <section id="slide-1" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              02 / 10 · Adres, kod przy drzwiach & Wi-Fi
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Lokal & wejście na poziom -1
            </h2>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            <!-- Lewa kolumna: Adres, godziny odbioru i mapy -->
            <div
              class="lg:col-span-5 bourbon-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <p class="font-bourbon text-xs text-[#f0b354] mb-1.5">
                  Kraków • Kazimierz / Stare Miasto
                </p>
                <h3 class="font-serif-display text-2xl sm:text-3xl font-bold text-[#f5ecdc]">
                  Lokal {{ config.venueName }}
                </h3>
                <p class="text-base sm:text-lg text-[#f0b354] font-medium mt-1 mb-4">
                  {{ config.venueAddress }}
                </p>

                <div class="inner-oak-box rounded-2xl p-3.5 mb-5 space-y-3">
                  <div>
                    <span class="font-serif-display text-base font-bold text-[#f0b354]">
                      Koło 15:00 — odbiór lokalu
                    </span>
                    <p class="text-sm text-[#f5ecdc]/85 leading-relaxed mt-0.5">
                      Lokal będę odbierał w Sylwestra koło <strong>15:00</strong> — jak ktoś ma
                      ochotę wpaść wcześniej i coś pomóc, to serdecznie zapraszam!
                    </p>
                  </div>
                  <div class="pt-2.5 border-t border-[#d88928]/20">
                    <span class="font-serif-display text-base font-bold text-[#d88928]">
                      {{ config.partyStartLabel }} — start imprezy
                    </span>
                    <p class="text-sm text-[#f5ecdc]/95 leading-relaxed mt-0.5">
                      Docelowo imprezę zaczynamy o <strong>{{ config.partyStartLabel }}</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <a
                  [href]="config.appleMapsUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="touch-btn w-full px-4 py-3 rounded-2xl btn-bourbon font-bold flex items-center justify-center gap-2 transition"
                >
                  <span>Apple Maps</span>
                  <span>↗</span>
                </a>

                <a
                  [href]="config.googleMapsUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="touch-btn w-full px-4 py-3 rounded-2xl btn-outline-oak font-semibold flex items-center justify-center gap-2 transition"
                >
                  <span>Google Maps</span>
                  <span>↗</span>
                </a>

                <button
                  type="button"
                  (click)="copyAddress()"
                  class="touch-btn w-full px-4 py-2.5 rounded-2xl btn-outline-oak font-medium flex items-center justify-center transition cursor-pointer"
                >
                  <span>{{ addressCopied() ? '✓ Skopiowano adres' : 'Kopiuj adres' }}</span>
                </button>
              </div>
            </div>

            <!-- Prawa kolumna: Kod przy drzwiach (-1) oraz zasięg i Wi-Fi -->
            <div class="lg:col-span-7 flex flex-col gap-4 justify-between">
              <div class="bourbon-card rounded-3xl p-5 sm:p-6">
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="font-bourbon text-xs text-[#d88928]">Wejście do lokalu</span>
                  <span
                    class="px-2.5 py-0.5 rounded-full bg-[#d88928]/20 text-[#f0b354] text-xs font-semibold"
                  >
                    Schody na -1
                  </span>
                </div>

                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-2">
                  Kod przy drzwiach i zejście na dół
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-4">
                  Aby wejść do lokalu, trzeba będzie
                  <strong class="text-[#f0b354]">wpisać kod przy drzwiach</strong>, a potem
                  <strong class="text-[#f0b354]">schodzi się schodami na poziom -1</strong>.
                </p>

                <!-- Dynamiczny boks z kodem (PARTY_CONFIG.doorCode) -->
                <div
                  class="parchment-label rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div class="font-bourbon text-[11px] text-[#991d23] font-bold">
                      Kod wejściowy do drzwi
                    </div>
                    @if (config.doorCode.trim()) {
                      <div class="font-mono text-xl font-bold text-[#1c1410] tracking-widest mt-0.5">
                        {{ config.doorCode }}
                      </div>
                    } @else {
                      <div class="text-sm sm:text-base font-bold text-[#1c1410] mt-0.5">
                        Kod do wejścia podam w dniu imprezy.
                      </div>
                    }
                  </div>

                  @if (config.doorCode.trim()) {
                    <button
                      type="button"
                      (click)="copyDoorCode()"
                      class="touch-nav-btn px-4 rounded-xl wax-seal font-bold shrink-0 cursor-pointer"
                    >
                      Kopiuj kod
                    </button>
                  }
                </div>
              </div>

              <div class="bourbon-card-crimson rounded-3xl p-5 sm:p-6">
                <span class="font-bourbon text-xs text-[#f0b354] block mb-1.5">
                  Zasięg na poziomie -1 & Internet
                </span>
                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-2">
                  Słabszy zasięg na dole, ale jest Wi-Fi
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-4">
                  Przez to, że schodzimy schodami na -1, na dole może być problem ze zwykłym
                  zasięgiem komórkowym i mobilnym netem. Na miejscu jest oczywiście
                  <strong class="text-[#f0b354]">Wi-Fi</strong>, więc bez problemu złapiecie
                  kontakt.
                </p>

                <div
                  class="inner-oak-box rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  @if (config.wifiSsid.trim() || config.wifiPassword.trim()) {
                    <div class="space-y-0.5">
                      <div class="text-xs text-[#f5ecdc]/75">
                        Sieć Wi-Fi:
                        <strong class="text-[#f5ecdc]">{{
                          config.wifiSsid || 'MEMORIES'
                        }}</strong>
                      </div>
                      @if (config.wifiPassword.trim()) {
                        <div class="text-sm text-[#f0b354] font-mono">
                          Hasło: <strong>{{ config.wifiPassword }}</strong>
                        </div>
                      }
                    </div>
                    @if (config.wifiPassword.trim()) {
                      <button
                        type="button"
                        (click)="copyWifiPassword()"
                        class="touch-nav-btn px-4 rounded-xl btn-outline-oak font-semibold shrink-0 cursor-pointer"
                      >
                        Kopiuj hasło
                      </button>
                    }
                  } @else {
                    <div class="text-sm text-[#f0b354] font-medium">
                      📶 Dane do Wi-Fi będą dostępne bezpośrednio na miejscu w lokalu.
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 03 / DRESSCODE                                                      -->
      <!-- =================================================================== -->
      <section id="slide-2" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              03 / 10 · Sylwestrowy strój bez spiny
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Dresscode
            </h2>
          </div>

          <div class="bourbon-card rounded-3xl p-5 sm:p-7 mb-4">
            <p class="text-base sm:text-lg text-[#f5ecdc]/95 leading-relaxed">
              Generalnie <strong class="text-[#f0b354]">wpuszczę każdego w dowolnym ubiorze</strong>
              — pełen luz, bez żadnej selekcji przy drzwiach. Jest to jednak sylwestrowa noc, więc
              spróbujmy świętować to w <strong class="text-[#f0b354]">eleganckim stroju</strong>!
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <!-- Panowie -->
            <div class="bourbon-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="font-bourbon text-xs text-[#d88928]">Panowie</span>
                  <span
                    class="px-2.5 py-0.5 rounded-full inner-oak-box text-xs text-[#f0b354] font-medium"
                  >
                    Elegancko, ale wygodnie
                  </span>
                </div>
                <h3 class="font-serif-display text-2xl font-bold text-[#f5ecdc] mb-3">
                  Koszula mile widziana
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-3">
                  Jakaś <strong class="text-[#f0b354]">koszula będzie bardzo mile widziana</strong>.
                  Nie szalejmy z garniturami — ma nam być swobodnie przez całą noc.
                </p>
                <p class="text-sm sm:text-base text-[#f5ecdc]/75 leading-relaxed">
                  Chyba że ktoś ma akurat ochotę wskoczyć w garnitur, to oczywiście nie bronię!
                </p>
              </div>
            </div>

            <!-- Panie -->
            <div class="bourbon-card-crimson rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 mb-3">
                  <span class="font-bourbon text-xs text-[#f0b354]">Panie</span>
                  <span
                    class="px-2.5 py-0.5 rounded-full bg-[#f0b354]/15 text-xs text-[#f0b354] font-medium"
                  >
                    Sylwestrowy klimat ✨
                  </span>
                </div>
                <h3 class="font-serif-display text-2xl font-bold text-[#f5ecdc] mb-3">
                  Sylwestrowa klasa
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed mb-3">
                  Tutaj nie trzeba się rozpisywać —
                  <strong class="text-[#f0b354]"
                    >dziewczyny pewnie jak zwykle pozytywnie zaskoczą!</strong
                  >
                </p>
                <p class="text-sm sm:text-base text-[#f5ecdc]/80 leading-relaxed">
                  Pamiętajcie tylko, że do lokalu schodzi się po schodach na poziom -1, a parkiet
                  będzie grzany do późna.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 04 / EKIPA, INTEGRACJA & KONTAKT                                    -->
      <!-- =================================================================== -->
      <section id="slide-3" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              04 / 10 · Ludzie, klimat & sprawy na miejscu
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Ekipa, integracja & kontakt
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <!-- Integracja -->
            <div class="bourbon-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <span class="font-bourbon text-xs text-[#f0b354] block mb-2">
                  Poznajmy się wszyscy
                </span>
                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-3">
                  Nie zamykamy się na własne grupki!
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-3.5">
                  Zachęcam gorąco do zapoznawania się z innymi — nie zamykajmy się tylko we
                  własnych grupkach! Mam nadzieję, że dzięki temu Sylwestrowi uda się może nawet
                  jakąś <strong class="text-[#f0b354]">nową parkę stworzyć</strong>. 😉
                </p>
                <p class="text-sm sm:text-base text-[#f5ecdc]/80 leading-relaxed">
                  Są też osoby, które mnie jeszcze nie znają —
                  <strong class="text-[#f0b354]">jestem otwarty i również głośny</strong>, więc
                  śmiało podbijajcie, od razu zbijemy piątkę.
                </p>
              </div>
            </div>

            <!-- O organizatorze i Kindze Uliasz -->
            <div class="bourbon-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <span class="font-bourbon text-xs text-[#d88928] block mb-2">
                  Pomoc na miejscu
                </span>
                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-3">
                  Ja albo Kinga Uliasz
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-4">
                  W razie jakichkolwiek problemów na miejscu śmiało do mnie podbijać — a równie
                  dobrze problemy można zgłaszać do mojej dziewczyny,
                  <strong class="text-[#f0b354]">Kingi Uliasz</strong>.
                </p>

                <div class="parchment-label rounded-2xl p-4 mb-4">
                  <p class="font-bourbon text-[11px] text-[#991d23] font-bold mb-1">
                    Mała prośba od nas
                  </p>
                  <p class="text-sm text-[#1c1410] leading-relaxed font-medium">
                    Jak są to jakieś drobne pierdoły, to spróbujcie rozwiązać to we własnym gronie
                    — <strong>też chciałbym się na tym Sylwku pobawić!</strong>
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  (click)="contactOrganizerGeneral()"
                  class="touch-btn px-4 py-2.5 rounded-2xl btn-bourbon font-bold flex items-center justify-center cursor-pointer"
                >
                  Napisz do mnie
                </button>
                <button
                  type="button"
                  (click)="contactKinga()"
                  class="touch-btn px-4 py-2.5 rounded-2xl btn-outline-oak font-semibold flex items-center justify-center cursor-pointer"
                >
                  Kinga Uliasz
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 05 / PIZZA CAPRI (-10% RABATU)                                      -->
      <!-- =================================================================== -->
      <section id="slide-4" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-5">
            <div>
              <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
                05 / 10 · Ciepłe jedzenie na wieczór
              </p>
              <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
                Pizza Capri <span class="italic font-normal text-[#f0b354]">(-10% rabatu)</span>
              </h2>
            </div>

            <span
              class="self-start sm:self-auto px-3.5 py-1.5 rounded-full wax-seal font-bourbon text-xs sm:text-sm"
            >
              Dostawa w Sylwestra do 21:00
            </span>
          </div>

          <div class="bourbon-card rounded-3xl p-5 sm:p-7">
            <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed mb-4">
              Stworzymy wspólnego <strong class="text-[#f0b354]">Excela</strong>, w którym każdy
              wpisze sobie ilość i jaką pizzę będzie chciał zamówić. Ja przed zamówieniem zbiorę od
              Was sianko, a w momencie odbioru rozdam pizzę sprawnie zgodnie z Excelem. Zamawiamy z
              <strong class="text-[#f0b354]">Pizzerii Capri</strong>, bo mogą przywieźć w Sylwestra
              do <strong class="text-[#f0b354]">21:00</strong>, a do tego dogadałem się na
              <strong class="text-[#f0b354]">10% rabatu na całość zamówienia</strong>.
            </p>

            <!-- Wyjaśnienie o 22.12, 4 dniach przerwy i zamówieniu 27.12 z rana -->
            <div class="rounded-2xl p-4 sm:p-5 bg-[#d88928]/15 border border-[#d88928]/45 mb-4">
              <h3 class="font-serif-display text-base sm:text-lg font-bold text-[#f0b354] mb-1.5">
                Termin zamówienia: zamawiam z samego rana 27 grudnia!
              </h3>
              <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed">
                Najlepiej byłoby złożyć zamówienie 22 grudnia, ale wiem, że
                <strong class="text-[#f0b354]">22 to jest mało czasu</strong>, a przez kolejne 4 dni
                (<strong class="text-[#f5ecdc]">23–26 grudnia</strong>) pizzeria nie pracuje.
                Wysyp zamówień zaczyna się u nich właśnie od 27 grudnia, więc
                <strong class="text-[#f0b354]">z samego rana tego 27 grudnia</strong> postaram się
                złożyć zamówienie — wpiszcie się wcześniej do arkusza!
              </p>
            </div>

            <!-- Inna pizzeria lub zniżki -->
            <div class="inner-oak-box rounded-2xl p-4 mb-6">
              <p class="text-sm sm:text-base text-[#f5ecdc]/85 leading-relaxed">
                <strong class="text-[#f0b354]">Masz inną propozycję?</strong> Jak ktoś ma inne
                propozycje pizzerii albo może ma jakieś specjalne zniżki —
                <strong class="text-[#f5ecdc]">zapraszam śmiało na priv!</strong>
              </p>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                (click)="openPizzaExcel()"
                class="touch-btn flex-1 px-6 py-3.5 rounded-2xl font-bold btn-bourbon transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Otwórz Excela z pizzą</span>
                <span>↗</span>
              </button>

              <button
                type="button"
                (click)="contactPizzaProposal()"
                class="touch-btn flex-1 px-5 py-3.5 rounded-2xl font-semibold btn-outline-oak transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Zaproponuj inną pizzerię / zniżkę (priv)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 06 / PRZEKĄSKI & ZASTAWA                                            -->
      <!-- =================================================================== -->
      <section id="slide-5" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              06 / 10 · Jedzenie na stół & kubeczki
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Przekąski & zastawa
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div class="bourbon-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <p class="font-bourbon text-xs text-[#f0b354] mb-2">We własnym zakresie</p>
                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-3">
                  Chipsy, przekąski i sałatki
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-3.5">
                  Chipsy, przekąski i żarcie ogarniamy
                  <strong class="text-[#f0b354]">we własnym zakresie</strong> — ciężko to oszacować
                  na tyle osób, więc co kto ma ochotę, niech po prostu przyniesie.
                </p>
                <p class="text-sm sm:text-base text-[#f5ecdc]/80 leading-relaxed">
                  Jak ma ktoś ochotę we własnym zakresie zrobić jakieś domowe przekąski czy
                  sałatki, to wiadomo — zachęcam! Ale oczywiście zgaduję, że większości nie będzie
                  się chciało, więc kwestia całkowicie we własnym zakresie.
                </p>
              </div>
            </div>

            <div class="bourbon-card-crimson rounded-3xl p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <p class="font-bourbon text-xs text-[#f0b354] mb-2">Zastawa ode mnie</p>
                <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-3">
                  Kubki, sztućce i talerzyki dla każdego
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed mb-3.5">
                  <strong class="text-[#f0b354]"
                    >Plastikowe kubki, sztućce i talerzyki wezmę dla każdego</strong
                  >, więc o to w ogóle nie musicie się martwić.
                </p>
                <p class="text-sm sm:text-base text-[#f5ecdc]/85 leading-relaxed">
                  Na miejscu będzie mazak, więc swój kubeczek będzie można od razu podpisać
                  markerem, żeby nie pomylił się z innymi na stole.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 07 / ALKOHOL & LODÓWKA (SPONSOR: JIM BEAM)                          -->
      <!-- =================================================================== -->
      <section id="slide-6" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              07 / 10 · Sponsor Imprezy: Jim Beam
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Alkohol & lodówka
            </h2>
          </div>

          <!-- Baner w stylu etykiety Jim Beam -->
          <div
            class="parchment-label rounded-3xl p-4 sm:p-5 mb-4 sm:mb-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left"
          >
            <div class="flex flex-col sm:flex-row items-center gap-3.5">
              <div
                class="w-12 h-12 rounded-full wax-seal flex items-center justify-center shrink-0 font-bourbon font-bold text-sm"
              >
                1795
              </div>
              <div>
                <p class="font-bourbon text-xs text-[#991d23] font-bold">
                  SPONSOR IMPREZY • JIM BEAM BOURBON
                </p>
                <p class="font-serif-display italic text-base sm:text-lg font-bold text-[#1c1410]">
                  „Jim Beam: Bo wielkie marzenia zasługują na dobry początek.”
                </p>
              </div>
            </div>
          </div>

          <div class="bourbon-card rounded-3xl p-5 sm:p-7">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div class="inner-oak-box rounded-2xl p-5">
                <p class="font-bourbon text-xs text-[#d88928] mb-2">Alkohol & chłodzenie</p>
                <h3 class="font-serif-display text-xl font-bold text-[#f0b354] mb-2.5">
                  We własnym zakresie i tylko 1 lodówka
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
                  Tak samo z alkoholem — wszystko przynosimy
                  <strong class="text-[#f0b354]">we własnym zakresie</strong>. W lokalu jest
                  niestety <strong class="text-[#f0b354]">tylko jedna lodówka</strong>, więc pewnie
                  cała bardzo szybko się zapełni. Dobrze schłodzić sobie flaszki i napoje jeszcze
                  przed przyjściem.
                </p>
              </div>

              <div class="inner-oak-box rounded-2xl p-5">
                <p class="font-bourbon text-xs text-[#f0b354] mb-2">Porządek na stole</p>
                <h3 class="font-serif-display text-xl font-bold text-[#f5ecdc] mb-2.5">
                  Powtarzające się flaszki i mazak
                </h3>
                <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
                  Zdajemy sobie sprawę, że sporo tych samych flaszek będzie się powtarzać —
                  starajmy się zrobić tak, aby ktoś komuś przez przypadek nie wypił innej flaszki.
                  Wezmę ze sobą <strong class="text-[#f0b354]">mazak / marker</strong>, więc w razie
                  czego każdy będzie mógł sobie podpisać swoją butelkę i kubek.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 08 / MUZYKA & DJ (KONRAD KALITA + OTWARTA KONSOLA)                  -->
      <!-- =================================================================== -->
      <section id="slide-7" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              08 / 10 · Parkiet na poziomie -1
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Muzyka & DJ — Kondzio + otwarta konsola
            </h2>
          </div>

          <div class="bourbon-card rounded-3xl p-5 sm:p-7">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-6">
              <!-- Konrad Kalita -->
              <div class="inner-oak-box rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <span
                    class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d88928]/20 text-[#f0b354] text-xs font-semibold mb-3"
                  >
                    🎧 Sprzęt DJ-ski & set na żywo
                  </span>
                  <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f5ecdc] mb-2.5">
                    Konrad Kalita (Kondzio)
                  </h3>
                  <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed mb-3">
                    Jeżeli wszystko się uda, to możliwe, że DJ-em będzie
                    <strong class="text-[#f0b354]">Konrad Kalita (Kondzio)</strong> — weźmie swój
                    sprzęt i możliwe, że pogra jakąś godzinkę seta na żywo.
                  </p>
                  <p class="text-sm text-[#f5ecdc]/80 leading-relaxed">
                    Propozycje muzyczne i ulubione nutki śmiało podsyłajcie do mnie albo
                    bezpośrednio do Kondzia!
                  </p>
                </div>
              </div>

              <!-- NOWA INFORMACJA: Chcesz porobić za DJ-a? -->
              <div
                class="rounded-2xl p-5 bg-[#b3262d]/22 border border-[#f0b354]/45 flex flex-col justify-between"
              >
                <div>
                  <span
                    class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full wax-seal font-bourbon text-xs mb-3"
                  >
                    🎛️ Otwarta konsola dla chętnych
                  </span>
                  <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#f0b354] mb-2.5">
                    Masz ochotę porobić czasami za DJ-a?
                  </h3>
                  <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed mb-3">
                    Jak ktoś z Was ma ochotę
                    <strong class="text-[#f0b354]">porobić czasami za DJ-a</strong>, przejąć na
                    chwilę stery i samemu coś puścić czy pokręcić — to
                    <strong class="text-[#f0b354]"
                      >śmiało pisać do mnie albo dogadać się bezpośrednio z Kondziem</strong
                    >!
                  </p>
                  <p class="text-sm text-[#f5ecdc]/80 leading-relaxed">
                    Im więcej dobrej energii za sterami przez całą noc, tym lepiej dla parkietu.
                  </p>
                </div>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                (click)="contactOrganizerMusic()"
                class="touch-btn flex-1 px-6 py-3.5 rounded-2xl font-bold btn-bourbon transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Napisz do mnie (muzyka / chęć na DJ-a)</span>
              </button>

              <button
                type="button"
                (click)="contactDj()"
                class="touch-btn flex-1 px-6 py-3.5 rounded-2xl font-semibold btn-outline-oak transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Napisz do Kondzia</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 09 / SZANUJEMY LOKAL (ŚWIEŻY REMONT, TOALETY & CISZA NA FAJCE)      -->
      <!-- =================================================================== -->
      <section id="slide-8" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 sm:mb-5">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              09 / 10 · Kilka ważnych zasad miejsca
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Szanujemy lokal: remont, toalety & fajka
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <!-- Sprzątanie i świeży remont -->
            <div class="bourbon-card-crimson rounded-3xl p-5 sm:p-6">
              <p class="font-bourbon text-xs text-[#f0b354] mb-1.5">Nowo remontowany lokal</p>
              <h3 class="font-serif-display text-xl font-bold text-[#f5ecdc] mb-2">
                Sprzątanie w cenie, ale bez rzygania!
              </h3>
              <p class="text-sm sm:text-base text-[#f5ecdc]/95 leading-relaxed">
                <strong class="text-[#f0b354]">Sprzątanie jest w cenie</strong>, więc tym się nie
                przejmujemy. Jednakże <strong class="text-[#f0b354]">bardzo unikałbym rzygania</strong>,
                bo jest to nowo remontowany lokal — zapewniają, że dosłownie kilka tygodni temu coś
                tam jeszcze działali. Pilnujmy formy i szanujmy świeże wnętrze!
              </p>
            </div>

            <!-- 2 toalety -->
            <div class="bourbon-card rounded-3xl p-5 sm:p-6">
              <p class="font-bourbon text-xs text-[#d88928] mb-1.5">Komfort wszystkich gości</p>
              <h3 class="font-serif-display text-xl font-bold text-[#f5ecdc] mb-2">
                Są 2 toalety na całą ekipę
              </h3>
              <p class="text-sm sm:text-base text-[#f5ecdc]/90 leading-relaxed">
                W lokalu są <strong class="text-[#f0b354]">2 toalety</strong>, więc nie jest to duża
                liczba na tyle osób. Miejmy to na uwadze — nie okupujmy łazienek bez potrzeby i
                szanujmy kolejkę.
              </p>
            </div>
          </div>

          <!-- W środku wyciszone vs na zewnątrz na fajce cisza -->
          <div class="bourbon-card rounded-3xl p-5 sm:p-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div class="inner-oak-box rounded-2xl p-4">
                <span class="font-bourbon text-xs text-[#f0b354] block mb-1">
                  W środku na dole (-1)
                </span>
                <h4 class="font-serif-display text-lg font-bold text-[#f5ecdc] mb-1.5">
                  Lokal jest wyciszany — można się drzeć!
                </h4>
                <p class="text-sm text-[#f5ecdc]/85 leading-relaxed">
                  Lokal w środku jest porządnie wyciszany, więc na dole można się drzeć, śpiewać i
                  bawić bez żadnego stresu o hałas.
                </p>
              </div>

              <div class="inner-oak-box rounded-2xl p-4 border-[#b3262d]/50">
                <span class="font-bourbon text-xs text-[#d88928] block mb-1">
                  Wyjście na zewnątrz na fajkę
                </span>
                <h4 class="font-serif-display text-lg font-bold text-[#f0b354] mb-1.5">
                  Cicho pod wejściem albo spacer 100–200 m
                </h4>
                <p class="text-sm text-[#f5ecdc]/95 leading-relaxed">
                  Jak ktoś wyjdzie na zewnątrz na fajkę, to bardzo proszę
                  <strong class="text-[#f0b354]">zachowywać się cicho</strong> albo przejść się te
                  <strong class="text-[#f0b354]">100–200 metrów</strong>, bo właściciel wskazywał,
                  że mogą być skargi od osób z sąsiedztwa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- =================================================================== -->
      <!-- 10 / TERMINY, KOSZTY LOKALU & PODSUMOWANIE                          -->
      <!-- =================================================================== -->
      <section id="slide-9" class="slide-section px-4 sm:px-8">
        <div class="w-full max-w-4xl mx-auto">
          <div class="mb-4 text-center">
            <p class="font-bourbon text-xs sm:text-sm text-[#d88928]">
              10 / 10 · Zamknięcie listy, rozliczenie & oś czasu
            </p>
            <h2 class="font-serif-display text-2xl sm:text-4xl font-bold text-[#f5ecdc] mt-1">
              Terminy, koszty lokalu & podsumowanie
            </h2>
            <p class="text-sm sm:text-base text-[#f5ecdc]/85 max-w-2xl mx-auto mt-1.5">
              Chciałbym domykać liczbę gości, więc docelowy, ostateczny termin na zmianę decyzji to
              <strong class="text-[#f0b354]">27 grudnia</strong>.
            </p>
          </div>

          <div class="bourbon-card rounded-3xl p-5 sm:p-7">
            <!-- NOWY WYRÓŻNIONY BOKS FINANSOWY (PARTY_CONFIG.venueCostUpdate) -->
            <div class="parchment-label rounded-2xl p-4 sm:p-5 mb-5">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span class="font-bourbon text-xs text-[#991d23] font-bold block mb-1">
                    💰 Rozliczenie składki za lokal MEMORIES
                  </span>
                  @if (config.venueCostUpdate.trim()) {
                    <h3 class="font-serif-display text-xl sm:text-2xl font-bold text-[#1c1410]">
                      Update kosztów lokalu:
                      <span class="text-[#991d23]">{{ config.venueCostUpdate }}</span>
                    </h3>
                    <p class="text-xs sm:text-sm text-[#1c1410]/80 mt-1 font-medium">
                      Kwota wyliczona po zamknięciu pełnej listy gości po 27 grudnia.
                    </p>
                  } @else {
                    <p class="text-sm sm:text-base text-[#1c1410] font-bold leading-snug">
                      Po 27 grudnia, jak będę miał już pełną liczbę gości, przeliczę koszta i wrzucę
                      update, ile wyszedł lokal.
                    </p>
                  }
                </div>
                <span
                  class="self-start sm:self-center px-3 py-1 rounded-full wax-seal font-bourbon text-xs shrink-0"
                >
                  {{ config.venueCostUpdate.trim() ? 'Wyliczone' : 'Update po 27.12' }}
                </span>
              </div>
            </div>

            <!-- Czytelna oś czasu -->
            <div class="space-y-2.5 mb-6">
              <div
                class="inner-oak-box rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
              >
                <div class="font-bourbon text-xs sm:text-sm text-[#f5ecdc]/75 sm:w-44 shrink-0">
                  Przed 27 grudnia
                </div>
                <p class="text-sm text-[#f5ecdc]/85 leading-relaxed">
                  Wpis do wspólnego Excela na pizzę (w dniach 23–26.12 Pizzeria Capri nie pracuje).
                </p>
              </div>

              <div
                class="rounded-2xl p-3.5 bg-[#d88928]/15 border border-[#d88928]/45 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
              >
                <div class="font-bourbon text-xs sm:text-sm text-[#f0b354] sm:w-44 shrink-0">
                  27 grudnia (rano)
                </div>
                <p class="text-sm text-[#f5ecdc] leading-relaxed">
                  <strong>Zamówienie pizzy Capri (-10% rabatu)</strong> + ostateczne
                  <strong class="text-[#f0b354]">zamknięcie listy gości</strong>.
                </p>
              </div>

              <div
                class="rounded-2xl p-3.5 bg-[#b3262d]/22 border border-[#b3262d]/55 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
              >
                <div class="font-bourbon text-xs sm:text-sm text-[#f0b354] sm:w-44 shrink-0">
                  Po 27 grudnia
                </div>
                <p class="text-sm text-[#f5ecdc] leading-relaxed">
                  <strong>Przeliczenie kosztów na pełną liczbę osób</strong> i update, ile wyszedł
                  lokal.
                </p>
              </div>

              <div
                class="inner-oak-box rounded-2xl p-3.5 border-[#f0b354]/35 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
              >
                <div class="font-bourbon text-xs sm:text-sm text-[#f0b354] sm:w-44 shrink-0">
                  31.12 · godz. 15:00
                </div>
                <p class="text-sm text-[#f5ecdc]/95 leading-relaxed">
                  Podaję <strong>kod do drzwi</strong> • odbieram lokal MEMORIES (chętni do pomocy
                  mile widziani!).
                </p>
              </div>

              <div
                class="rounded-2xl p-3.5 bg-[#f0b354]/15 border border-[#f0b354]/55 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
              >
                <div class="font-bourbon text-xs sm:text-sm text-[#f0b354] sm:w-44 shrink-0">
                  31.12 · {{ config.partyStartLabel }}
                </div>
                <p class="text-sm sm:text-base text-[#f5ecdc] leading-relaxed font-semibold">
                  Startujemy z Sylwestrem 2026/2027 na ul. Józefa Dietla 46a! 🥂
                </p>
              </div>
            </div>

            <!-- Przyciski akcji końcowych -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-6">
              <button
                type="button"
                (click)="shareInvite()"
                class="touch-btn px-4 py-3 rounded-2xl font-bold btn-bourbon transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Udostępnij znajomym</span>
              </button>

              <button
                type="button"
                (click)="downloadIcs()"
                class="touch-btn px-4 py-3 rounded-2xl font-semibold btn-outline-oak transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Dodaj do Kalendarza (.ics)</span>
              </button>

              <button
                type="button"
                (click)="goToSlide(0)"
                class="touch-btn px-4 py-3 rounded-2xl font-semibold btn-outline-oak transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>↑ Wróć na pierwszy slajd</span>
              </button>
            </div>

            <!-- Stopka Jim Beam -->
            <div
              class="pt-4 border-t border-[#d88928]/25 flex flex-col items-center text-center gap-1.5"
            >
              <span class="wax-seal px-3.5 py-0.5 rounded-full font-bourbon text-[11px]">
                SPONSOR IMPREZY • JIM BEAM
              </span>
              <p class="font-serif-display italic text-sm sm:text-base text-[#f0b354]">
                „Jim Beam: Bo wielkie marzenia zasługują na dobry początek.”
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  `,
})
export class App implements OnInit, OnDestroy {
  readonly config = PARTY_CONFIG;
  readonly slidesViewport = viewChild<ElementRef<HTMLElement>>('slidesViewport');

  private timerId: ReturnType<typeof setInterval> | null = null;
  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private touchStartY = 0;
  private touchStartX = 0;

  readonly slides: SlideMeta[] = [
    {
      id: 'slide-0',
      num: '01',
      shortTitle: 'Start & Odlicznik',
      subtitle: 'Sylwester 2026/2027 • Kraków • Sponsor: Jim Beam',
    },
    {
      id: 'slide-1',
      num: '02',
      shortTitle: 'Lokal & Wejście na -1',
      subtitle: 'MEMORIES ul. Dietla 46a • Kod, Wi-Fi i odbiór o 15:00',
    },
    {
      id: 'slide-2',
      num: '03',
      shortTitle: 'Dresscode',
      subtitle: 'Elegancko na luzie • Koszula mile widziana',
    },
    {
      id: 'slide-3',
      num: '04',
      shortTitle: 'Ekipa, Integracja & Kontakt',
      subtitle: 'Mieszamy grupki • Kontakt: ja oraz Kinga Uliasz',
    },
    {
      id: 'slide-4',
      num: '05',
      shortTitle: 'Pizza Capri (-10%)',
      subtitle: 'Excel, zbiórka i zamówienie 27 grudnia z rana',
    },
    {
      id: 'slide-5',
      num: '06',
      shortTitle: 'Przekąski & Zastawa',
      subtitle: 'Jedzenie własne • Kubki, sztućce i talerzyki dla każdego',
    },
    {
      id: 'slide-6',
      num: '07',
      shortTitle: 'Alkohol & Lodówka',
      subtitle: 'Jim Beam • 1 lodówka i mazak do podpisania flaszek',
    },
    {
      id: 'slide-7',
      num: '08',
      shortTitle: 'Muzyka & DJ',
      subtitle: 'Konrad Kalita (Kondzio) + otwarta konsola dla chętnych',
    },
    {
      id: 'slide-8',
      num: '09',
      shortTitle: 'Szanujemy Lokal',
      subtitle: 'Świeży remont, 2 toalety i cisza na fajce na zewnątrz',
    },
    {
      id: 'slide-9',
      num: '10',
      shortTitle: 'Terminy & Koszty Lokalu',
      subtitle: 'Lista do 27.12 • Przeliczenie kosztów lokalu po 27.12',
    },
  ];

  readonly activeSlide = signal<number>(0);
  readonly countdownMode = signal<CountdownMode>('partyStart');
  readonly nowTimestamp = signal<number>(Date.now());
  readonly addressCopied = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  readonly slideMenuOpen = signal<boolean>(false);

  readonly progressPercentage = computed(() => {
    if (this.slides.length <= 1) return 100;
    return (this.activeSlide() / (this.slides.length - 1)) * 100;
  });

  readonly countdown = computed(() => {
    const mode = this.countdownMode();
    const targetIso =
      mode === 'partyStart' ? this.config.partyStartIso : this.config.midnightIso;
    const targetMs = new Date(targetIso).getTime();
    const diff = targetMs - this.nowTimestamp();

    if (diff <= 0) {
      return {
        isExpired: true,
        days: '00',
        hours: '00',
        minutes: '00',
        seconds: '00',
        daysLabel: 'dni',
        hoursLabel: 'godzin',
        minutesLabel: 'minut',
        secondsLabel: 'sekund',
        expiredMessage:
          mode === 'partyStart'
            ? 'Impreza w MEMORIES już trwa — widzimy się na Dietla 46a!'
            : 'Szczęśliwego Nowego Roku 2027!',
      };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const daysNum = Math.floor(totalSeconds / 86400);
    const hoursNum = Math.floor((totalSeconds % 86400) / 3600);
    const minutesNum = Math.floor((totalSeconds % 3600) / 60);
    const secondsNum = totalSeconds % 60;

    return {
      isExpired: false,
      days: this.padZero(daysNum),
      hours: this.padZero(hoursNum),
      minutes: this.padZero(minutesNum),
      seconds: this.padZero(secondsNum),
      daysLabel: daysNum === 1 ? 'dzień' : 'dni',
      hoursLabel: this.polishPlural(hoursNum, 'godz.', 'godz.', 'godz.'),
      minutesLabel: this.polishPlural(minutesNum, 'min.', 'min.', 'min.'),
      secondsLabel: this.polishPlural(secondsNum, 'sek.', 'sek.', 'sek.'),
      expiredMessage: '',
    };
  });

  ngOnInit(): void {
    this.ensureMobileMetaTags();
    this.timerId = setInterval(() => {
      this.nowTimestamp.set(Date.now());
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
    if (this.toastTimeoutId) clearTimeout(this.toastTimeoutId);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.slideMenuOpen()) {
      this.closeSlideMenu();
      return;
    }

    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      this.nextSlide();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      this.prevSlide();
    }
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return;
    this.touchStartY = event.touches[0].clientY;
    this.touchStartX = event.touches[0].clientX;
  }

  onTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length !== 1) return;
    const deltaX = this.touchStartX - event.changedTouches[0].clientX;
    const deltaY = this.touchStartY - event.changedTouches[0].clientY;

    // Poziomy swipe na ekranie dotykowym przełącza slajd w przód lub w tył
    if (Math.abs(deltaX) > 65 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      if (deltaX > 0) {
        this.nextSlide();
      } else {
        this.prevSlide();
      }
    }
  }

  onViewportScroll(): void {
    const viewport = this.slidesViewport()?.nativeElement;
    if (!viewport) return;

    const viewMid = viewport.scrollTop + viewport.clientHeight * 0.45;
    let detected = 0;

    for (let i = 0; i < this.slides.length; i++) {
      const el = viewport.querySelector(`#slide-${i}`) as HTMLElement | null;
      if (el && el.offsetTop <= viewMid) {
        detected = i;
      }
    }

    if (this.activeSlide() !== detected) {
      this.activeSlide.set(detected);
    }
  }

  goToSlide(index: number): void {
    const clamped = Math.max(0, Math.min(this.slides.length - 1, index));
    const viewport = this.slidesViewport()?.nativeElement;
    if (!viewport) return;

    const targetEl = viewport.querySelector(`#slide-${clamped}`) as HTMLElement | null;
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    this.activeSlide.set(clamped);
  }

  nextSlide(): void {
    if (this.activeSlide() < this.slides.length - 1) {
      this.goToSlide(this.activeSlide() + 1);
    }
  }

  prevSlide(): void {
    if (this.activeSlide() > 0) {
      this.goToSlide(this.activeSlide() - 1);
    }
  }

  setCountdownMode(mode: CountdownMode): void {
    this.countdownMode.set(mode);
  }

  toggleSlideMenu(): void {
    this.slideMenuOpen.update((open) => !open);
  }

  closeSlideMenu(): void {
    this.slideMenuOpen.set(false);
  }

  selectSlideFromMenu(index: number): void {
    this.closeSlideMenu();
    this.goToSlide(index);
  }

  copyDoorCode(): void {
    const code = this.config.doorCode.trim();
    if (!code) return;
    this.copyTextToClipboard(code, `Skopiowano kod do drzwi: ${code}`);
  }

  copyWifiPassword(): void {
    const pass = this.config.wifiPassword.trim();
    if (!pass) return;
    this.copyTextToClipboard(pass, 'Skopiowano hasło do Wi-Fi.');
  }

  openPizzaExcel(): void {
    const url = this.config.pizzaExcelUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast('Link do wspólnego Excela z pizzą wleci na dniach na nasz czat grupowy!');
    }
  }

  contactPizzaProposal(): void {
    const url = this.config.organizerContactUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast(
        'Masz inną propozycję pizzerii albo specjalną zniżkę? Napisz do mnie śmiało na priv!'
      );
    }
  }

  contactOrganizerGeneral(): void {
    const url = this.config.organizerContactUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast('W ważnych sprawach napisz do mnie na priv albo podbij bezpośrednio na miejscu!');
    }
  }

  contactKinga(): void {
    const url = this.config.kingaContactUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast(
        'Sprawy na miejscu lub na Messengerze możesz też śmiało zgłaszać do mojej dziewczyny — Kingi Uliasz!'
      );
    }
  }

  contactOrganizerMusic(): void {
    const url = this.config.organizerContactUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast(
        'Chcesz podesłać nutki albo porobić czasami za DJ-a? Napisz do mnie śmiało na priv!'
      );
    }
  }

  contactDj(): void {
    const url = this.config.djContactUrl.trim();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.showToast(
        'Napisz bezpośrednio do Kondzia (Konrad Kalita) na Messengerze — podeślij nutki albo dogadajcie się co do grania!'
      );
    }
  }

  async shareInvite(): Promise<void> {
    const shareTitle = 'Sylwester 2026/2027 Kraków — MEMORIES';
    const shareText =
      'Wszystkie konkrety na naszego Sylwestra w MEMORIES (ul. Józefa Dietla 46a, Kraków):';
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    this.copyTextToClipboard(shareUrl, 'Link do strony został skopiowany do schowka.');
  }

  downloadIcs(): void {
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sylwester MEMORIES Krakow//PL',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:sylwester-2026-memories-krakow@invite.local',
      'DTSTAMP:20261219T120000Z',
      'DTSTART:20261231T180000Z',
      'DTEND:20270101T040000Z',
      'SUMMARY:Sylwester 2026/2027 - MEMORIES Kraków',
      'LOCATION:MEMORIES\\, ul. Józefa Dietla 46a\\, Kraków',
      'DESCRIPTION:Start imprezy ok. 19:00-19:30 (odbiór lokalu ok. 15:00). Kod do wejścia podany w dniu imprezy\\, schody na poziom -1 (jest Wi-Fi). Dresscode: elegancko na luzie (koszula mile widziana). Pizza z Capri (-10%) do 21:00. Rozliczenie kosztów lokalu po zamknięciu listy 27 grudnia.',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sylwester-memories-krakow.ics');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  copyAddress(): void {
    const fullAddress = `${this.config.venueName}, ${this.config.venueAddress}`;
    this.copyTextToClipboard(fullAddress, 'Skopiowano adres lokalu MEMORIES.', true);
  }

  closeToast(): void {
    this.toastMessage.set('');
  }

  private polishPlural(n: number, singular: string, few: string, many: string): string {
    const abs = Math.abs(n);
    if (abs === 1) return singular;
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return few;
    }
    return many;
  }

  private copyTextToClipboard(
    text: string,
    successToast: string,
    markAddressFlag = false
  ): void {
    const onSuccess = () => {
      if (markAddressFlag) {
        this.addressCopied.set(true);
        setTimeout(() => this.addressCopied.set(false), 2500);
      }
      this.showToast(successToast);
    };

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(onSuccess)
        .catch(() => this.fallbackCopy(text, onSuccess));
    } else {
      this.fallbackCopy(text, onSuccess);
    }
  }

  private fallbackCopy(text: string, onSuccess: () => void): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      onSuccess();
    } catch {
      this.showToast(text);
    }
  }

  private showToast(message: string): void {
    this.toastMessage.set(message);
    if (this.toastTimeoutId) clearTimeout(this.toastTimeoutId);
    this.toastTimeoutId = setTimeout(() => {
      this.toastMessage.set('');
    }, 4300);
  }

  private padZero(val: number): string {
    return val < 10 ? `0${val}` : `${val}`;
  }

  private ensureMobileMetaTags(): void {
    if (typeof document === 'undefined') return;

    let viewportMeta = document.querySelector('meta[name="viewport"]');
    if (!viewportMeta) {
      viewportMeta = document.createElement('meta');
      viewportMeta.setAttribute('name', 'viewport');
      document.head.appendChild(viewportMeta);
    }
    viewportMeta.setAttribute(
      'content',
      'width=device-width, initial-scale=1, viewport-fit=cover'
    );

    let themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.setAttribute('name', 'theme-color');
      document.head.appendChild(themeMeta);
    }
    themeMeta.setAttribute('content', '#140f0c');
  }
}