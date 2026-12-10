import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { of } from 'rxjs';
import { Login } from './login';
import { LoginService } from '../../services/login-service';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let component: Login;
  let navigateByUrl: any;

  const mockLoginService = { login: vi.fn(), decodeToken: vi.fn() };

  const credenciales = { username: 'ana', password: 'Abcdef1!' };

  beforeEach(async () => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(window, 'alert').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: LoginService, useValue: mockLoginService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    navigateByUrl = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(component).toBeTruthy();
  });

  // Prueba 2: validez del formulario
  it('el formulario debería ser inválido vacío y válido con usuario y contraseña', () => {
    expect(component.credentialsForm.valid).toBe(false);

    component.credentialsForm.setValue(credenciales);

    expect(component.credentialsForm.valid).toBe(true);
  });

  // Prueba 3: formulario inválido
  it('no debería llamar al servicio si el formulario es inválido', () => {
    // ACT
    component.handleSubmit();

    // ASSERT
    expect(mockLoginService.login).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith('Error, formulario inválido');
  });

  // Prueba 4: login correcto, rol admin
  it('debería guardar el token y navegar a /adminPanel si el rol es admin', () => {
    // ARRANGE
    component.credentialsForm.setValue(credenciales);
    mockLoginService.login.mockReturnValue(
      of({ message: 'Acceso permitido Bienvenido Ana', data: 'token-falso' })
    );
    mockLoginService.decodeToken.mockReturnValue({ rol: 'admin' });

    // ACT
    component.handleSubmit();

    // ASSERT
    expect(mockLoginService.login).toHaveBeenCalledWith(credenciales);
    expect(localStorage.getItem('token')).toBe('token-falso');
    expect(mockLoginService.decodeToken).toHaveBeenCalledWith('token-falso');
    expect(window.alert).toHaveBeenCalledWith('Acceso permitido Bienvenido Ana');
    expect(navigateByUrl).toHaveBeenCalledWith('/adminPanel');
  });

  // Prueba 5: login correcto, otro rol
  it('debería navegar a /shopping si el rol no es admin', () => {
    // ARRANGE
    component.credentialsForm.setValue(credenciales);
    mockLoginService.login.mockReturnValue(
      of({ message: 'Acceso permitido Bienvenido Ana', data: 'token-falso' })
    );
    mockLoginService.decodeToken.mockReturnValue({ rol: 'user' });

    // ACT
    component.handleSubmit();

    // ASSERT
    expect(localStorage.getItem('token')).toBe('token-falso');
    expect(window.alert).toHaveBeenNthCalledWith(1, 'Acceso permitido Bienvenido Ana');
    expect(window.alert).toHaveBeenNthCalledWith(2, 'redirigiendo a productos');
    expect(navigateByUrl).toHaveBeenCalledWith('/shopping');
  });

  // Prueba 6: respuesta con otro mensaje
  it('no debería guardar token ni navegar si el mensaje no es de acceso permitido', () => {
    // ARRANGE
    component.credentialsForm.setValue(credenciales);
    mockLoginService.login.mockReturnValue(of({ message: 'Credenciales inválidas' }));

    // ACT
    component.handleSubmit();

    // ASSERT
    expect(localStorage.getItem('token')).toBeNull();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith('no funcionó');
  });

  // Prueba 7: respuesta sin message
  it('no debería guardar token ni navegar si la respuesta no trae message', () => {
    // ARRANGE
    component.credentialsForm.setValue(credenciales);
    mockLoginService.login.mockReturnValue(of({}));

    // ACT
    component.handleSubmit();

    // ASSERT
    expect(localStorage.getItem('token')).toBeNull();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith('no funcionó');
  });

  // Pruebas 8 y 9: rama defensiva del typeof (un control deshabilitado)
  it.each(['username', 'password'] as const)(
    'no debería llamar al servicio si el control %s está deshabilitado',
    (campo) => {
      // ARRANGE
      const otro = campo === 'username' ? 'password' : 'username';
      component.credentialsForm.controls[otro].setValue('valor');
      component.credentialsForm.controls[campo].disable();

      // ACT
      component.handleSubmit();

      // ASSERT
      expect(mockLoginService.login).not.toHaveBeenCalled();
    }
  );
});