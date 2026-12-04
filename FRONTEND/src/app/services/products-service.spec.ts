import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import { ProductsService } from './products-service';

describe('ProductosServices', () => {
  let service: ProductsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
        providers:[
            provideHttpClient(),
            provideHttpClientTesting(),
        ] 
    });
        service = TestBed.inject(ProductsService);
        httpMock =TestBed.inject( HttpTestingController);

  });

   afterEach(()=>{
    httpMock.verify();
  });

// Prueba 2: Obtener todos los productos (GET)
  it('debería obtener todos los productos y extraer res.data (GET)', () => {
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

    service.getAll().subscribe((productos) => {
      resultado = productos;
    });

    const req = httpMock.expectOne('http://localhost:3002/products');
    expect(req.request.method).toBe('GET');

    req.flush(mockRespuestaApi);

    expect(resultado.length).toBe(2);
    expect(resultado).toEqual(mockRespuestaApi.data);
  });
  
});
