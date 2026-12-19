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
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class AppComponent implements OnInit, OnDestroy {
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

    const totalSeconds = Math.ceil(diff / 1000);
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
      hoursLabel: 'godz.',
      minutesLabel: 'min.',
      secondsLabel: 'sek.',
      expiredMessage: '',
    };
  });

  ngOnInit(): void {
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
    if (this.slideMenuOpen()) {
      if (event.key === 'Escape') this.closeSlideMenu();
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
      targetEl.scrollIntoView({ block: 'start' });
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
    const textarea = document.createElement('textarea');
    try {
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      if (document.execCommand('copy')) onSuccess();
      else this.showToast(text);
    } catch {
      this.showToast(text);
    } finally {
      textarea.remove();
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
}