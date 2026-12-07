import { AbcVisualParams, tuneMetrics } from 'abcjs';
import type { VerseMusic } from '../../services/notation';

export interface ScoreMeasurements {
  readonly barWidths: readonly number[];
  readonly margins: number;
  readonly overviewWidth: number;
}

export function measureScore(music: VerseMusic, options: AbcVisualParams): ScoreMeasurements {
  const [metrics] = tuneMetrics(music.abc, options)[0].sections;
  const margins = Math.max(64, metrics.left) + 24;
  const barWidths = metrics.measureWidths;
  let overviewWidth = 660;
  let start = 0;
  for (const end of [...music.printSystemBreaks, barWidths.length]) {
    const systemWidth = barWidths.slice(start, end).reduce((total, width) => total + width, margins);
    overviewWidth = Math.max(overviewWidth, systemWidth);
    start = end;
  }
  return { barWidths, margins, overviewWidth };
}

export function wrapScore(music: VerseMusic, size: ScoreMeasurements, staffWidth: number): readonly number[] {
  if (staffWidth >= size.overviewWidth || size.barWidths.length !== music.repeatMeasures.length) {
    return music.printSystemBreaks;
  }

  const breaks: number[] = [];
  let start = 0;
  // Keep each printed system intact until it gets too wide. Measures stay whole.
  for (const end of [...music.printSystemBreaks, size.barWidths.length]) {
    let width = size.margins;
    for (let bar = start; bar < end; bar++) {
      const next = size.barWidths[bar];
      if (bar > start && width + next > staffWidth) {
        breaks.push(bar);
        start = bar;
        width = size.margins;
      }
      width += next;
    }
    if (end < size.barWidths.length) breaks.push(end);
    start = end;
  }
  return breaks;
}
