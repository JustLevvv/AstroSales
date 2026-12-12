/**
 * Все рейсы и параметры ниже вымышлены и предназначены только для учебной демонстрации.
 * Единственный корабль проекта — SpaceX Starship; данные не описывают реальные рейсы
 * или реальные характеристики SpaceX.
 */

export const flights = [
  {
    id: "moon",
    name: "Луна",
    objectType: "спутник Земли",
    description: "Короткое путешествие к ближайшему естественному спутнику Земли.",
    feature: "Наблюдайте Землю с необычной перспективы.",
    tagline: "Маленький шаг для человека, большой отпуск для вас.",
    durationDays: 3,
    departureTimeUtc: "09:00",
    departureDateUtc: "2027-04-05T09:00:00Z",
    spacecraft: "SpaceX Starship",
    availableSeats: 12,
    prices: { economy: 2900, business: 5200, vip: 9900 }
  },
  {
    id: "venus",
    name: "Венера",
    objectType: "планета",
    description: "Путешествие к условной орбитальной станции над одной из самых необычных планет Солнечной системы.",
    feature: "Маршрут не предусматривает туристическую высадку на поверхность.",
    tagline: "Красиво снаружи. Очень жарко внутри планеты.",
    durationDays: 45,
    departureTimeUtc: "11:30",
    departureDateUtc: "2027-04-08T11:30:00Z",
    spacecraft: "SpaceX Starship",
    availableSeats: 8,
    prices: { economy: 14500, business: 25900, vip: 49000 }
  },
  {
    id: "mars",
    name: "Марс",
    objectType: "планета",
    description: "Путешествие к красной планете — классика межпланетного туризма.",
    feature: "На Марсе находится крупнейший известный вулкан Солнечной системы — Олимп.",
    tagline: "Красная планета. Красивые перспективы.",
    durationDays: 90,
    departureTimeUtc: "14:00",
    departureDateUtc: "2027-04-12T14:00:00Z",
    spacecraft: "SpaceX Starship",
    availableSeats: 18,
    prices: { economy: 18900, business: 33900, vip: 64900 }
  },
  {
    id: "europa",
    name: "Европа",
    objectType: "спутник Юпитера",
    description: "Дальняя экспедиция к ледяному спутнику газового гиганта.",
    feature: "Под ледяной корой Европы, вероятно, скрывается глобальный океан.",
    tagline: "Океан, который скрывается подо льдом.",
    durationDays: 180,
    departureTimeUtc: "16:30",
    departureDateUtc: "2027-04-18T16:30:00Z",
    spacecraft: "SpaceX Starship",
    availableSeats: 5,
    prices: { economy: 39900, business: 71900, vip: 129000 }
  },
  {
    id: "titan",
    name: "Титан",
    objectType: "спутник Сатурна",
    description: "Экспедиция к миру рек и озёр из жидких углеводородов.",
    feature: "Титан — единственный известный спутник с плотной атмосферой и устойчивыми озёрами на поверхности.",
    tagline: "Другой мир. Буквально.",
    durationDays: 120,
    departureTimeUtc: "19:00",
    departureDateUtc: "2027-04-15T19:00:00Z",
    spacecraft: "SpaceX Starship",
    availableSeats: 2,
    prices: { economy: 52000, business: 93900, vip: 169000 }
  }
];

/** Возвращает направление по стабильному идентификатору или undefined. */
export function findFlightById(destinationId) {
  return flights.find((flight) => flight.id === destinationId);
}
