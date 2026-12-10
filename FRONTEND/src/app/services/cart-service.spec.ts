import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { vi } from 'vitest';
import { CartService } from './cart-service';

const CLAVE = 'contadorShop';

// Crea el servicio DESPUÉS de que cada prueba deje listo el localStorage
function crearServicio(plataforma: string = 'browser'): CartService {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: plataforma }],
  });
  return TestBed.inject(CartService);
}

describe('CartService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // Prueba 1: sin nada guardado
  it('debería crearse con el contador en 0 si no hay nada guardado', () => {
    // ACT
    const service = crearServicio();

    // ASSERT
    expect(service).toBeTruthy();
    expect(service.count()).toBe(0);
  });

  // Prueba 2: con un valor guardado
  it('debería leer el contador guardado en localStorage al crearse', () => {
    // ARRANGE
    localStorage.setItem(CLAVE, '5');

    // ACT
    const service = crearServicio();

    // ASSERT
    expect(service.count()).toBe(5);
  });

  // Prueba 3: valor guardado que no es un número
  it('debería usar 0 si lo guardado no es un número', () => {
    // ARRANGE
    localStorage.setItem(CLAVE, 'abc');

    // ACT
    const service = crearServicio();

    // ASSERT
    expect(service.count()).toBe(0);
  });

  // Prueba 4: add
  it('add debería sumar 1 y guardar el nuevo valor', () => {
    // ARRANGE
    const service = crearServicio();

    // ACT
    service.add();

    // ASSERT
    expect(service.count()).toBe(1);
    expect(localStorage.getItem(CLAVE)).toBe('1');
  });

  // Prueba 5: add varias veces
  it('add debería acumular varias llamadas', () => {
    // ARRANGE
    localStorage.setItem(CLAVE, '2');
    const service = crearServicio();

    // ACT
    service.add();
    service.add();

    // ASSERT
    expect(service.count()).toBe(4);
    expect(localStorage.getItem(CLAVE)).toBe('4');
  });

  // Prueba 6: reset
  it('reset debería poner el contador en 0 y borrar lo guardado', () => {
    // ARRANGE
    localStorage.setItem(CLAVE, '3');
    const service = crearServicio();

    // ACT
    service.reset();

    // ASSERT
    expect(service.count()).toBe(0);
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  // Prueba 7: plataforma servidor
  it('en el servidor no debería leer ni escribir en localStorage', () => {
    // ARRANGE
    localStorage.setItem(CLAVE, '7');
    const service = crearServicio('server');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');

    // ASSERT (lectura): ignora el 7 que hay guardado
    expect(service.count()).toBe(0);

    // ACT
    service.add();
    service.reset();

    // ASSERT (escritura): el contador cambia en memoria, pero no toca el almacenamiento
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
    expect(localStorage.getItem(CLAVE)).toBe('7');
  });
});