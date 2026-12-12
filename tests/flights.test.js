import test from "node:test";
import assert from "node:assert/strict";
import { flights, findFlightById } from "../src/flights.js";

test("содержит пять направлений с уникальными id и одним кораблём", () => {
  assert.equal(flights.length, 5);
  assert.equal(new Set(flights.map((flight) => flight.id)).size, 5);
  assert.ok(flights.every((flight) => flight.spacecraft === "SpaceX Starship"));
});

test("поиск направления возвращает объект или undefined", () => {
  assert.equal(findFlightById("mars").name, "Марс");
  assert.equal(findFlightById("unknown"), undefined);
});

test("у Титана намеренно только два свободных места", () => {
  assert.equal(findFlightById("titan").availableSeats, 2);
});

test("каталог сохраняет контрольные тарифы Титана", () => {
  assert.deepEqual(findFlightById("titan").prices, {
    economy: 52000,
    business: 93900,
    vip: 169000
  });
});
