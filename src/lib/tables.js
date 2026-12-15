export const TABLE_AREAS = [
  {
    id: 'dalam',
    label: 'Dalam',
    range: '1-7',
    areaLabel: 'Dalam',
    note: 'Dekat bar espresso',
    tables: [1, 2, 3, 4, 5, 6, 7],
  },
  {
    id: 'luar',
    label: 'Luar',
    range: '8-9',
    areaLabel: 'Luar',
    note: 'Teras depan outlet',
    tables: [8, 9],
  },
  {
    id: 'seberang',
    label: 'Seberang',
    range: '10-13',
    areaLabel: 'Seberang',
    note: 'Area terbuka seberang jalan',
    tables: [10, 11, 12, 13],
  },
];

export function getTableArea(tableNumber) {
  const numeric = Number(tableNumber);
  return (
    TABLE_AREAS.find((area) => area.tables.includes(numeric)) || TABLE_AREAS[1]
  );
}

export function formatTableDestination(tableNumber) {
  const area = getTableArea(tableNumber);
  return `Meja ${tableNumber} (${area.areaLabel})`;
}
