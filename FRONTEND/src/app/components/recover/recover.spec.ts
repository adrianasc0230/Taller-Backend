import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Recover } from './recover';

describe('Recover', () => {
  let component: Recover;
  let fixture: ComponentFixture<Recover>;
  let httpMock: HttpTestingController;
  const API_URL = 'http://localhost:3002/user/forgotPassword';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Recover],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Recover);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(component).toBeTruthy();
  });

  // Prueba 2: enviar correo válido y mostrar mensaje del servidor (POST)
  it('debería enviar el correo y mostrar el mensaje de respuesta (POST)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'Correo de recuperación enviado',
    };
    component.recoverForm.setValue({ email: 'ana@mail.com' });

    // ACT
    component.handleRecover();
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ana@mail.com' });
    expect(component.mensaje()).toBe('Correo de recuperación enviado');
  });

  // Prueba 3: mostrar mensaje por defecto si la respuesta no trae message
  it('debería mostrar el mensaje por defecto si el servidor no envía message', () => {
    // ARRANGE
    component.recoverForm.setValue({ email: 'ana@mail.com' });

    // ACT
    component.handleRecover();
    const req = httpMock.expectOne(API_URL);
    req.flush({});

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(component.mensaje()).toBe('revisa tu correo para ver la nueva contraseña');
  });

  // Prueba 4: error del servidor al enviar el correo
  it('debería mostrar mensaje de error si falla el envío del correo', () => {
    // ARRANGE
    component.recoverForm.setValue({ email: 'ana@mail.com' });

    // ACT
    component.handleRecover();
    const req = httpMock.expectOne(API_URL);
    req.flush('Error interno', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(component.mensaje()).toBe('ocurrio un error al enviar el correo');
  });

  // Prueba 5: formulario inválido
  it('no debería hacer petición HTTP y debería pedir un correo válido si el formulario es inválido', () => {
    // ARRANGE
    component.recoverForm.setValue({ email: 'correo-invalido' });

    // ACT
    component.handleRecover();

    // ASSERT
    httpMock.expectNone(API_URL);
    expect(component.mensaje()).toBe('por favor ingrese un correo electronico valido');
  });
});