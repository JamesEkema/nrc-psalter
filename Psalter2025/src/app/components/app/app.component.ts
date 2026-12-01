import { Component, computed, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl } from '@angular/forms';
import { SwUpdate } from '@angular/service-worker';
import { AudioService } from '../../services/audio.service';
import { Psalter, PsalterService } from '../../services/psalter.service';
import { StorageService } from '../../services/storage.service';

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
  private readonly audio = inject(AudioService);
  private readonly updates = inject(SwUpdate);
  private installPrompt?: InstallPrompt;

  readonly installed = signal(matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
  readonly online = signal(navigator.onLine);
  readonly offlineReady = signal(false);
  readonly showInstallHelp = signal(false);
  readonly searchInput = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.searchInput.valueChanges, { initialValue: '' });
  readonly results = computed(() => this.catalog.search(this.query()));
  readonly selected = signal(this.catalog.psalters.find(entry => entry.identifier === this.storage.selection) ??
    this.catalog.psalters[0]);

  constructor() {
    if (!this.updates.isEnabled) return;

    const controller = navigator.serviceWorker;
    const checkOffline = () => {
      if (!controller.controller || this.offlineReady()) return;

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

  select(entry: Psalter): void {
    if (entry === this.selected()) return;
    this.audio.stop();
    this.selected.set(entry);
    this.storage.selection = entry.identifier;

    if (matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => document.getElementById('selection')?.focus());
    }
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
