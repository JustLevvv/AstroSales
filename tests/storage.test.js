import test from 'node:test';
import assert from 'node:assert/strict';
import { getBookings, saveBooking, clearBookings, STORAGE_KEYS } from '../src/storage.js';
const booking = { id:'SS-test', destinationId:'mars', destinationName:'Марс', ship:'SpaceX Starship', travelDays:90, departureTime:'14:00', passengers:2, fareClass:'business', farePrice:33900, extras:{panoramicSeat:true,spaceMenu:true}, totalPrice:68280, createdAt:'2026-12-12T00:00:00Z' };
function mock(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const map = new Map();
  const store = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
  t.after(()=>previous ? Object.defineProperty(globalThis,'localStorage',previous) : delete globalThis.localStorage);
  return store;
}
test('сохранение, чтение, повторный id и очистка',t=>{mock(t);assert.deepEqual(getBookings(),[]);saveBooking(booking);assert.deepEqual(getBookings(),[booking]);assert.throws(()=>saveBooking(booking),/уже существует/);clearBookings();assert.deepEqual(getBookings(),[]);});
test('повреждённый JSON не перезаписывается',t=>{const s=mock(t);s.setItem(STORAGE_KEYS.booking,'{bad');assert.throws(getBookings,/повреждены/);assert.throws(()=>saveBooking(booking),/повреждены/);assert.equal(s.getItem(STORAGE_KEYS.booking),'{bad');});
test('неверная структура и ошибка записи обрабатываются',t=>{const s=mock(t);s.setItem(STORAGE_KEYS.booking,'[null]');assert.throws(getBookings,/повреждены/);clearBookings();s.setItem=()=>{throw Error('quota')};assert.throws(()=>saveBooking(booking),/Не удалось сохранить/);assert.deepEqual(getBookings(),[]);});
test('недоступное хранилище обрабатывается',t=>{mock(t);Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}});assert.throws(getBookings,/Не удалось прочитать/);assert.throws(()=>saveBooking(booking),/Не удалось прочитать/);});
