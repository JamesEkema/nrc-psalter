interface Onset {
  readonly start: number;
  readonly notehead: Element;
}

interface PreviewRow {
  readonly element: HTMLDivElement;
  readonly frame: HTMLElement;
  readonly notes: ReadonlyMap<Element, Element>;
  readonly cursor: HTMLElement;
}

const rowGap = 8;

export class HorizontalScore {
  private readonly events = new AbortController();
  private readonly observer: ResizeObserver;
  private svg?: SVGSVGElement;
  private onsets: readonly Onset[] = [];
  private positions: readonly number[] = [];
  private rows: readonly PreviewRow[] = [];
  private activeNotes: ReadonlySet<Element> = new Set();
  private width = 0;
  private height = 0;
  private scoreWidth = 0;
  private readonly boundaries: number[] = [];

  constructor(
    private readonly viewport: HTMLElement,
    private readonly frame: HTMLElement,
    private readonly previews: HTMLElement,
    private readonly cursor: HTMLElement,
    private readonly toolbar: HTMLElement | undefined,
    private readonly header: HTMLElement | undefined,
    refreshFollow: () => void,
  ) {
    const resize = () => {
      this.refresh();
      refreshFollow();
    };
    this.observer = new ResizeObserver(resize);
    this.observer.observe(viewport);
    if (toolbar) this.observer.observe(toolbar);
    if (header) this.observer.observe(header);
    const options = { signal: this.events.signal };
    viewport.addEventListener('scroll', () => this.positionRows(), options);
    window.addEventListener('resize', resize, options);
  }

  setEngraving(onsets: readonly Onset[]): void {
    if (this.svg) this.observer.unobserve(this.svg);
    this.svg = this.frame.querySelector('svg') ?? undefined;
    this.onsets = onsets;
    this.scoreWidth = 0;
    this.rows = [];
    this.previews.replaceChildren();
    if (this.svg) this.observer.observe(this.svg);
    this.refresh();
  }

  private refresh(): void {
    if (!this.svg) return;
    const box = this.svg.getBoundingClientRect();
    const width = this.viewport.clientWidth;
    if (!box.width || !box.height || !width) return;

    const bottom = this.toolbar?.getBoundingClientRect().top ?? window.innerHeight;
    const available = bottom - (this.header?.offsetHeight ?? 0) - 28;
    const fits = Math.floor((available + rowGap) / (box.height + rowGap));
    const previewCount = Math.max(0, Math.min(fits, Math.ceil(box.width / width)) - 1);
    if (this.scoreWidth !== box.width || this.height !== box.height) {
      this.positions = this.onsets.map(({ notehead }) => {
        const note = notehead.getBoundingClientRect();
        return (note.left + note.right) / 2 - box.left;
      });
      this.boundaries.length = 0;
      this.positions.forEach((x, index) => {
        if (index && this.positions[index - 1] - x > 12) this.boundaries.push(index);
      });
    }
    const resized = this.scoreWidth !== box.width || this.height !== box.height;
    this.width = width;
    this.height = box.height;
    this.scoreWidth = box.width;
    if (resized || this.rows.length !== previewCount) this.buildRows(previewCount);
    this.positionRows();
  }

  private buildRows(count: number): void {
    const original = Array.from(this.frame.querySelectorAll('.abcjs-note'));
    this.rows = Array.from({ length: count }, () => {
      const element = document.createElement('div');
      const frame = this.frame.cloneNode(true) as HTMLElement;
      const svg = frame.querySelector('svg')!;
      svg.style.width = `${this.scoreWidth}px`;
      svg.style.height = `${this.height}px`;
      frame.style.width = `${this.scoreWidth}px`;
      frame.style.minWidth = '0';
      frame.style.margin = '0';
      const copiedNotes = frame.querySelectorAll('.abcjs-note');
      const notes = new Map(original.map((note, index) => [note, copiedNotes[index]]));
      element.className = 'horizontal-preview-row';
      element.style.height = `${this.height}px`;
      element.append(frame);
      return { element, frame, notes, cursor: frame.querySelector<HTMLElement>('.score-cursor')! };
    });
    this.previews.replaceChildren(...this.rows.map(row => row.element));
    this.syncHighlights(this.activeNotes);
  }

  private positionRows(): void {
    const left = this.viewport.scrollLeft;
    this.rows.forEach(({ element, frame }, index) => {
      const offset = left + (index + 1) * this.width;
      element.hidden = offset >= this.scoreWidth;
      frame.style.transform = `translateX(${-offset}px)`;
    });
  }

  syncHighlights(active: ReadonlySet<Element>): void {
    for (const row of this.rows) {
      for (const note of this.activeNotes) {
        if (!active.has(note)) row.notes.get(note)?.classList.remove('is-playing');
      }
      for (const note of active) row.notes.get(note)?.classList.add('is-playing');
      row.cursor.hidden = this.cursor.hidden;
      row.cursor.classList.toggle('measure-highlight', this.cursor.classList.contains('measure-highlight'));
      row.cursor.style.cssText = this.cursor.style.cssText;
    }
    this.activeNotes = active;
  }

  follow(position: number, x: number, force: boolean, reducedMotion: boolean): void {
    if (!this.width || !this.positions.length) return;
    const left = this.viewport.scrollLeft;
    const maxLeft = Math.max(0, this.scoreWidth - this.width * (1 + this.rows.length));
    const playhead = x - this.viewport.getBoundingClientRect().left + left;
    const middle = this.width / 2;
    let target = playhead - middle;
    if (reducedMotion) {
      if (!force && playhead >= left + 12 && playhead <= left + this.width - 12) return;
    } else {
      // Keep a steady pace through each forward pass, independent of engraved note spacing.
      const boundary = this.boundaries.findIndex(index => this.onsets[index].start > position);
      const start = boundary < 0 ? this.boundaries.at(-1) ?? 0 : this.boundaries[boundary - 1] ?? 0;
      const end = boundary < 0 ? this.onsets.length - 1 : this.boundaries[boundary] - 1;
      const duration = this.onsets[end].start - this.onsets[start].start;
      const progress = duration ? Math.max(0, Math.min(1, (position - this.onsets[start].start) / duration)) : 0;
      const steady = this.positions[start] + progress * (this.positions[end] - this.positions[start]) - middle;
      // On unusually wide measures, keep the current notes inside the visible row.
      target = Math.max(playhead - this.width * .83, Math.min(steady, playhead - this.width * .17));
    }
    this.viewport.scrollLeft = Math.min(maxLeft, Math.max(0, target));
    this.positionRows();
  }

  destroy(): void {
    this.events.abort();
    this.observer.disconnect();
    this.previews.replaceChildren();
  }
}
