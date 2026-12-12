import { fareClasses, extrasCatalog } from './booking.js';
export const STORAGE_KEYS = Object.freeze({ booking: 'spacesales_bookings' });
function storage() {
  try { const store = globalThis.localStorage; if (store) return store; } catch {}
  throw new Error('Локальное хранилище недоступно. Разрешите хранение данных в браузере.');
}
export function isStorageAvailable() { try { storage(); return true; } catch { return false; } }
function validRecord(b) {
  return b && ['id','destinationId','destinationName','ship','departureTime','createdAt'].every(key => typeof b[key] === 'string') &&
    ['travelDays','passengers','farePrice','totalPrice'].every(key => Number.isFinite(b[key])) && Object.hasOwn(fareClasses, b.fareClass) &&
    b.extras && typeof b.extras === 'object' && !Array.isArray(b.extras) && Object.entries(b.extras).every(([key,value]) => Object.hasOwn(extrasCatalog,key) && typeof value === 'boolean');
}
export function getBookings() {
  let raw;
  try { raw = storage().getItem(STORAGE_KEYS.booking); }
  catch { throw new Error('Не удалось прочитать билеты из локального хранилища.'); }
  if (raw === null) return [];
  try { const records = JSON.parse(raw); if (!Array.isArray(records) || !records.every(validRecord)) throw new Error(); return records; }
  catch { throw new Error('Данные билетов повреждены. Бронирования не изменены.'); }
}
export function saveBooking(booking) {
  if (!validRecord(booking)) throw new Error('Некорректные данные билета.');
  const records = getBookings();
  if (records.some(b => b.id === booking.id)) throw new Error('Номер бронирования уже существует.');
  try { storage().setItem(STORAGE_KEYS.booking, JSON.stringify([...records, booking])); }
  catch { throw new Error('Не удалось сохранить билет. Проверьте доступность и свободное место в хранилище браузера.'); }
  return booking;
}
export function clearBookings() { try { storage().removeItem(STORAGE_KEYS.booking); } catch { throw new Error('Не удалось очистить билеты.'); } }
