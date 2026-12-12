// Условная схема салона, не реальная конфигурация Starship.
export const SEAT_SELECTION_PRICE = 150;
export function cabinSeats(flight) {
  return Array.from({length: flight.availableSeats}, (_, i) => `${Math.floor(i / 4) + 1}${'ABCD'[i % 4]}`);
}
export function occupiedSeats(flight, bookings) {
  const seats = cabinSeats(flight);
  const relevant = bookings.filter(b => b.destinationId === flight.id);
  const occupied = new Set(relevant.flatMap(b => b.seats ?? []));
  // Старые билеты без номеров тоже занимают места.
  for (const b of relevant) {
    let missing = b.passengers - (b.seats?.length ?? 0);
    for (const seat of seats) if (missing > 0 && !occupied.has(seat)) { occupied.add(seat); missing--; }
  }
  return occupied;
}
export function assignSeats(flight, bookings, selected, passengers) {
  const seats = cabinSeats(flight), occupied = occupiedSeats(flight, bookings);
  if (!Array.isArray(selected) || new Set(selected).size !== selected.length || selected.length > passengers || selected.some(s => !seats.includes(s) || occupied.has(s))) throw new Error('Выбранные места недоступны. Выберите другие места.');
  const remaining = seats.filter(s => !occupied.has(s) && !selected.includes(s));
  if (remaining.length < passengers - selected.length) throw new Error('Недостаточно свободных мест.');
  return [...selected, ...remaining.slice(0, passengers - selected.length)];
}
