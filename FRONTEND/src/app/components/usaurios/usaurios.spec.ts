import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Usaurios } from './usaurios';

describe('Usaurios', () => {
  let component: Usaurios;
  let fixture: ComponentFixture<Usaurios>;
  let httpMock: HttpTestingController;
  let router: Router;
  const API_URL = 'http://localhost:3002/user';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Usaurios],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Usaurios);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(component).toBeTruthy();
  });

  // Prueba 2: formulario inválido
  it('no debería enviar petición HTTP y debería mostrar alerta si el formulario es inválido', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    // ACT
    component.onSubmit();

    // ASSERT
    httpMock.expectNone(API_URL);
    expect(alertSpy).toHaveBeenCalledWith(
      'Por favor completa los campos obligatorios (Nombre, correo, contraseña, Número de documento)'
    );
  });

  // Prueba 3: registro exitoso (POST)
  it('debería registrar un usuario, mostrar alerta y navegar a /login (POST)', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const mockRespuesta = {
      message: 'Usuario creado exitosamente con el rol de: user',
      data: { _id: 'u1', name: 'Ana' },
    };

    component.registerForm.setValue({
      name: 'Ana',
      email: 'ana@mail.com',
      password: '123456',
      idCard: '1053000111',
      telefono: '3001234567',
      rol: 'user',
    });

    // ACT
    component.onSubmit();
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('email')).toBe('ana@mail.com');
    expect(alertSpy).toHaveBeenCalledWith('¡Usuarios registrado con exito!');
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  // Prueba 4: servidor responde pero sin mensaje de éxito
  it('debería mostrar alerta de fallo si la respuesta no indica creación exitosa', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.registerForm.setValue({
      name: 'Ana',
      email: 'ana@mail.com',
      password: '123456',
      idCard: '1053000111',
      telefono: '3001234567',
      rol: '',
    });

    // ACT
    component.onSubmit();
    const req = httpMock.expectOne(API_URL);
    req.flush({ message: 'El correo ya existe' });

    // ASSERT
    expect(alertSpy).toHaveBeenCalledWith('no se pudo registrar: El correo ya existe');
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  // Prueba 5: error de red o del servidor
  it('debería mostrar alerta y registrar error en consola si falla el servidor', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    component.registerForm.setValue({
      name: 'Ana',
      email: 'ana@mail.com',
      password: '123456',
      idCard: '1053000111',
      telefono: '3001234567',
      rol: '',
    });

    // ACT
    component.onSubmit();
    const req = httpMock.expectOne(API_URL);
    req.flush('Error interno', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Error de red o del servidor:', expect.anything());
    expect(alertSpy).toHaveBeenCalledWith(
      'Ocurrio un error en el servidor al intentar registrar el usuario.'
    );
  });

  // Prueba 6: limpiar archivo cuando no se selecciona ninguno
  it('debería limpiar selectedFile e imagePreview si no se selecciona ningún archivo', () => {
    // ARRANGE
    const eventoSinArchivo = { target: { files: [] } } as unknown as Event;

    // ACT
    component.onFileSelected(eventoSinArchivo);

    // ASSERT
    expect(component.selectedFile()).toBeNull();
    expect(component.imagePreview()).toBeNull();
  });
});