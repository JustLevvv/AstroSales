import test from "node:test";
import assert from "node:assert/strict";
import { findFlightById, flights } from "../src/flights.js";
import {
  validatePassengerCount,
  searchFlights,
  getTotalPrice,
  validateBooking,
  createRouteFlight
} from "../src/booking.js";

test("validatePassengerCount принимает только целые числа от 1 до 4", () => {
  for (const count of [1, 2, 3, 4]) assert.equal(validatePassengerCount(count), true);
  for (const count of [0, 5, -1, 1.5, "2", null, NaN]) {
    assert.equal(validatePassengerCount(count), false);
  }
});

test("поиск Титана на двух пассажиров успешен, на трёх и четырёх — пустой", () => {
  assert.equal(searchFlights({ destinationId: "titan", passengers: 2 }).length, 1);
  assert.deepEqual(searchFlights({ destinationId: "titan", passengers: 3 }), []);
  assert.deepEqual(searchFlights({ destinationId: "titan", passengers: 4 }), []);
});

test("поиск неизвестного направления и неверного числа пассажиров возвращает пустой массив", () => {
  assert.deepEqual(searchFlights({ destinationId: "pluto", passengers: 1 }), []);
  assert.deepEqual(searchFlights({ destinationId: "mars", passengers: 0 }), []);
});

test("сортировка не изменяет исходный массив", () => {
  const originalOrder = flights.map((flight) => flight.id);
  const byPrice = searchFlights({ destinationId: "mars", passengers: 1, sortBy: "price" });
  const byDuration = searchFlights({ destinationId: "mars", passengers: 1, sortBy: "duration" });
  assert.equal(byPrice[0].id, "mars");
  assert.equal(byDuration[0].id, "mars");
  assert.deepEqual(flights.map((flight) => flight.id), originalOrder);
});

test("цена Марс / Бизнес / 2 пассажира / панорамное место / меню = 68280 SC", () => {
  const total = getTotalPrice({
    flight: findFlightById("mars"),
    fareClass: "business",
    passengers: 2,
    extras: { panoramicSeat: true, spaceMenu: true }
  });
  assert.equal(total, 68280);
});

test("дополнительные услуги тарифицируются на каждого пассажира", () => {
  const total = getTotalPrice({
    flight: findFlightById("moon"),
    fareClass: "economy",
    passengers: 2,
    extras: { zeroG: true }
  });
  assert.equal(total, (2900 + 400) * 2);
});

test("getTotalPrice сообщает об ошибках тарифа и количества пассажиров", () => {
  assert.throws(() => getTotalPrice({
    flight: findFlightById("mars"), fareClass: "first", passengers: 1
  }), /Неизвестный тариф/);
  assert.throws(() => getTotalPrice({
    flight: findFlightById("mars"), fareClass: "business", passengers: 5
  }), /количество пассажиров/i);
});

test("validateBooking возвращает понятные результаты проверки", () => {
  assert.deepEqual(
    validateBooking({ flight: findFlightById("mars"), fareClass: "business", passengers: 2 }),
    { valid: true, errors: [] }
  );

  const titanResult = validateBooking({
    flight: findFlightById("titan"), fareClass: "economy", passengers: 3
  });
  assert.equal(titanResult.valid, false);
  assert.match(titanResult.errors.join(" "), /Недостаточно мест/);
});

test("validateBooking обрабатывает неизвестный рейс, тариф и число пассажиров", () => {
  const result = validateBooking({ flight: { id: "unknown" }, fareClass: "invalid", passengers: 0 });
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 3);
});

test('имена свойств прототипа не являются тарифами', () => {
  for (const fareClass of ['toString', 'constructor', '__proto__']) {
    const data = { flight: findFlightById('mars'), fareClass, passengers: 1 };
    assert.equal(validateBooking(data).valid, false);
    assert.throws(() => getTotalPrice(data), /Неизвестный тариф/);
  }
});

test('все направления: пять рейсов для двоих, четыре для троих', () => {
  assert.equal(searchFlights({ destinationId: 'all', passengers: 2 }).length, 5);
  const result = searchFlights({ destinationId: 'all', passengers: 3 });
  assert.equal(result.length, 4);
  assert.ok(result.every(f => f.id !== 'titan'));
  assert.deepEqual(searchFlights({ destinationId: 'all', passengers: 5 }), []);
});

test('сортировка всех рейсов по цене, длительности и дате отправления', () => {
  const original = flights.map(f => f.id);
  const sorted = sortBy => searchFlights({ destinationId: 'all', passengers: 1, sortBy });
  assert.deepEqual(sorted('duration').map(f => f.id), ['moon', 'venus', 'mars', 'titan', 'europa']);
  assert.deepEqual(sorted('price').map(f => f.id), ['moon', 'venus', 'mars', 'europa', 'titan']);
  assert.deepEqual(sorted('departure').map(f => f.id), ['moon', 'venus', 'mars', 'titan', 'europa']);
  assert.deepEqual(flights.map(f => f.id), original);
});

test('поиск может использовать пользовательский каталог с обновлёнными остатками мест', () => {
  const catalog = flights.map(flight => flight.id === 'mars'
    ? { ...flight, availableSeats: 1 }
    : { ...flight });
  assert.equal(searchFlights({ destinationId: 'mars', passengers: 1, catalog }).length, 1);
  assert.equal(searchFlights({ destinationId: 'mars', passengers: 2, catalog }).length, 0);
  const validation = validateBooking({
    flight: catalog.find(flight => flight.id === 'mars'),
    fareClass: 'economy',
    passengers: 2
  });
  assert.equal(validation.valid, false);
  assert.match(validation.errors.join(' '), /Недостаточно мест/);
});

test('цены маршрута зависят от пары точек и сохраняют земные тарифы', () => {
  const earthMars = createRouteFlight('earth', 'mars');
  const marsEarth = createRouteFlight('mars', 'earth');
  const venusMars = createRouteFlight('venus', 'mars');

  assert.deepEqual(earthMars.prices, findFlightById('mars').prices);
  assert.deepEqual(marsEarth.prices, earthMars.prices);
  assert.deepEqual(venusMars.prices, { economy: 4400, business: 8000, vip: 15900 });
  assert.equal(venusMars.durationDays, 45);
  assert.equal(createRouteFlight('mars', 'mars'), undefined);
  assert.equal(createRouteFlight('pluto', 'mars'), undefined);
});

test('расчёт использует динамические цены выбранного маршрута', () => {
  const route = createRouteFlight('venus', 'mars');
  assert.equal(getTotalPrice({
    flight: route,
    fareClass: 'business',
    passengers: 2,
    extras: { spaceMenu: true }
  }), (8000 + 90) * 2);
});
