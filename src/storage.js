/**
 * Заготовка для этапа 3.
 * Здесь позднее появятся функции сохранения и чтения демонстрационного бронирования.
 * Сейчас модуль намеренно не реализует сценарий бронирования.
 */

export const STORAGE_KEYS = Object.freeze({
  booking: "astrosales.booking",
});

// Интерфейс оставлен минимальным, чтобы следующий этап мог согласовать контракт.
export function isStorageAvailable() {
  return typeof globalThis.localStorage !== "undefined";
}
