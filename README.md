# AstroSales

AstroSales — учебный шуточный аналог агрегатора путешествий, посвящённый космическим направлениям.

> Все направления, расписания, цены, вместимость и услуги в проекте вымышлены. Это демонстрационные данные, а не реальные рейсы SpaceX и не реальные характеристики Starship. Единственный корабль, упоминаемый в проекте, — SpaceX Starship.

## Требования

- Node.js 18 или новее (используются ES Modules и встроенный `node:test`).
- Внешние зависимости не требуются.

## Установка и запуск

Клонируйте/скачайте репозиторий, перейдите в его корневую папку и выполните:

```bash
npm install
npm test
npm start
```

`npm install` не устанавливает сторонние пакеты, но подготавливает npm-проект. После запуска откройте <http://127.0.0.1:3000>.

Для другого порта задайте переменную окружения `PORT`, например:

```bash
PORT=8080 npm start
```

## Структура

```text
astrosales/
├── index.html
├── styles.css
├── package.json
├── server.js
├── README.md
├── .gitignore
├── src/
│   ├── flights.js
│   ├── booking.js
│   ├── storage.js
│   └── main.js
├── tests/
│   ├── flights.test.js
│   └── booking.test.js
├── docs/
│   └── API.md
└── demo/
    ├── screenshots/
    └── test-summary.md
```

## Контракт данных и функций

Подробное описание полей и сигнатур находится в [docs/API.md](docs/API.md).

- `flights` — массив пяти направлений.
- `findFlightById(destinationId)` — поиск направления по стабильному `id`.
- `validatePassengerCount(passengers)` — проверка числа пассажиров (1–4).
- `searchFlights({ destinationId, passengers, sortBy })` — поиск с проверкой мест.
- `getTotalPrice({ flight, fareClass, passengers, extras })` — расчёт полной цены в SC.
- `validateBooking({ flight, fareClass, passengers })` — проверка будущего бронирования.

Идентификаторы тарифов: `economy`, `business`, `vip`. Идентификаторы дополнительных услуг: `panoramicSeat`, `spaceMenu`, `zeroG`.

## Границы этапа 1

На этом этапе созданы структура проекта, демонстрационные данные, чистые функции бизнес-логики и автоматические тесты. Полноценный интерфейс, процесс бронирования и сохранение бронирования в LocalStorage не реализованы намеренно.
