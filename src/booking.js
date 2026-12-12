import { flights, findFlightById } from "./flights.js";

export const MAX_PASSENGERS = 4;

export const extrasCatalog = {
  panoramicSeat: { name: "Панорамное место", price: 150 },
  spaceMenu: { name: "Космическое меню", price: 90 },
  zeroG: { name: "Zero-G Experience", price: 400 }
};

export const fareClasses = {
  economy: "Эконом",
  business: "Бизнес",
  vip: "VIP"
};

/**
 * Допустимо целое число пассажиров от 1 до MAX_PASSENGERS включительно.
 */
export function validatePassengerCount(passengers) {
  return Number.isInteger(passengers) && passengers >= 1 && passengers <= MAX_PASSENGERS;
}

/**
 * Ищет направление по id или все направления при destinationId === "all".
 * sortBy: "price" (эконом по возрастанию), "duration" (длительность по возрастанию)
 * или "none". Возвращаемый массив новый — исходные данные не сортируются на месте.
 */
export function searchFlights({ destinationId, passengers, sortBy = "none" } = {}) {
  if (!validatePassengerCount(passengers)) return [];

  const results = flights.filter(flight =>
    (destinationId === "all" || flight.id === destinationId) && flight.availableSeats >= passengers
  );

  if (sortBy === "departure") return results.sort((a, b) => a.departureTimeUtc.localeCompare(b.departureTimeUtc));

  if (sortBy === "price") {
    return [...results].sort((a, b) => a.prices.economy - b.prices.economy);
  }
  if (sortBy === "duration") {
    return [...results].sort((a, b) => a.durationDays - b.durationDays);
  }
  return [...results];
}

/**
 * Считает цену в SC. extras — объект с boolean-флагами:
 * { panoramicSeat: true, spaceMenu: true, zeroG: false }.
 * Каждая выбранная услуга тарифицируется на одного пассажира.
 *
 * Выбрасывает понятную ошибку при неизвестном рейсе/тарифе, неверном числе
 * пассажиров или некорректном формате дополнительных услуг.
 */
export function getTotalPrice({ flight, fareClass, passengers, extras = {} } = {}) {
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

  return (canonicalFlight.prices[fareClass] + extrasPricePerPassenger) * passengers;
}

/**
 * Проверяет данные будущего бронирования.
 * Возвращает { valid: boolean, errors: string[] }; не выбрасывает ошибки
 * из-за обычных ошибок пользовательского ввода.
 */
export function validateBooking({ flight, fareClass, passengers } = {}) {
  const errors = [];
  const canonicalFlight = flight?.id ? findFlightById(flight.id) : undefined;

  if (!canonicalFlight) {
    errors.push("Выбранное направление не найдено.");
  }

  if (!Object.hasOwn(fareClasses, fareClass)) {
    errors.push("Выбран недопустимый тариф.");
  }

  if (!validatePassengerCount(passengers)) {
    errors.push(`Выберите количество пассажиров: от 1 до ${MAX_PASSENGERS}.`);
  } else if (canonicalFlight && canonicalFlight.availableSeats < passengers) {
    errors.push(`Недостаточно мест: доступно ${canonicalFlight.availableSeats}, пассажиров — ${passengers}.`);
  }

  return { valid: errors.length === 0, errors };
}
