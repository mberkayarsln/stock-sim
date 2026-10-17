const ET_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });

export function etDate(at: Date): string {
  return ET_DAY.format(at);
}

const ET_WALL = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function wallMs(at: Date): number {
  const p = Object.fromEntries(ET_WALL.formatToParts(at).map((x) => [x.type, x.value]));
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
}

export function etDayStart(at: Date): Date {
  const [y, m, d] = etDate(at).split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  let guess = target + 5 * 3_600_000;
  for (let i = 0; i < 3; i++) guess += target - wallMs(new Date(guess));
  return new Date(guess);
}
