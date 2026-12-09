/** Convert an explicit local calendar time to the backend's offset-aware timestamp. */
export function dueAtUtc(local: string): string | null {
  if (!local) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) throw Error('invalid_due_date');
  const date = new Date(local);
  if (!Number.isFinite(date.getTime()) || dueDateInput(date.toISOString()) !== local) throw Error('invalid_due_date');
  return date.toISOString();
}

export function dueDateInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) throw Error('invalid_due_date');
  const two = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}
