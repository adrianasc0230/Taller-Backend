import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductsService } from './products-service';

describe('ProductsService', () => {
  let service: ProductsService;
  let httpMock: HttpTestingController;
  const API_URL = 'http://localhost:3002/products';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ProductsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(service).toBeTruthy();
  });

  // Prueba 2: obtener todos los productos (GET)
  it('debería obtener todos los productos y extraer res.data (GET)', () => {
    // ARRANGE
    const mockRespuestaApi = {
      message: 'Productos encontrados exitosamente',
      data: [
        {
          _id: '1',
          product: 'Semilla de Maíz',
          category: 'Semillas y Fertilizantes',
          description: 'Semilla certificada',
          price: 25000,
          rating: 5,
          numberOfReviews: 10,
          images: 'data:image/png;base64,abc',
          stock: 50,
        },
        {
          _id: '2',
          product: 'Concentrado Bovino',
          category: 'Nutrición Animal',
          description: 'Alimento balanceado',
          price: 85000,
          rating: 4,
          numberOfReviews: 5,
          images: 'data:image/png;base64,xyz',
          stock: 20,
        },
      ],
    };
    let resultado: any;

    // ACT
    service.getAll().subscribe((productos) => {
      resultado = productos;
    });
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuestaApi);

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(resultado.length).toBe(2);
    expect(resultado).toEqual(mockRespuestaApi.data);
  });

  // Prueba 3: obtener productos por categoría (GET)
  it('debería obtener productos filtrados por categoría y extraer resp.data (GET)', () => {
    // ARRANGE
    const mockRespuestaApi = {
      message: 'Productos encontrados exitosamente',
      data: [
        {
          _id: '1',
          product: 'Semilla de Maíz',
          category: 'Semillas y Fertilizantes',
          description: 'Semilla certificada',
          price: 25000,
          rating: 5,
          numberOfReviews: 10,
          images: 'data:image/png;base64,abc',
          stock: 50,
        },
      ],
    };
    let resultado: any;

    // ACT
    service.getByCategory('Semillas').subscribe((productos) => {
      resultado = productos;
    });
    const req = httpMock.expectOne(`${API_URL}?category=Semillas`);
    req.flush(mockRespuestaApi);

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(resultado.length).toBe(1);
    expect(resultado).toEqual(mockRespuestaApi.data);
  });

  // Prueba 4: crear producto (POST)
  it('debería crear un producto enviando FormData (POST)', () => {
    // ARRANGE
    const formData = new FormData();
    formData.append('product', 'Semilla de Maíz');
    const mockRespuesta = {
      message: 'Producto guardado',
      data: { _id: '1', product: 'Semilla de Maíz' },
    };
    let resultado: any;

    // ACT
    service.create(formData).subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBe(formData);
    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 5: actualizar producto (PUT)
  it('debería actualizar un producto por id enviando FormData (PUT)', () => {
    // ARRANGE
    const formData = new FormData();
    formData.append('product', 'Semilla Editada');
    const mockRespuesta = {
      message: 'Producto actualizado exitosamente.',
      data: { _id: '1', product: 'Semilla Editada' },
    };
    let resultado: any;

    // ACT
    service.update('1', formData).subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBe(formData);
    expect(resultado).toEqual(mockRespuesta);
  });

  // Prueba 6: eliminar producto (DELETE)
  it('debería eliminar un producto por id (DELETE)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'producto eliminado exitosamente',
      data: { _id: '1' },
    };
    let resultado: any;

    // ACT
    service.delete('1').subscribe((resp) => (resultado = resp));
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('DELETE');
    expect(resultado).toEqual(mockRespuesta);
  });
});