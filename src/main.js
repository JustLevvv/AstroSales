import { flights } from "./flights.js";
import { searchFlights, validatePassengerCount, validateBooking, getTotalPrice, fareClasses, extrasCatalog, MAX_PASSENGERS } from "./booking.js";
import { getBookings, saveBooking } from "./storage.js";

const formatPrice = (value) => new Intl.NumberFormat("ru-RU").format(value);

function createDestinationOption(flight) {
  const option = document.createElement("option");
  option.value = flight.id;
  option.textContent = `${flight.name} — от ${formatPrice(flight.prices.economy)} SC`;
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
  planet.width = 256; planet.height = 256;
  planet.loading = "lazy";
  planet.addEventListener("error", () => { const fallback = document.createElement("span"); fallback.className = "planet-card planet-fallback"; planet.replaceWith(fallback); }, { once: true });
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
  durationValue.textContent = `${flight.durationDays} ${flight.durationDays === 3 ? "дня" : "дней"}`;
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
const money = value => `${formatPrice(value)} SC`;

function init() {
  const ids = ['destination','origin','passengers','search-form','destinations-grid','results','results-section','results-title','results-context','no-results','sort-select','booking-modal','booking-summary','extras-options','booking-confirm','booking-cancel','booking-passengers','booking-error','total-price','my-tickets-section','ticket-list','empty-tickets','status-message','flight-card-template'];
  const ui = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const missing = ids.filter(id => !ui[id]);
  if (missing.length) { console.error(`SpaceSales: отсутствуют обязательные элементы: ${missing.join(', ')}`); return; }
  const modal = ui['booking-modal'];
  const radios = [...modal.querySelectorAll('input[name="fare"]')];
  const template = ui['flight-card-template'].content;
  if (!template || !['.flight-card','.flight-route','.flight-details','.flight-fares','.select-ticket'].every(selector => template.querySelector(selector)) || Object.keys(fareClasses).some(key => !radios.some(r => r.value === key))) {
    console.error('SpaceSales: неполный шаблон рейса или набор тарифов.'); return;
  }
  let lastSearch = null;
  let selectedFlight = null;
  const status = (message, error = false) => {
    ui['status-message'].textContent = message;
    ui['status-message'].classList.toggle('is-error', error);
  };
  const modalError = message => { ui['booking-error'].textContent = message; };
  ui.destination.append(...flights.map(createDestinationOption));
  ui['destinations-grid'].append(...flights.map(createDestinationCard));
  ui['destinations-grid'].addEventListener('click', event => {
    const card = event.target.closest('.destination-card');
    if (!card) return;
    ui.destination.value = card.dataset.destinationId;
    ui['search-form'].scrollIntoView({ behavior: 'smooth', block: 'center' });
    ui.destination.focus({ preventScroll: true });
  });
  ui['no-results'].querySelector('p').textContent = 'К сожалению, подходящих космических рейсов нет. Попробуйте изменить количество пассажиров или выбрать другое направление';

  function renderResults() {
    if (!lastSearch) return;
    const results = searchFlights({ ...lastSearch, sortBy: ui['sort-select'].value });
    ui['results-title'].textContent = lastSearch.destinationId === 'all' ? 'Ближайшие рейсы' : 'Результаты поиска';
    ui['results-context'].textContent = `Найдено: ${results.length} · Пассажиров: ${lastSearch.passengers}. Демонстрационное расписание, UTC.`;
    ui.results.replaceChildren();
    ui['no-results'].hidden = results.length !== 0;
    for (const flight of results) {
      const card = template.cloneNode(true);
      card.querySelector('.flight-route').append(element('h3', flight.name), element('p', flight.objectType), element('p', flight.spacecraft));
      card.querySelector('.flight-details').append(element('p', `Отправление: ${flight.departureTimeUtc} UTC`), element('p', `В пути: ${flight.durationDays} дн.`), element('p', `Свободных мест: ${flight.availableSeats}`));
      const fares = card.querySelector('.flight-fares');
      for (const [key, name] of Object.entries(fareClasses)) {
        const button = element('button', `${name} · ${money(flight.prices[key])} / чел.`, 'button button-secondary');
        button.type = 'button';
        button.addEventListener('click', () => openBooking(flight, key));
        fares.append(button);
      }
      card.querySelector('.select-ticket').addEventListener('click', () => openBooking(flight, 'economy'));
      ui.results.append(card);
    }
  }
  ui['search-form'].addEventListener('submit', event => {
    event.preventDefault();
    const passengers = Number(ui.passengers.value);
    const directionValid = ui.destination.value === 'all' || flights.some(f => f.id === ui.destination.value);
    const countValid = validatePassengerCount(passengers);
    if (!directionValid || !countValid) {
      const message = !directionValid ? 'Выберите направление или вариант «Все направления».' : 'Выберите количество пассажиров от 1 до 4.';
      status(message, true);
      ui[!directionValid ? 'destination' : 'passengers'].focus();
      return;
    }
    lastSearch = { destinationId: ui.destination.value, passengers };
    status(''); renderResults();
    ui['results-section'].scrollIntoView({ behavior: 'smooth' });
  });
  ui['sort-select'].addEventListener('change', renderResults);

  function draft() {
    return { flight: selectedFlight, fareClass: radios.find(r => r.checked)?.value,
      passengers: Number(ui['booking-passengers'].value),
      extras: Object.fromEntries([...ui['extras-options'].querySelectorAll('input')].map(input => [input.value, input.checked])) };
  }
  function updateBooking() {
    if (!selectedFlight) return;
    const data = draft();
    const validation = validateBooking(data);
    ui['booking-summary'].replaceChildren(
      element('h3', selectedFlight.name),
      element('p', `${selectedFlight.spacecraft} · ${selectedFlight.departureTimeUtc} UTC · ${selectedFlight.durationDays} дн.`),
      element('p', `Пассажиров: ${data.passengers} · ${fareClasses[data.fareClass] ?? 'Не выбран'} · ${money(selectedFlight.prices[data.fareClass] ?? 0)} / чел.`));
    ui['booking-confirm'].disabled = true;
    ui['total-price'].textContent = '—';
    modalError(validation.errors.join(' '));
    if (!validation.valid) return;
    try { ui['total-price'].textContent = money(getTotalPrice(data)); ui['booking-confirm'].disabled = false; }
    catch (error) { modalError(error.message); }
  }
  function openBooking(flight, fareClass) {
    selectedFlight = flight;
    ui['booking-passengers'].replaceChildren();
    for (let n = 1; n <= MAX_PASSENGERS; n++) {
      const option = element('option', String(n)); option.value = String(n); ui['booking-passengers'].append(option);
    }
    ui['booking-passengers'].value = String(lastSearch.passengers);
    for (const radio of radios) {
      radio.checked = radio.value === fareClass;
      radio.closest('label').querySelector('.fare-top small').textContent = `${money(flight.prices[radio.value])} / чел.`;
    }
    ui['extras-options'].replaceChildren();
    for (const [key, extra] of Object.entries(extrasCatalog)) {
      const label = element('label', undefined, 'extra-option');
      const checkbox = element('input'); checkbox.type = 'checkbox'; checkbox.name = 'extras'; checkbox.value = key;
      const details = element('span'); details.append(element('strong', extra.name), element('small', 'На каждого пассажира'));
      label.append(checkbox, details, element('b', `+${money(extra.price)}`)); ui['extras-options'].append(label);
    }
    updateBooking(); modal.showModal();
  }
  modal.addEventListener('change', updateBooking);
  ui['booking-cancel'].addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => { selectedFlight = null; });
  ui['booking-confirm'].addEventListener('click', () => {
    if (!selectedFlight) return;
    const data = draft(); const validation = validateBooking(data);
    if (!validation.valid) { modalError(validation.errors.join(' ')); return; }
    try {
      const booking = { id: `SS-${crypto.randomUUID()}`, destinationId: selectedFlight.id, destinationName: selectedFlight.name,
        ship: selectedFlight.spacecraft, travelDays: selectedFlight.durationDays, departureTime: selectedFlight.departureTimeUtc,
        passengers: data.passengers, fareClass: data.fareClass, farePrice: selectedFlight.prices[data.fareClass], extras: data.extras,
        totalPrice: getTotalPrice(data), createdAt: new Date().toISOString() };
      saveBooking(booking);
      ui['booking-confirm'].disabled = true;
      modal.close(); renderTickets();
      status(`Бронирование ${booking.id} оформлено. Реальная оплата не производится.`);
      ui['status-message'].scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) { modalError(error.message); }
  });
  function renderTickets() {
    const list = ui['ticket-list']; list.replaceChildren();
    try {
      const bookings = getBookings();
      ui['empty-tickets'].hidden = bookings.length !== 0;
      for (const b of bookings.slice().reverse()) {
        const card = element('article', undefined, 'ticket-card');
        const extras = Object.entries(b.extras).filter(([key, enabled]) => enabled && Object.hasOwn(extrasCatalog, key)).map(([key]) => extrasCatalog[key].name);
        card.append(element('h3', b.destinationName), element('p', `Бронирование: ${b.id}`, 'ticket-id'),
          element('p', `${b.ship} · ${b.departureTime} UTC · ${b.travelDays} дн.`), element('p', `Пассажиров: ${b.passengers} · ${fareClasses[b.fareClass]}`),
          element('p', `Услуги: ${extras.join(', ') || 'Нет'}`), element('strong', money(b.totalPrice), 'ticket-total'));
        list.append(card);
      }
    } catch (error) { ui['empty-tickets'].hidden = true; list.append(element('p', error.message)); status(error.message, true); }
  }
  for (const link of document.querySelectorAll('a[href="#my-tickets-section"]')) link.addEventListener('click', renderTickets);
  window.addEventListener('hashchange', () => { if (location.hash === '#my-tickets-section') renderTickets(); });
  window.addEventListener('storage', renderTickets);
  lastSearch = { destinationId: 'all', passengers: 1 };
  renderResults();
  renderTickets();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
