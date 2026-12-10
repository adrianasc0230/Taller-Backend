import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user-service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;
  const API_URL = 'http://localhost:3002/user';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(service).toBeTruthy();
  });

  // Prueba 2: registrar usuario
  it('debería registrar un usuario enviando el FormData (POST)', () => {
    // ARRANGE
    const formData = new FormData();
    formData.append('name', 'Ana');
    formData.append('email', 'ana@mail.com');
    const mockRespuesta = {
      message: 'Usuario creado exitosamente con el rol de: user',
      data: { _id: 'u1', name: 'Ana' },
    };
    let resultado: any;

    // ACT
    service.regiterUser(formData).subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBe(formData);
    expect((req.request.body as FormData).get('email')).toBe('ana@mail.com');
    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 3: buscar usuario por id
  it('debería obtener un usuario por id (GET)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'Usuario encontrado',
      data: { _id: 'u1', name: 'Ana' },
    };
    let resultado: any;

    // ACT
    service.getUserById('u1').subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(`${API_URL}/u1`);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 4: error al registrar
  it('debería propagar el error si el servidor rechaza el registro', () => {
    // ARRANGE
    let errorRecibido: any;

    // ACT
    service.regiterUser(new FormData()).subscribe({ error: (err) => (errorRecibido = err) });
    const req = httpMock.expectOne(API_URL);
    req.flush('Datos inválidos', { status: 400, statusText: 'Bad Request' });

    // ASSERT
    expect(errorRecibido.status).toBe(400);
  });

  // Prueba 5: error al buscar
  it('debería propagar el error si el usuario no se puede obtener', () => {
    // ARRANGE
    let errorRecibido: any;

    // ACT
    service.getUserById('u999').subscribe({ error: (err) => (errorRecibido = err) });
    const req = httpMock.expectOne(`${API_URL}/u999`);
    req.flush('No encontrado', { status: 404, statusText: 'Not Found' });

    // ASSERT
    expect(errorRecibido.status).toBe(404);
  });


  
});