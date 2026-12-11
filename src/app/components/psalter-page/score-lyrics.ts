const svgNamespace = 'http://www.w3.org/2000/svg';

export function alignScoreLyrics(score: HTMLElement, repeatSystems: readonly boolean[]): void {
  const systems = score.querySelectorAll<SVGGElement>('.abcjs-staff-wrapper');
  systems.forEach((system, index) => {
    const columns = system.querySelectorAll<SVGTextElement>('text[data-name="lyric"]');
    const first = columns[0];
    if (!first) return;

    const repeat = repeatSystems[index];
    const opensRepeat = repeat && !repeatSystems[index - 1];
    const closesRepeat = repeat && !repeatSystems[index + 1];
    const start = alignFirstColumn(system, first, opensRepeat);
    if (opensRepeat) addRepeatBraces(system, first, start - 10, 1);
    if (closesRepeat) {
      const end = Math.max(...Array.from(columns, column => {
        const box = column.getBBox();
        return box.x + box.width;
      }));
      addRepeatBraces(system, first, end + 10, -1);
    }
  });
}

export function alignHorizontalLyrics(score: HTMLElement, repeatMeasures: readonly boolean[]): void {
  const system = score.querySelector<SVGGElement>('.abcjs-staff-wrapper');
  const columns = Array.from(system?.querySelectorAll<SVGTextElement>('text[data-name="lyric"]') ?? []);
  if (!system || !columns.length) return;

  const firstStart = alignFirstColumn(system, columns[0], !!repeatMeasures[0]);
  const repeatedColumns = columns.filter(column => {
    const note = column.closest('.abcjs-note, .abcjs-rest');
    const measure = note?.getAttribute('class')?.match(/\babcjs-m(\d+)\b/);
    return measure && repeatMeasures[Number(measure[1])];
  });
  // Close and reopen braces where a tune alternates between ordinary and paired lyrics.
  let start = 0;
  while (start < repeatedColumns.length) {
    const first = repeatedColumns[start];
    let end = start;
    while (repeatedColumns[end + 1] && columns[columns.indexOf(repeatedColumns[end]) + 1] === repeatedColumns[end + 1]) end++;
    const last = repeatedColumns[end].getBBox();
    addRepeatBraces(system, first, (first === columns[0] ? firstStart : first.getBBox().x) - 10, 1);
    addRepeatBraces(system, first, last.x + last.width + 10, -1);
    start = end + 1;
  }
}

function alignFirstColumn(system: SVGGElement, first: SVGTextElement, opensRepeat: boolean): number {
  const rows = Array.from(first.querySelectorAll('tspan'));
  const numbered = rows.map(row => row.textContent?.match(/^(\d+\.)\s+/));
  const labels = numbered.some(Boolean) ? first.cloneNode(true) as SVGTextElement : undefined;

  rows.forEach((row, index) => {
    const prefix = numbered[index];
    if (prefix) row.textContent = row.textContent!.slice(prefix[0].length);
  });

  // Keep the widest opening syllable in the space already measured by the engraver.
  const start = first.getBBox().x;
  for (const row of rows) {
    row.setAttribute('x', String(start));
    row.setAttribute('text-anchor', 'start');
  }
  if (labels) {
    labels.setAttribute('class', 'score-stanza-numbers');
    labels.removeAttribute('data-name');
    labels.setAttribute('aria-hidden', 'true');
    if (opensRepeat && rows.length > 1) {
      // Move the number from the first lyric row to the midpoint of its pair.
      const lineHeight = rows[1].getBBox().y - rows[0].getBBox().y;
      labels.setAttribute('transform', `translate(0 ${lineHeight / 2})`);
    }
    labels.querySelectorAll('tspan').forEach((row, index) => {
      row.textContent = numbered[index]?.[1] ?? '\u00a0';
      row.setAttribute('x', String(start - (opensRepeat ? 12 : 5)));
      row.setAttribute('text-anchor', 'end');
    });
    system.append(labels);
  }
  return start;
}

function addRepeatBraces(
  system: SVGGElement,
  first: SVGTextElement,
  x: number,
  direction: 1 | -1,
): void {
  const rows = Array.from(first.querySelectorAll('tspan'));
  for (let index = 0; index + 1 < rows.length; index += 2) {
    const upper = rows[index].getBBox();
    const lower = rows[index + 1].getBBox();
    if (!upper.height || !lower.height) continue;
    const top = upper.y + 2;
    const bottom = lower.y + lower.height - 2;
    appendBrace(system, x, top, bottom, direction);
  }
}

function appendBrace(system: SVGGElement, x: number, top: number, bottom: number, direction: 1 | -1): void {
  const middle = (top + bottom) / 2;
  const hook = x + 5 * direction;
  const brace = document.createElementNS(svgNamespace, 'path');
  brace.setAttribute('class', 'score-repeat-brace');
  brace.setAttribute('d', [
    `M ${hook} ${top}`,
    `C ${x} ${top}, ${hook} ${middle - 2}, ${x} ${middle}`,
    `C ${hook} ${middle + 2}, ${x} ${bottom}, ${hook} ${bottom}`,
  ].join(' '));
  brace.setAttribute('fill', 'none');
  brace.setAttribute('stroke', 'currentColor');
  brace.setAttribute('stroke-linecap', 'round');
  brace.setAttribute('aria-hidden', 'true');
  system.append(brace);
}
