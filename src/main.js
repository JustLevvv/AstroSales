import {
  cabinSeats,
  occupiedSeats,
  assignSeats,
  SEAT_SELECTION_PRICE,
} from "./seats.js";
import { flights } from "./flights.js";
import {
  searchFlights,
  validatePassengerCount,
  validateBooking,
  getTotalPrice,
  fareClasses,
  extrasCatalog,
  MAX_PASSENGERS,
  routePoints,
  createRouteFlight,
} from "./booking.js";
import { getBookings, saveBooking, removeBooking } from "./storage.js";

const formatPrice = (value) => new Intl.NumberFormat("ru-RU").format(value);
const formatTravelDays = (days) =>
  `${days} ${days === 1 ? "день" : days >= 2 && days <= 4 ? "дня" : "дней"}`;
const money = (value) => `${formatPrice(value)} SC`;

function formatDeparture(dateString, timeString) {
  if (!dateString || !Number.isFinite(Date.parse(dateString)))
    return `${timeString} UTC (старое бронирование)`;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(dateString));
}
function fact(label, value) {
  const node = element("div", undefined, "flight-fact");
  node.append(element("span", label), element("strong", value));
  return node;
}

function createDestinationOption(point) {
  const option = document.createElement("option");
  option.value = point.id;
  option.textContent = point.name;
  return option;
}

function createDestinationCard(flight) {
  const card = document.createElement("article");
  card.className = "destination-card";
  card.dataset.destinationId = flight.id;

  const art = document.createElement("div");
  art.className = "destination-art";
  art.setAttribute("aria-hidden", "true");

  const planet = document.createElement("img");
  planet.className = "planet-card";
  planet.src = `./assets/planets/${flight.id}.svg`;
  planet.alt = "";
  planet.width = 256;
  planet.height = 256;
  planet.loading = "lazy";
  planet.addEventListener(
    "error",
    () => {
      const fallback = document.createElement("span");
      fallback.className = "planet-card planet-fallback";
      planet.replaceWith(fallback);
    },
    { once: true },
  );
  art.append(planet);

  const content = document.createElement("div");
  content.className = "destination-content";

  const type = document.createElement("p");
  type.className = "destination-type";
  type.textContent = flight.objectType;

  const title = document.createElement("h3");
  title.textContent = flight.name;

  const tagline = document.createElement("p");
  tagline.className = "tagline";
  tagline.textContent = flight.description;

  const meta = document.createElement("div");
  meta.className = "destination-meta";

  const duration = document.createElement("span");
  duration.textContent = "В пути";
  const durationValue = document.createElement("strong");
  durationValue.textContent = formatTravelDays(flight.durationDays);
  duration.append(durationValue);

  const price = document.createElement("span");
  price.textContent = "Стоимость";
  const priceValue = document.createElement("strong");
  priceValue.className = "price";
  priceValue.textContent = `от ${formatPrice(flight.prices.economy)} SC`;
  price.append(priceValue);

  meta.append(duration, price);

  const button = document.createElement("button");
  button.className = "button button-secondary choose-destination";
  button.type = "button";
  button.dataset.destinationId = flight.id;
  button.textContent = "Выбрать направление";
  button.setAttribute("aria-label", `Выбрать направление ${flight.name}`);

  content.append(type, title, tagline, meta, button);
  card.append(art, content);
  return card;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function createBookingId(destinationId) {
  const prefix = String(destinationId).slice(0, 5).toUpperCase();
  if (globalThis.crypto?.getRandomValues) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return `SS-${prefix}-${buffer[0].toString(36).slice(0, 6).toUpperCase()}`;
  }
  return `SS-${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function init() {
  const ids = [
    "destination",
    "origin",
    "passengers",
    "search-form",
    "destinations-grid",
    "results",
    "results-section",
    "results-title",
    "results-context",
    "no-results",
    "sort-select",
    "booking-modal",
    "booking-summary",
    "extras-options",
    "booking-confirm",
    "booking-cancel",
    "booking-passengers",
    "booking-error",
    "total-price",
    "my-tickets-section",
    "ticket-list",
    "empty-tickets",
    "status-message",
    "flight-card-template",
    "seat-map",
    "seat-help",
    "seat-summary",
    "ticket-status",
  ];
  const ui = Object.fromEntries(
    ids.map((id) => [id, document.getElementById(id)]),
  );
  const missing = ids.filter((id) => !ui[id]);
  if (missing.length) {
    console.error(
      `SpaceSales: отсутствуют обязательные элементы: ${missing.join(", ")}`,
    );
    return;
  }

  const modal = ui["booking-modal"];
  const radios = [...modal.querySelectorAll('input[name="fare"]')];
  const template = ui["flight-card-template"].content;
  if (
    !template ||
    ![
      ".flight-card",
      ".flight-route",
      ".flight-details",
      ".flight-fares",
      ".select-ticket",
    ].every((selector) => template.querySelector(selector)) ||
    Object.keys(fareClasses).some(
      (key) => !radios.some((radio) => radio.value === key),
    )
  ) {
    console.error("SpaceSales: неполный шаблон рейса или набор тарифов.");
    return;
  }

  let lastSearch = null;
  let selectedFlight = null;
  let highlightedBookingId = null;
  let selectedSeats = [];
  const fareSelections = new Map();

  const status = (message, error = false) => {
    ui["status-message"].textContent = message;
    ui["status-message"].classList.toggle("is-error", error);
    ui["status-message"].classList.toggle(
      "is-success",
      Boolean(message) && !error,
    );
  };

  const modalError = (message) => {
    ui["booking-error"].textContent = message;
  };

  const ticketStatus = (message, error = false) => {
    ui["ticket-status"].textContent = message;
    ui["ticket-status"].classList.toggle("is-error", error);
  };

  function getRuntimeFlights() {
    try {
      const bookedByDestination = getBookings().reduce((map, booking) => {
        map.set(
          booking.destinationId,
          (map.get(booking.destinationId) ?? 0) + booking.passengers,
        );
        return map;
      }, new Map());
      return flights.map((flight) => ({
        ...flight,
        availableSeats: Math.max(
          0,
          flight.availableSeats - (bookedByDestination.get(flight.id) ?? 0),
        ),
      }));
    } catch (error) {
      status(error.message, true);
      return flights.map((flight) => ({ ...flight }));
    }
  }

  function getRuntimeRoute(originId, destinationId) {
    return createRouteFlight(originId, destinationId, getRuntimeFlights());
  }

  function syncSelectionFromCard(destinationId) {
    if (ui.origin.value === destinationId) ui.origin.value = "earth";
    ui.destination.value = destinationId;
    syncRouteOptions();
    ui["search-form"].scrollIntoView({ behavior: "smooth", block: "center" });
    ui.destination.focus({ preventScroll: true });
  }

  ui.origin.append(
    ...routePoints
      .filter((point) => point.id !== "earth")
      .map(createDestinationOption),
  );
  ui.destination.append(...routePoints.map(createDestinationOption));

  function syncRouteOptions(changedSelect) {
    for (const option of ui.destination.options)
      option.disabled = option.value === ui.origin.value;
    for (const option of ui.origin.options)
      option.disabled = option.value === ui.destination.value;

    if (ui.origin.value === ui.destination.value) {
      const fallback = [
        ...(changedSelect === ui.origin
          ? ui.destination.options
          : ui.origin.options),
      ].find(
        (option) =>
          option.value &&
          option.value !==
            (changedSelect === ui.origin
              ? ui.origin.value
              : ui.destination.value),
      );
      if (fallback)
        (changedSelect === ui.origin ? ui.destination : ui.origin).value =
          fallback.value;
    }
  }

  ui.origin.addEventListener("change", () => syncRouteOptions(ui.origin));
  ui.destination.addEventListener("change", () =>
    syncRouteOptions(ui.destination),
  );
  syncRouteOptions();
  ui["destinations-grid"].append(...flights.map(createDestinationCard));
  ui["destinations-grid"].addEventListener("click", (event) => {
    const card = event.target.closest(".destination-card");
    if (!card) return;
    syncSelectionFromCard(card.dataset.destinationId);
  });

  ui["no-results"].querySelector("p").textContent =
    "К сожалению, подходящих космических рейсов нет. Попробуйте изменить количество пассажиров или выбрать другое направление";

  function renderResults() {
    if (!lastSearch) return;
    const route = getRuntimeRoute(
      lastSearch.originId,
      lastSearch.destinationId,
    );
    const results = route
      ? searchFlights({
          destinationId: route.id,
          passengers: lastSearch.passengers,
          catalog: [route],
        })
      : [];

    ui["results-title"].textContent = route
      ? `${route.routeOriginName} → ${route.routeDestinationName}`
      : "Результаты поиска";
    ui["results-context"].textContent =
      `Найдено: ${results.length} · Пассажиров: ${lastSearch.passengers}. Тариф рассчитан для выбранного маршрута, суммы указаны в SC (Space Credits), время вашего устройства (${Intl.DateTimeFormat().resolvedOptions().timeZone}).`;
    ui.results.replaceChildren();
    ui["no-results"].hidden = results.length !== 0;

    for (const flight of results) {
      const card = template.cloneNode(true);
      card
        .querySelector(".flight-route")
        .append(
          element(
            "h3",
            `${flight.routeOriginName} → ${flight.routeDestinationName}`,
          ),
          element("p", flight.objectType, "flight-type"),
          element("p", flight.spacecraft),
        );
      card
        .querySelector(".flight-details")
        .append(
          fact(
            "Отправление",
            formatDeparture(flight.departureDateUtc, flight.departureTimeUtc),
          ),
          fact("В пути", formatTravelDays(flight.durationDays)),
          fact("Свободных мест", String(flight.availableSeats)),
        );
      const fares = card.querySelector(".flight-fares");
      fares.append(
        element("p", "Выберите класс · за пассажира", "fare-caption"),
      );
      const choices = element("div", undefined, "flight-fare-choices");
      let chosen = fareSelections.get(flight.id) ?? "economy";
      for (const [key, name] of Object.entries(fareClasses)) {
        const label = element("label", undefined, "flight-fare-choice");
        const radio = element("input");
        radio.type = "radio";
        radio.name = `flight-fare-${flight.id}`;
        radio.value = key;
        radio.checked = chosen === key;
        radio.addEventListener("change", () => {
          chosen = key;
          fareSelections.set(flight.id, key);
        });
        const info = element("span");
        info.append(
          element("strong", name),
          element("small", money(flight.prices[key])),
        );
        label.append(radio, info);
        choices.append(label);
      }
      fares.append(choices);
      card
        .querySelector(".select-ticket")
        .addEventListener("click", () => openBooking(flight, chosen));
      ui.results.append(card);
    }
  }

  ui["search-form"].addEventListener("submit", (event) => {
    event.preventDefault();
    const passengers = Number(ui.passengers.value);
    const originValid = routePoints.some(
      (point) => point.id === ui.origin.value,
    );
    const destinationValid = routePoints.some(
      (point) => point.id === ui.destination.value,
    );
    const routeValid =
      originValid &&
      destinationValid &&
      ui.origin.value !== ui.destination.value;
    const countValid = validatePassengerCount(passengers);

    if (!routeValid || !countValid) {
      const message = !routeValid
        ? "Выберите разные пункты отправления и назначения."
        : "Выберите количество пассажиров от 1 до 4.";
      status(message, true);
      ui.origin.setAttribute("aria-invalid", String(!routeValid));
      ui.destination.setAttribute("aria-invalid", String(!routeValid));
      ui.passengers.setAttribute("aria-invalid", String(!countValid));
      ui[!routeValid ? "destination" : "passengers"].focus();
      return;
    }

    lastSearch = {
      originId: ui.origin.value,
      destinationId: ui.destination.value,
      passengers,
    };
    ui.origin.removeAttribute("aria-invalid");
    ui.destination.removeAttribute("aria-invalid");
    ui.passengers.removeAttribute("aria-invalid");
    status("");
    renderResults();
    ui["results-section"].scrollIntoView({ behavior: "smooth" });
  });

  ui["sort-select"].addEventListener("change", renderResults);

  function draft() {
    return {
      flight: selectedFlight,
      fareClass: radios.find((radio) => radio.checked)?.value,
      passengers: Number(ui["booking-passengers"].value),
      selectedSeats: [...selectedSeats],
      extras: Object.fromEntries(
        [...ui["extras-options"].querySelectorAll("input")].map((input) => [
          input.value,
          input.checked,
        ]),
      ),
    };
  }

  function renderSeats() {
    const base = flights.find((f) => f.id === selectedFlight.id);
    const count = Number(ui["booking-passengers"].value);
    const occupied = occupiedSeats(base, getBookings());
    selectedSeats = selectedSeats
      .filter((s) => !occupied.has(s))
      .slice(0, count);
    ui["seat-help"].textContent =
      `Конкретное место — ${SEAT_SELECTION_PRICE} SC. Остальные места назначаются бесплатно. Схема условная, общая для всех тарифов.`;
    ui["seat-map"].replaceChildren();
    for (const seat of cabinSeats(base)) {
      const taken = occupied.has(seat),
        selected = selectedSeats.includes(seat);
      const btn = element(
        "button",
        `${taken ? "× " : selected ? "✓ " : ""}${seat}`,
        "seat-button",
      );
      btn.type = "button";
      btn.disabled = taken || (!selected && selectedSeats.length >= count);
      btn.setAttribute("aria-pressed", String(selected));
      btn.setAttribute(
        "aria-label",
        `Место ${seat}${taken ? ", занято" : selected ? ", выбрано" : ""}`,
      );
      btn.classList.toggle("seat-taken", taken);
      btn.addEventListener("click", () => {
        selectedSeats = selected
          ? selectedSeats.filter((s) => s !== seat)
          : [...selectedSeats, seat];
        updateBooking();
        [...ui["seat-map"].children]
          .find((b) => b.dataset.seat === seat)
          ?.focus();
      });
      btn.dataset.seat = seat;
      ui["seat-map"].append(btn);
    }
    ui["seat-summary"].textContent =
      `Выбрано ${selectedSeats.length} из ${count} · Доплата ${money(selectedSeats.length * SEAT_SELECTION_PRICE)}`;
  }
  function updateBooking() {
    if (!selectedFlight) return;
    try {
      renderSeats();
    } catch (error) {
      modalError(error.message);
      ui["booking-confirm"].disabled = true;
      return;
    }
    const data = draft();
    const validation = validateBooking(data);

    ui["booking-summary"].replaceChildren(
      element(
        "h3",
        `${selectedFlight.routeOriginName} → ${selectedFlight.routeDestinationName}`,
      ),
      element(
        "p",
        `${selectedFlight.spacecraft} · ${formatDeparture(selectedFlight.departureDateUtc, selectedFlight.departureTimeUtc)}`,
      ),
      element(
        "p",
        `В пути: ${formatTravelDays(selectedFlight.durationDays)} · Свободных мест сейчас: ${selectedFlight.availableSeats}`,
      ),
      element(
        "p",
        `Пассажиров: ${data.passengers} · ${fareClasses[data.fareClass] ?? "Не выбран"} · ${money(selectedFlight.prices[data.fareClass] ?? 0)} / чел.`,
      ),
    );

    ui["booking-confirm"].disabled = true;
    ui["total-price"].textContent = "—";
    modalError(validation.errors.join(" "));
    if (!validation.valid) return;

    try {
      ui["total-price"].textContent = money(getTotalPrice(data));
      ui["booking-confirm"].disabled = false;
    } catch (error) {
      modalError(error.message);
    }
  }

  function openBooking(flight, fareClass) {
    if (!flight || flight.availableSeats < 1) {
      status(
        "Свободные места закончились. Попробуйте выбрать другой рейс.",
        true,
      );
      return;
    }
    selectedFlight = getRuntimeRoute(
      flight.routeOriginId,
      flight.routeDestinationId,
    );
    if (!selectedFlight || selectedFlight.availableSeats < 1) {
      status("Свободные места закончились.", true);
      return;
    }
    flight = selectedFlight;
    selectedSeats = [];
    ui["booking-passengers"].replaceChildren();
    const limit = Math.min(MAX_PASSENGERS, flight.availableSeats);
    for (let n = 1; n <= limit; n++) {
      const option = element("option", String(n));
      option.value = String(n);
      ui["booking-passengers"].append(option);
    }
    const preferredPassengers = Math.min(lastSearch?.passengers ?? 1, limit);
    ui["booking-passengers"].value = String(preferredPassengers);

    for (const radio of radios) {
      radio.checked = radio.value === fareClass;
      radio.closest("label").querySelector(".fare-top small").textContent =
        `${money(flight.prices[radio.value])} / чел.`;
    }

    ui["extras-options"].replaceChildren();
    for (const [key, extra] of Object.entries(extrasCatalog)) {
      if (key === "panoramicSeat") continue;
      const label = element("label", undefined, "extra-option");
      const checkbox = element("input");
      checkbox.type = "checkbox";
      checkbox.name = "extras";
      checkbox.value = key;
      const details = element("span");
      details.append(
        element("strong", extra.name),
        element("small", "На каждого пассажира"),
      );
      label.append(checkbox, details, element("b", `+${money(extra.price)}`));
      ui["extras-options"].append(label);
    }

    updateBooking();
    modal.showModal();
  }

  modal.addEventListener("change", () => {
    if (!selectedFlight) return;
    const freshFlight = getRuntimeRoute(
      selectedFlight.routeOriginId,
      selectedFlight.routeDestinationId,
    );
    if (freshFlight) selectedFlight = freshFlight;
    updateBooking();
  });

  ui["booking-cancel"].addEventListener("click", () => modal.close());
  modal.addEventListener("close", () => {
    selectedFlight = null;
    modalError("");
  });

  function renderTickets(targetId = null) {
    const list = ui["ticket-list"];
    list.replaceChildren();
    try {
      const bookings = getBookings();
      ui["empty-tickets"].hidden = bookings.length !== 0;

      for (const booking of bookings.slice().reverse()) {
        const card = element("article", undefined, "ticket-card");
        if (booking.id === targetId || booking.id === highlightedBookingId) {
          card.classList.add("ticket-card-highlight");
        }

        const extras = Object.entries(booking.extras)
          .filter(
            ([key, enabled]) => enabled && Object.hasOwn(extrasCatalog, key),
          )
          .map(([key]) => extrasCatalog[key].name);

        const header = element("div", undefined, "ticket-card-header");
        header.append(
          element(
            "h3",
            booking.originName
              ? `${booking.originName} → ${booking.destinationName}`
              : booking.destinationName,
          ),
          element("p", `Бронирование: ${booking.id}`, "ticket-id"),
        );

        const details = element("div", undefined, "ticket-card-details");
        details.append(
          element("p", `${booking.ship}`),
          element(
            "p",
            `Отправление: ${formatDeparture(booking.departureDateUtc, booking.departureTime)}`,
          ),
          element("p", `В пути: ${formatTravelDays(booking.travelDays)}`),
          element(
            "p",
            `Пассажиров: ${booking.passengers} · ${fareClasses[booking.fareClass]}`,
          ),
          element(
            "p",
            `Места: ${booking.seats?.join(", ") || "Не указаны (старый билет)"}`,
          ),
          element("p", `Услуги: ${extras.join(", ") || "Нет"}`),
          element("p", `Оформлено: ${formatDeparture(booking.createdAt, "—")}`),
        );

        const footer = element("div", undefined, "ticket-card-footer");
        footer.append(
          element("strong", money(booking.totalPrice), "ticket-total"),
          element("p", "SC — демонстрационные Space Credits.", "ticket-note"),
        );

        const actions = element("div", undefined, "ticket-actions");
        const cancelButton = element(
          "button",
          "Отменить билет",
          "button ticket-cancel",
        );
        cancelButton.type = "button";
        const confirmation = element("div", undefined, "ticket-confirmation");
        confirmation.hidden = true;
        const yes = element("button", "Да, отменить", "button ticket-cancel");
        yes.type = "button";
        const no = element(
          "button",
          "Оставить билет",
          "button button-secondary",
        );
        no.type = "button";
        confirmation.append(
          element("p", "Отменить бронирование? Места снова станут доступны."),
          yes,
          no,
        );
        cancelButton.addEventListener("click", () => {
          confirmation.hidden = false;
          cancelButton.hidden = true;
          yes.focus();
        });
        no.addEventListener("click", () => {
          confirmation.hidden = true;
          cancelButton.hidden = false;
          cancelButton.focus();
        });
        yes.addEventListener("click", () => {
          try {
            removeBooking(booking.id);
            highlightedBookingId = null;
            renderResults();
            renderTickets();
            ticketStatus(`Билет ${booking.id} отменён. Места возвращены.`);
          } catch (error) {
            ticketStatus(error.message, true);
          }
        });
        actions.append(cancelButton, confirmation);

        card.append(header, details, footer, actions);
        list.append(card);
      }

      if (targetId || highlightedBookingId) {
        const highlightedCard = list.querySelector(".ticket-card-highlight");
        if (highlightedCard)
          highlightedCard.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
      }
    } catch (error) {
      ui["empty-tickets"].hidden = true;
      list.append(element("p", error.message));
      status(error.message, true);
    }
  }

  ui["booking-confirm"].addEventListener("click", () => {
    if (!selectedFlight) return;
    const currentFlight = getRuntimeRoute(
      selectedFlight.routeOriginId,
      selectedFlight.routeDestinationId,
    );
    if (!currentFlight) {
      modalError("Рейс больше недоступен. Попробуйте выполнить поиск заново.");
      return;
    }

    selectedFlight = currentFlight;
    const data = draft();
    const validation = validateBooking(data);
    if (!validation.valid) {
      modalError(validation.errors.join(" "));
      updateBooking();
      return;
    }

    try {
      const seats = assignSeats(
        flights.find((f) => f.id === selectedFlight.id),
        getBookings(),
        data.selectedSeats,
        data.passengers,
      );
      const booking = {
        id: createBookingId(selectedFlight.routeDestinationId),
        destinationId: selectedFlight.id,
        destinationName: selectedFlight.name,
        originId: selectedFlight.routeOriginId,
        originName: selectedFlight.routeOriginName,
        routeDestinationId: selectedFlight.routeDestinationId,
        ship: selectedFlight.spacecraft,
        travelDays: selectedFlight.durationDays,
        departureTime: selectedFlight.departureTimeUtc,
        departureDateUtc: selectedFlight.departureDateUtc,
        passengers: data.passengers,
        fareClass: data.fareClass,
        farePrice: selectedFlight.prices[data.fareClass],
        extras: data.extras,
        seats,
        selectedSeats: data.selectedSeats,
        totalPrice: getTotalPrice(data),
        createdAt: new Date().toISOString(),
      };
      saveBooking(booking);
      highlightedBookingId = booking.id;
      ui["booking-confirm"].disabled = true;
      modal.close();
      renderResults();
      renderTickets(booking.id);
      ticketStatus(
        `Билет ${booking.id} оформлен. Путешествие добавлено в ваш список.`,
      );
      status(
        `Бронирование ${booking.id} оформлено. Реальная оплата не производится.`,
      );
      location.hash = "#my-tickets-section";
      ui["my-tickets-section"].scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } catch (error) {
      modalError(error.message);
    }
  });

  for (const link of document.querySelectorAll(
    'a[href="#my-tickets-section"]',
  )) {
    link.addEventListener("click", () => renderTickets());
  }

  window.addEventListener("hashchange", () => {
    if (location.hash === "#my-tickets-section") renderTickets();
  });

  window.addEventListener("storage", () => {
    renderResults();
    renderTickets();
    if (selectedFlight) {
      selectedFlight = getRuntimeRoute(
        selectedFlight.routeOriginId,
        selectedFlight.routeDestinationId,
      );
      updateBooking();
    }
  });

  lastSearch = null;
  ui.results.replaceChildren();
  ui["no-results"].hidden = true;
  renderTickets();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
