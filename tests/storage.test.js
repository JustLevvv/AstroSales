import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBookings,
  saveBooking,
  clearBookings,
  STORAGE_KEYS,
  removeBooking,
  getBookedPassengersByDestination
} from '../src/storage.js';

const booking = {
  id: 'SS-MARS-TEST01',
  destinationId: 'mars',
  destinationName: 'Марс',
  ship: 'SpaceX Starship',
  travelDays: 90,
  departureTime: '14:00',
  departureDateUtc: '2027-04-12T14:00:00Z',
  passengers: 2,
  fareClass: 'business',
  farePrice: 33900,
  extras: { panoramicSeat: true, spaceMenu: true },
  totalPrice: 68280,
  createdAt: '2026-12-12T00:00:00Z'
};

function mock(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const map = new Map();
  const store = {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: k => map.delete(k)
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  t.after(() => previous ? Object.defineProperty(globalThis, 'localStorage', previous) : delete globalThis.localStorage);
  return store;
}

test('сохранение, чтение, повторный id и очистка', t => {
  mock(t);
  assert.deepEqual(getBookings(), []);
  saveBooking(booking);
  assert.deepEqual(getBookings(), [booking]);
  assert.throws(() => saveBooking(booking), /уже существует/);
  clearBookings();
  assert.deepEqual(getBookings(), []);
});

test('повреждённый JSON не перезаписывается', t => {
  const s = mock(t);
  s.setItem(STORAGE_KEYS.booking, '{bad');
  assert.throws(getBookings, /повреждены/);
  assert.throws(() => saveBooking(booking), /повреждены/);
  assert.equal(s.getItem(STORAGE_KEYS.booking), '{bad');
});

test('неверная структура и ошибка записи обрабатываются', t => {
  const s = mock(t);
  s.setItem(STORAGE_KEYS.booking, '[null]');
  assert.throws(getBookings, /повреждены/);
  clearBookings();
  s.setItem = () => { throw Error('quota'); };
  assert.throws(() => saveBooking(booking), /Не удалось сохранить/);
  assert.deepEqual(getBookings(), []);
});

test('недоступное хранилище обрабатывается', t => {
  mock(t);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
  assert.throws(getBookings, /Не удалось прочитать/);
  assert.throws(() => saveBooking(booking), /Не удалось прочитать/);
});

test('отмена бронирования и подсчёт занятых мест работают корректно', t => {
  mock(t);
  const second = { ...booking, id: 'SS-MARS-TEST02', passengers: 1 };
  const moon = { ...booking, id: 'SS-MOON-TEST03', destinationId: 'moon', destinationName: 'Луна', passengers: 4 };
  saveBooking(booking);
  saveBooking(second);
  saveBooking(moon);
  assert.equal(getBookedPassengersByDestination('mars'), 3);
  assert.equal(getBookedPassengersByDestination('moon'), 4);
  removeBooking('SS-MARS-TEST02');
  assert.equal(getBookedPassengersByDestination('mars'), 2);
  assert.throws(() => removeBooking('UNKNOWN'), /не найдено/);
});
test('конкретные места сохраняются, повторная продажа блокируется, отмена освобождает места', t => {
  mock(t);
  const first = {...booking, seats:['1A','1B'], selectedSeats:['1A','1B']};
  saveBooking(first);
  assert.deepEqual(getBookings()[0].seats,['1A','1B']);
  assert.throws(()=>saveBooking({...first,id:'SS-other'}),/Места уже заняты/);
  removeBooking(first.id);
  saveBooking({...first,id:'SS-other'});
  assert.equal(getBookings().length,1);
});
