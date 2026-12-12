import { SEAT_SELECTION_PRICE } from "./seats.js";
import { flights, findFlightById } from "./flights.js";

export const MAX_PASSENGERS = 4;

export const extrasCatalog = {
  panoramicSeat: { name: "Панорамное место", price: SEAT_SELECTION_PRICE },
  spaceMenu: { name: "Космическое меню", price: 90 },
  zeroG: { name: "Zero-G Experience", price: 400 }
};

export const fareClasses = {
  economy: "Эконом",
  business: "Бизнес",
  vip: "VIP"
};

export function validatePassengerCount(passengers) {
  return Number.isInteger(passengers) && passengers >= 1 && passengers <= MAX_PASSENGERS;
}

export function searchFlights({ destinationId, passengers, sortBy = "none", catalog = flights } = {}) {
  if (!validatePassengerCount(passengers)) return [];

  const results = catalog.filter(flight =>
    (destinationId === "all" || flight.id === destinationId) && flight.availableSeats >= passengers
  );

  if (sortBy === "departure") {
    return [...results].sort((a, b) => {
      const aValue = a.departureDateUtc ?? `${a.departureTimeUtc}`;
      const bValue = b.departureDateUtc ?? `${b.departureTimeUtc}`;
      return String(aValue).localeCompare(String(bValue));
    });
  }

  if (sortBy === "price") {
    return [...results].sort((a, b) => a.prices.economy - b.prices.economy);
  }

  if (sortBy === "duration") {
    return [...results].sort((a, b) => a.durationDays - b.durationDays);
  }

  return [...results];
}

export function getTotalPrice({ flight, fareClass, passengers, extras = {}, selectedSeats = [] } = {}) {
  if (!Object.hasOwn(fareClasses, fareClass)) {
    throw new TypeError(`Неизвестный тариф: ${String(fareClass)}`);
  }
  if (!validatePassengerCount(passengers)) {
    throw new RangeError(`Выберите количество пассажиров: от 1 до ${MAX_PASSENGERS}.`);
  }

  const canonicalFlight = flight?.id ? findFlightById(flight.id) : undefined;
  if (!canonicalFlight) {
    throw new TypeError("Неизвестное направление: передан некорректный рейс.");
  }

  if (extras === null || typeof extras !== "object" || Array.isArray(extras)) {
    throw new TypeError("Дополнительные услуги должны быть объектом с boolean-флагами.");
  }

  let extrasPricePerPassenger = 0;
  for (const [extraId, isSelected] of Object.entries(extras)) {
    if (!Object.hasOwn(extrasCatalog, extraId)) {
      throw new TypeError(`Неизвестная дополнительная услуга: ${extraId}`);
    }
    if (typeof isSelected !== "boolean") {
      throw new TypeError(`Для услуги ${extraId} необходимо указать true или false.`);
    }
    if (isSelected) extrasPricePerPassenger += extrasCatalog[extraId].price;
  }

  if (!Array.isArray(selectedSeats) || new Set(selectedSeats).size !== selectedSeats.length || selectedSeats.length > passengers || selectedSeats.some(s => typeof s !== 'string')) throw new Error('Некорректный выбор мест.');
  if (selectedSeats.length && extras.panoramicSeat) throw new Error('Нельзя одновременно выбрать конкретные места и прежнюю услугу панорамного места.');
  return (canonicalFlight.prices[fareClass] + extrasPricePerPassenger) * passengers + selectedSeats.length * SEAT_SELECTION_PRICE;
}

export function validateBooking({ flight, fareClass, passengers } = {}) {
  const errors = [];
  const canonicalFlight = flight?.id ? findFlightById(flight.id) : undefined;
  const availableSeats = Number.isFinite(flight?.availableSeats)
    ? flight.availableSeats
    : canonicalFlight?.availableSeats;

  if (!canonicalFlight) {
    errors.push("Выбранное направление не найдено.");
  }

  if (!Object.hasOwn(fareClasses, fareClass)) {
    errors.push("Выбран недопустимый тариф.");
  }

  if (!validatePassengerCount(passengers)) {
    errors.push(`Выберите количество пассажиров: от 1 до ${MAX_PASSENGERS}.`);
  } else if (canonicalFlight && availableSeats < passengers) {
    errors.push(`Недостаточно мест: доступно ${availableSeats}, пассажиров — ${passengers}.`);
  }

  return { valid: errors.length === 0, errors };
}
