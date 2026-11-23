export const currency = import.meta.env.VITE_CURRENCY || 'EUR';
export const money = (value: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(
    value,
  );
export const dateLabel = (value: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));
export const today = () => new Date().toISOString().slice(0, 10);
export function addDays(value: string, amount: number) {
  const d = new Date(`${value}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}
export function monthPeriod() {
  const date = today();
  return { dateDebut: `${date.slice(0, 8)}01`, dateFin: addDays(date, 1) };
}
export const labels: Record<string, string> = {
  SIMPLE: 'Simple',
  DOUBLE: 'Double',
  SUITE: 'Suite',
  DISPONIBLE: 'Disponible',
  OCCUPEE: 'Occupée',
  MAINTENANCE: 'Maintenance',
  CONFIRMEE: 'Confirmée',
  REFUSEE: 'Refusée',
  ANNULEE: 'Annulée',
};
export function exportCsv(filename: string, rows: (string | number)[][]) {
  const content =
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map(
            (v) =>
              `"${String(v)
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""')}"`,
          )
          .join(';'),
      )
      .join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
