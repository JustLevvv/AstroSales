import { findFlightById } from "./flights.js";
import { cabinSeats, occupiedSeats } from "./seats.js";
import { fareClasses, extrasCatalog } from './booking.js';

export const STORAGE_KEYS = Object.freeze({ booking: 'spacesales_bookings' });

function storage() {
  try {
    const store = globalThis.localStorage;
    if (store) return store;
  } catch {}
  throw new Error('Локальное хранилище недоступно. Разрешите хранение данных в браузере.');
}

export function isStorageAvailable() {
  try {
    storage();
    return true;
  } catch {
    return false;
  }
}

function validRecord(b) {
  return b
    && ['id', 'destinationId', 'destinationName', 'ship', 'departureTime', 'createdAt'].every(key => typeof b[key] === 'string')
    && (b.departureDateUtc === undefined || typeof b.departureDateUtc === 'string')
    && ['travelDays', 'passengers', 'farePrice', 'totalPrice'].every(key => Number.isFinite(b[key]))
    && Number.isInteger(b.passengers) && b.passengers >= 1 && b.passengers <= 4
    && (b.seats === undefined || (Array.isArray(b.seats) && b.seats.length === b.passengers && new Set(b.seats).size === b.seats.length && b.seats.every(s => typeof s === 'string')))
    && Object.hasOwn(fareClasses, b.fareClass)
    && b.extras && typeof b.extras === 'object' && !Array.isArray(b.extras)
    && Object.entries(b.extras).every(([key, value]) => Object.hasOwn(extrasCatalog, key) && typeof value === 'boolean');
}

export function getBookings() {
  let raw;
  try {
    raw = storage().getItem(STORAGE_KEYS.booking);
  } catch {
    throw new Error('Не удалось прочитать билеты из локального хранилища.');
  }
  if (raw === null) return [];
  try {
    const records = JSON.parse(raw);
    if (!Array.isArray(records) || !records.every(validRecord)) throw new Error();
    return records;
  } catch {
    throw new Error('Данные билетов повреждены. Бронирования не изменены.');
  }
}

function writeBookings(records) {
  try {
    storage().setItem(STORAGE_KEYS.booking, JSON.stringify(records));
  } catch {
    throw new Error('Не удалось сохранить билет. Проверьте доступность и свободное место в хранилище браузера.');
  }
}

export function saveBooking(booking) {
  if (!validRecord(booking)) throw new Error('Некорректные данные билета.');
  const records = getBookings();
  if (records.some(b => b.id === booking.id)) throw new Error('Номер бронирования уже существует.');
  if (booking.seats) {
    const flight = findFlightById(booking.destinationId);
    if (!flight || booking.seats.some(s => !cabinSeats(flight).includes(s) || occupiedSeats(flight, records).has(s))) throw new Error('Места уже заняты или недоступны.');
  }
  writeBookings([...records, booking]);
  return booking;
}

export function removeBooking(bookingId) {
  if (typeof bookingId !== 'string' || bookingId.trim() === '') {
    throw new Error('Укажите корректный номер бронирования для отмены.');
  }
  const records = getBookings();
  const nextRecords = records.filter(record => record.id !== bookingId);
  if (nextRecords.length === records.length) {
    throw new Error('Бронирование для отмены не найдено.');
  }
  writeBookings(nextRecords);
}

export function getBookedPassengersByDestination(destinationId) {
  return getBookings()
    .filter(record => record.destinationId === destinationId)
    .reduce((total, record) => total + record.passengers, 0);
}

export function clearBookings() {
  try {
    storage().removeItem(STORAGE_KEYS.booking);
  } catch {
    throw new Error('Не удалось очистить билеты.');
  }
}
