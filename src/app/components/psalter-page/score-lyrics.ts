const svgNamespace = 'http://www.w3.org/2000/svg';

export function alignScoreLyrics(score: HTMLElement, repeatSystems: readonly boolean[]): void {
  const systems = score.querySelectorAll<SVGGElement>('.abcjs-staff-wrapper');
  systems.forEach((system, index) => {
    const columns = system.querySelectorAll<SVGTextElement>('text[data-name="lyric"]');
    const first = columns[0];
    if (!first) return;

    const repeat = repeatSystems[index];
    const start = alignFirstColumn(system, first, repeat);
    if (repeat) addRepeatBraces(system, columns, start);
  });
}

function alignFirstColumn(system: SVGGElement, first: SVGTextElement, repeat: boolean): number {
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
    labels.querySelectorAll('tspan').forEach((row, index) => {
      row.textContent = numbered[index]?.[1] ?? '\u00a0';
      row.setAttribute('x', String(start - (repeat ? 12 : 5)));
      row.setAttribute('text-anchor', 'end');
    });
    system.append(labels);
  }
  return start;
}

function addRepeatBraces(
  system: SVGGElement,
  columns: NodeListOf<SVGTextElement>,
  start: number,
): void {
  const rows = Array.from(columns[0].querySelectorAll('tspan'));
  const end = Math.max(...Array.from(columns, column => {
    const box = column.getBBox();
    return box.x + box.width;
  }));
  for (let index = 0; index + 1 < rows.length; index += 2) {
    const upper = rows[index].getBBox();
    const lower = rows[index + 1].getBBox();
    if (!upper.height || !lower.height) continue;
    const top = upper.y + 2;
    const bottom = lower.y + lower.height - 2;
    appendBrace(system, start - 10, top, bottom, 1);
    appendBrace(system, end + 10, top, bottom, -1);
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
