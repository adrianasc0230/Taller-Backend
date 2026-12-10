import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { AdminPanel } from './admin-panel';
import { CrudProducts } from './crud-products/crud-products';
import { UserService } from '../../services/user-service';

// Doble vacío del componente hijo: mismo selector, sin lógica
@Component({ selector: 'app-crud-products', template: '' })
class CrudProductsStub {}

// Arma un token con el formato cabecera.payload.firma (la firma es de relleno)
function crearToken(payload: object): string {
  const base64url = (obj: object) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(payload)}.firma`;
}

describe('AdminPanel', () => {
  let fixture: ComponentFixture<AdminPanel>;
  let component: AdminPanel;

  const IMAGEN_DEFECTO = 'http://localhost:3002/image/users/logindefault.png';
  const mockUserService = { getUserById: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    // el componente usa console.log y console.error: se silencian
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [AdminPanel],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: mockUserService },
      ],
    })
      // se cambia el hijo real por el doble vacío: AdminPanel se prueba aislado
      .overrideComponent(AdminPanel, {
        remove: { imports: [CrudProducts] },
        add: { imports: [CrudProductsStub] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AdminPanel);
    component = fixture.componentInstance;
    // no se llama a detectChanges aquí: cada prueba deja listo el localStorage antes
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // Prueba 1: sin token
  it('debería usar los valores por defecto si no hay token', () => {
    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component).toBeTruthy();
    expect(component.adminName()).toBe('Administrador');
    expect(component.adminImage()).toBe(IMAGEN_DEFECTO);
    expect(mockUserService.getUserById).not.toHaveBeenCalled();
  });

  // Prueba 2: token con name e image, sin id
  it('debería mostrar el nombre y la imagen del token si no trae id', () => {
    // ARRANGE
    localStorage.setItem(
      'token',
      crearToken({ name: 'Ana', image: 'images/users/ana.png' })
    );

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component.adminName()).toBe('Ana');
    expect(component.adminImage()).toBe('http://localhost:3002/images/users/ana.png');
    expect(mockUserService.getUserById).not.toHaveBeenCalled();
  });

  // Prueba 3: token sin datos útiles
  it('debería mantener los valores por defecto si el token no trae name, image ni id', () => {
    // ARRANGE
    localStorage.setItem('token', crearToken({ rol: 'admin' }));

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component.adminName()).toBe('Administrador');
    expect(component.adminImage()).toBe(IMAGEN_DEFECTO);
    expect(mockUserService.getUserById).not.toHaveBeenCalled();
  });

  // Prueba 4: id + respuesta "Acceso permitido" con imagen
  it('debería actualizar nombre e imagen con la respuesta del servidor', () => {
    // ARRANGE
    localStorage.setItem(
      'token',
      crearToken({ id: 'u1', name: 'Ana', image: 'images/users/ana.png' })
    );
    mockUserService.getUserById.mockReturnValue(
      of({
        message: 'Acceso permitido Bienvenido Ana Maria',
        data: { name: 'Ana Maria', image: 'images/users/nueva.png' },
      })
    );

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(mockUserService.getUserById).toHaveBeenCalledWith('u1');
    expect(component.adminName()).toBe('Ana Maria');
    expect(component.adminImage()).toBe('http://localhost:3002/images/users/nueva.png');
  });

  // Prueba 5: respuesta "Acceso permitido" sin imagen
  it('debería conservar la imagen del token si la respuesta no trae imagen', () => {
    // ARRANGE
    localStorage.setItem(
      'token',
      crearToken({ id: 'u1', name: 'Ana', image: 'images/users/ana.png' })
    );
    mockUserService.getUserById.mockReturnValue(
      of({
        message: 'Acceso permitido Bienvenido Ana Maria',
        data: { name: 'Ana Maria' },
      })
    );

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component.adminName()).toBe('Ana Maria');
    expect(component.adminImage()).toBe('http://localhost:3002/images/users/ana.png');
  });

  // Prueba 6: respuesta con otro mensaje
  it('debería conservar los datos del token si el mensaje no es de acceso permitido', () => {
    // ARRANGE
    localStorage.setItem('token', crearToken({ id: 'u1', name: 'Ana' }));
    mockUserService.getUserById.mockReturnValue(
      of({ message: 'Usuario encontrado', data: { name: 'Otro Nombre' } })
    );

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component.adminName()).toBe('Ana');
  });

  // Prueba 7: respuesta sin message
  it('debería conservar los datos del token si la respuesta no trae message', () => {
    // ARRANGE
    localStorage.setItem('token', crearToken({ id: 'u1', name: 'Ana' }));
    mockUserService.getUserById.mockReturnValue(of({ data: { name: 'Otro Nombre' } }));

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(component.adminName()).toBe('Ana');
  });

  // Prueba 8: el servicio falla
  it('debería registrar el error si el servicio falla y conservar los datos del token', () => {
    // ARRANGE
    const error = new Error('Fallo de red');
    localStorage.setItem('token', crearToken({ id: 'u1', name: 'Ana' }));
    mockUserService.getUserById.mockReturnValue(throwError(() => error));

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(console.error).toHaveBeenCalledWith(
      'Error al obtener datos del admin:',
      error
    );
    expect(component.adminName()).toBe('Ana');
  });

  // Prueba 9: token que no se puede decodificar
  it('debería registrar el error y usar los valores por defecto si el token es inválido', () => {
    // ARRANGE
    localStorage.setItem('token', 'esto-no-es-un-token');

    // ACT
    fixture.detectChanges();

    // ASSERT
    expect(console.error).toHaveBeenCalledWith(
      'Error al decodificar el token:',
      expect.anything()
    );
    expect(component.adminName()).toBe('Administrador');
    expect(mockUserService.getUserById).not.toHaveBeenCalled();
  });

  // Prueba 10: logout
  it('logout debería borrar el token y navegar a /login', () => {
    // ARRANGE
    localStorage.setItem('token', 'token-falso');
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    // ACT
    component.logout();

    // ASSERT
    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});