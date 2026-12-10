import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { Shopping } from './shopping';

describe('Shopping', () => {
  let component: Shopping;
  let fixture: ComponentFixture<Shopping>;
  let httpMock: HttpTestingController;
  let router: Router;
  const API_URL = 'http://localhost:3002/products';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Shopping],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Shopping);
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

  // Prueba 2: cargar, clasificar productos y renderizar el HTML (GET)
  it('debería cargar los productos, clasificarlos por categoría y renderizarlos (GET)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'Productos encontrados exitosamente',
      data: [
        { _id: '1', product: 'Tractor', category: 'Equipos Agrícolas', description: 'Desc', price: 100, rating: 5, numberOfReviews: 1, images: '', stock: 5 },
        { _id: '2', product: 'Concentrado', category: 'Nutrición Animal', description: 'Desc', price: 200, rating: 4, numberOfReviews: 2, images: '', stock: 10 },
        { _id: '3', product: 'Vitamina', category: 'Salud y Bienestar', description: 'Desc', price: 300, rating: 5, numberOfReviews: 3, images: '', stock: 15 },
        { _id: '4', product: 'Semilla Maíz', category: 'Semillas y Fertilizantes', description: 'Desc', price: 400, rating: 5, numberOfReviews: 4, images: '', stock: 20 },
      ],
    };

    // ACT
    fixture.detectChanges(); // Ejecuta ngOnInit() -> loadSections()
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);
    fixture.detectChanges(); // Renderiza las tarjetas en shopping.html

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(component.productosDeEquiposAgricolas().length).toBe(1);
    expect(component.productosDeNutricionAnimal().length).toBe(1);
    expect(component.productosDeSaludyBienestar().length).toBe(1);
    expect(component.productosDeSemillasyFertilizantes().length).toBe(1);
  });

  // Prueba 3: error al cargar productos
  it('debería registrar el error en consola si falla la carga de productos', () => {
    // ARRANGE
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // ACT
    component.loadSections();
    const req = httpMock.expectOne(API_URL);
    req.flush('Error del servidor', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Error al cargar productos', expect.anything());
  });

  // Prueba 4: cerrar sesión (logout)
  it('debería eliminar el token de localStorage y navegar a /login', () => {
    // ARRANGE
    localStorage.setItem('token', 'token-falso');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    // ACT
    component.logout();

    // ASSERT
    expect(localStorage.getItem('token')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});