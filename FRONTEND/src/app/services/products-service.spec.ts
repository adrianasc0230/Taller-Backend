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

  //Prueba 1 somoke test
it('should be created', () => {
    expect(service).toBeTruthy();
  });

  




});
