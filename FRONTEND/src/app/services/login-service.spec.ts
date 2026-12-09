import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LoginService } from './login-service';

// Arma un token con el formato cabecera.payload.firma (la firma es de relleno)
function crearToken(payload: object): string {
  const base64url = (obj: object) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url(payload)}.firma`;
}

describe('LoginService', () => {
  let service: LoginService;
  let httpMock: HttpTestingController;
  const API_URL = 'http://localhost:3002/login';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LoginService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(service).toBeTruthy();
  });

  // Prueba 2: login exitoso
  it('debería enviar las credenciales por POST y devolver la respuesta', () => {
    // ARRANGE
    const credential = { email: 'ana@mail.com', password: 'Abcdef1!' };
    const mockRespuesta = { message: 'Login exitoso', data: 'token-falso' };
    let resultado: any;

    // ACT
    service.login(credential as any).subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credential);
    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 3: login con error del servidor
  it('debería propagar el error si las credenciales son inválidas', () => {
    // ARRANGE
    let errorRecibido: any;

    // ACT
    service
      .login({ email: 'ana@mail.com', password: 'mala' } as any)
      .subscribe({ error: (err) => (errorRecibido = err) });
    const req = httpMock.expectOne(API_URL);
    req.flush('No autorizado', { status: 401, statusText: 'Unauthorized' });

    // ASSERT
    expect(errorRecibido.status).toBe(401);
  });

  // Prueba 4: decodeToken con un token válido
  it('debería decodificar el payload de un token', () => {
    // ARRANGE
    const payload = { id: 'u1', rol: 'admin' };
    const token = crearToken(payload);

    // ACT
    const resultado = service.decodeToken(token);

    // ASSERT
    expect(resultado).toEqual(payload);
  });

  // Prueba 5: decodeToken con un texto que no es un token
  it('debería lanzar un error si el texto no es un token', () => {
    expect(() => service.decodeToken('esto-no-es-un-token')).toThrow();
  });
});