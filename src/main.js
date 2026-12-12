import { flights } from "./flights.js";

const destinationSelect = document.querySelector("#destination");
const originSelect = document.querySelector("#origin");
const destinationsGrid = document.querySelector("#destinations-grid");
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
  const planet = document.createElement("span");
  planet.className = "planet-card";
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
  tagline.textContent = flight.tagline;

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

const options = document.createDocumentFragment();
const cards = document.createDocumentFragment();
for (const flight of flights) {
  const originOption = document.createElement("option");
  originOption.value = flight.id;
  originOption.textContent = flight.name;
  originSelect.append(originOption);
  options.append(createDestinationOption(flight));
  cards.append(createDestinationCard(flight));
}
destinationSelect.append(options);
destinationsGrid.append(cards);

destinationsGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".choose-destination");
  if (!button) return;
  destinationSelect.value = button.dataset.destinationId;
  document.querySelector("#search-form").scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => destinationSelect.focus(), 450);
});

console.info(`SpaceSales: интерфейс подготовлен для ${flights.length} направлений.`);
