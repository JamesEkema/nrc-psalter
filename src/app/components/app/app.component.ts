import {
  afterRenderEffect, ChangeDetectorRef, Component, computed, DestroyRef, ElementRef, HostListener,
  inject, linkedSignal, resource, signal, viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { SwUpdate } from '@angular/service-worker';
import { AudioService } from '../../services/audio.service';
import { PsalterIndexEntry, PsalterService } from '../../services/psalter.service';
import { StorageService } from '../../services/storage.service';

const findModes = [
  { value: 'number', label: 'Number' },
  { value: 'text', label: 'Text' },
  { value: 'psalm', label: 'Psalm index' },
  { value: 'favorites', label: 'Favorites' },
] as const;

type FindMode = typeof findModes[number]['value'];

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  standalone: false,
})
export class AppComponent {
  private readonly catalog = inject(PsalterService);
  private readonly storage = inject(StorageService);
  readonly audio = inject(AudioService);
  private readonly updates = inject(SwUpdate);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly findDialog = viewChild<ElementRef<HTMLDialogElement>>('findDialog');
  private readonly focusSelection = signal<string | null>(null);
  private installPrompt?: InstallPrompt;
  private lastUpdateCheck = 0;
  private checkingUpdate = false;
  private readonly compactLayout = matchMedia('(max-width: 1200px)');

  readonly installed = signal(matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
  readonly online = signal(navigator.onLine);
  readonly offlineReady = signal(false);
  readonly offlineSupported = this.updates.isEnabled;
  readonly buildId = signal('');
  readonly updateReady = signal(false);
  readonly showInstallHelp = signal(false);
  private readonly narrowLayout = signal(this.compactLayout.matches);
  readonly scoreExpanded = signal(false);
  readonly horizontalScore = signal(this.storage.horizontalScore);
  readonly scoreHighlight = signal(this.storage.scoreHighlight);
  readonly lastLineIntro = signal(this.storage.lastLineIntro);
  readonly wrappedFollowPosition = signal(this.storage.wrappedFollowPosition);
  readonly compact = computed(() => this.narrowLayout() || this.scoreExpanded());
  private scrollBeforeExpand = 0;
  readonly readerView = signal<'score' | 'lyrics'>('score');
  readonly findModes = findModes;
  readonly findMode = signal<FindMode>('number');
  readonly numberInput = new FormControl('', { nonNullable: true });
  readonly numberError = signal('');
  readonly textInput = new FormControl('', { nonNullable: true });
  readonly textQuery = toSignal(this.textInput.valueChanges, { initialValue: '' });
  readonly textResults = computed(() => this.textQuery().trim() ? this.catalog.search(this.textQuery()) : []);
  readonly psalmNumbers = computed(() =>
    [...new Set(this.catalog.psalters().map(entry => entry.psalm))].sort((a, b) => a - b));
  readonly selectedPsalm = signal<number | null>(null);
  readonly psalmResults = computed(() => this.catalog.psalters().filter(entry => entry.psalm === this.selectedPsalm()));
  private readonly favorites = signal<ReadonlySet<string>>(new Set(this.storage.favorites));
  readonly favoriteResults = computed(() => this.catalog.psalters().filter(entry => this.favorites().has(entry.identifier)));
  readonly favoritesOnly = signal(false);
  readonly noFavorites = 'Use the star on a Psalter to save it here.';
  readonly searchInput = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.searchInput.valueChanges, { initialValue: '' });
  readonly results = computed(() => {
    const results = this.catalog.search(this.query());
    return this.favoritesOnly() ? results.filter(entry => this.favorites().has(entry.identifier)) : results;
  });
  readonly index = this.catalog.index;
  readonly selected = linkedSignal(() => {
    const entries = this.catalog.psalters();
    return entries.find(entry => entry.identifier === this.storage.selection) ?? entries[0];
  });
  readonly score = resource({
    params: () => this.selected(),
    loader: ({ params, abortSignal }) => this.catalog.load(params, abortSignal),
  });
  private readonly selectedIndex = computed(() =>
    this.catalog.psalters().findIndex(entry => entry.identifier === this.selected()?.identifier));
  readonly hasPrevious = computed(() => this.selectedIndex() > 0);
  readonly hasNext = computed(() => this.selectedIndex() + 1 < this.catalog.psalters().length);
  readonly isFavorite = computed(() => this.favorites().has(this.selected()?.identifier));

  constructor() {
    afterRenderEffect(() => {
      const target = this.focusSelection();
      if (target && this.score.hasValue() && this.score.value().identifier === target) {
        window.scrollTo(0, 0);
        document.getElementById('selection-title')?.focus({ preventScroll: true });
        this.focusSelection.set(null);
      }
    });
    if (!this.updates.isEnabled) return;

    this.updates.versionUpdates.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event.type === 'VERSION_READY') this.updateReady.set(true);
    });

    const controller = navigator.serviceWorker;
    const checkOffline = () => {
      if (!controller.controller || this.offlineReady()) return;

      // Read the build ID through the worker, from the version assigned to this page.
      fetch('build.txt').then(response => response.ok ? response.text() : '')
        .then(build => this.buildId.set(build.trim()))
        .catch(() => {});
      void this.checkForUpdates();

      // Angular serves this endpoint from the cache assigned to the current client.
      fetch('offline-ready.txt', { cache: 'no-store' })
        .then(response => response.ok ? response.text() : '')
        .then(body => this.offlineReady.set(body.trim() === 'nrc-psalter-demo'))
        .catch(() => this.offlineReady.set(false));
    };

    controller.addEventListener('controllerchange', checkOffline);
    inject(DestroyRef).onDestroy(() => controller.removeEventListener('controllerchange', checkOffline));
    void controller.ready.then(checkOffline);
  }

  changeLastLineIntro(event: Event): void {
    const enabled = (event.target as HTMLInputElement).checked;
    this.lastLineIntro.set(enabled);
    this.storage.lastLineIntro = enabled;
  }

  changeScoreLayout(event: Event): void {
    const horizontal = (event.target as HTMLSelectElement).value === 'horizontal';
    this.horizontalScore.set(horizontal);
    this.storage.horizontalScore = horizontal;
  }

  changeScoreHighlight(event: Event): void {
    const mode = (event.target as HTMLSelectElement).value;
    if (mode !== 'notes' && mode !== 'bar' && mode !== 'measure') return;
    this.scoreHighlight.set(mode);
    this.storage.scoreHighlight = mode;
  }

  changeWrappedFollowPosition(event: Event): void {
    const position = (event.target as HTMLSelectElement).value === 'upper' ? 'upper' : 'center';
    this.wrappedFollowPosition.set(position);
    this.storage.wrappedFollowPosition = position;
  }

  changeTone(event: Event): void {
    this.audio.setTone((event.target as HTMLSelectElement).value);
  }

  @HostListener('document:visibilitychange')
  @HostListener('window:online')
  checkForUpdatesWhenVisible(): void {
    if (document.visibilityState === 'visible') void this.checkForUpdates();
  }

  private async checkForUpdates(): Promise<void> {
    if (!this.updates.isEnabled || this.updateReady() || this.checkingUpdate ||
      !navigator.onLine || !navigator.serviceWorker.controller) return;
    const now = Date.now();
    if (now - this.lastUpdateCheck < 60_000) return;
    this.lastUpdateCheck = now;
    this.checkingUpdate = true;
    try {
      if (await this.updates.checkForUpdate()) this.updateReady.set(true);
    } catch {
      // Keep using the current build if the server is unreachable.
    } finally {
      this.checkingUpdate = false;
    }
  }

  reloadForUpdate(): void {
    window.location.reload();
  }

  select(entry: PsalterIndexEntry): void {
    if (entry.identifier === this.selected()?.identifier) return;
    this.audio.stop();
    this.selected.set(entry);
    this.storage.selection = entry.identifier;

    if (this.compact()) this.focusSelection.set(entry.identifier);
  }

  toggleFavorite(identifier: string): void {
    const favorites = new Set(this.favorites());
    if (favorites.has(identifier)) favorites.delete(identifier);
    else favorites.add(identifier);
    this.favorites.set(favorites);
    this.storage.favorites = [...favorites];
  }

  @HostListener('window:storage', ['$event'])
  updateFavorites(event: StorageEvent): void {
    if (event.storageArea === localStorage && (event.key === 'nrc-psalter.favorites' || event.key === null)) {
      this.favorites.set(new Set(this.storage.favorites));
    }
  }

  navigate(offset: -1 | 1): void {
    const entry = this.catalog.psalters()[this.selectedIndex() + offset];
    if (entry) this.select(entry);
  }

  openFind(): void {
    const dialog = this.findDialog()?.nativeElement;
    if (!dialog || dialog.open) return;
    this.resetFind();
    this.changeDetector.detectChanges();
    dialog.showModal();
    dialog.querySelector('input')?.focus();
  }

  setFindMode(mode: FindMode): void {
    this.findMode.set(mode);
    this.changeDetector.detectChanges();
    this.findDialog()?.nativeElement.querySelector('input')?.focus();
  }

  openPsalm(psalm: number): void {
    this.selectedPsalm.set(psalm);
    this.changeDetector.detectChanges();
    const dialog = this.findDialog()?.nativeElement;
    if (!dialog) return;
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLElement>('#psalm-results-title')?.focus({ preventScroll: true });
  }

  backToPsalmIndex(): void {
    const psalm = this.selectedPsalm();
    this.selectedPsalm.set(null);
    this.changeDetector.detectChanges();
    this.findDialog()?.nativeElement.querySelector<HTMLButtonElement>(`[data-psalm="${psalm}"]`)?.focus();
  }

  openNumber(): void {
    const number = this.numberInput.value.trim();
    const identifier = number.toLowerCase().replace(/^0+(?=\d)/, '');
    const entry = this.catalog.psalters().find(selection => selection.identifier === identifier);
    if (entry) {
      this.openFindResult(entry);
    } else {
      this.numberError.set(number ? `Psalter ${number} is unavailable.` : 'Enter a Psalter number.');
    }
  }

  openFindResult(entry: PsalterIndexEntry): void {
    this.findDialog()?.nativeElement.close();
    this.select(entry);
  }

  private resetFind(): void {
    this.findMode.set('number');
    this.numberInput.reset();
    this.textInput.reset();
    this.numberError.set('');
    this.selectedPsalm.set(null);
  }

  toggleExpandedScore(): void {
    const expanding = !this.scoreExpanded();
    if (expanding) this.scrollBeforeExpand = window.scrollY;
    const restoreFocus = document.activeElement?.classList.contains('expand-score');
    this.scoreExpanded.set(expanding);
    requestAnimationFrame(() => {
      if (restoreFocus) document.querySelector<HTMLButtonElement>('.expand-score')?.focus({ preventScroll: true });
      window.scrollTo({ top: expanding ? 0 : this.scrollBeforeExpand, behavior: 'instant' });
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  exitExpandedScore(event: Event): void {
    if (this.scoreExpanded() && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
      this.toggleExpandedScore();
    }
  }

  @HostListener('window:resize')
  updateLayout(): void {
    this.narrowLayout.set(this.compactLayout.matches);
  }

  @HostListener('window:online')
  @HostListener('window:offline')
  updateConnection(): void {
    this.online.set(navigator.onLine);
  }

  @HostListener('window:beforeinstallprompt', ['$event'])
  rememberInstallPrompt(event: Event): void {
    event.preventDefault();
    this.installPrompt = event as InstallPrompt;
  }

  @HostListener('window:appinstalled')
  markInstalled(): void {
    this.installed.set(true);
    this.showInstallHelp.set(false);
  }

  async install(): Promise<void> {
    if (this.installPrompt) {
      const prompt = this.installPrompt;
      this.installPrompt = undefined;
      try {
        await prompt.prompt();
      } catch {
        this.showInstallHelp.set(true);
      }
    } else {
      this.showInstallHelp.update(open => !open);
    }
  }
}
