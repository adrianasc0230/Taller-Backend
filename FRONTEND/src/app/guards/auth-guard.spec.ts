import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  const mockRouter = { navigate: vi.fn() };

  // Ejecuta el guard dentro de un contexto de inyección
  const ejecutarGuard = () =>
    TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: mockRouter }],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  // Prueba 1: hay token
  it('debería permitir el acceso si hay token', () => {
    // ARRANGE
    localStorage.setItem('token', 'token-falso');

    // ACT
    const resultado = ejecutarGuard();

    // ASSERT
    expect(resultado).toBe(true);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  // Prueba 2: no hay token
  it('debería bloquear el acceso y redirigir a /login si no hay token', () => {
    // ACT
    const resultado = ejecutarGuard();

    // ASSERT
    expect(resultado).toBe(false);
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
  });

  // Prueba 3: sin window (renderizado en servidor)
  it('debería permitir el acceso si window no existe (servidor)', () => {
    // ARRANGE
    vi.stubGlobal('window', undefined);

    // ACT
    const resultado = ejecutarGuard();

    // ASSERT
    expect(resultado).toBe(true);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });
});