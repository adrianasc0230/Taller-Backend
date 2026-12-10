import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { CrudProducts } from './crud-products';
import { Products } from '../../../interfaces/products';

describe('CrudProducts', () => {
  let component: CrudProducts;
  let fixture: ComponentFixture<CrudProducts>;
  let httpMock: HttpTestingController;
  const API_URL = 'http://localhost:3002/products';

  const mockProducto: Products = {
    _id: '1',
    product: 'Semilla de Maíz',
    category: 'Semillas y Fertilizantes',
    description: 'Semilla certificada',
    price: 25000,
    rating: 5,
    numberOfReviews: 10,
    images: 'data:image/png;base64,abc',
    stock: 50,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrudProducts],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CrudProducts);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  // Prueba 1: smoke test
  it('debería crearse', () => {
    expect(component).toBeTruthy();
  });

  // Prueba 2: cargar productos (GET)
  it('debería cargar los productos en el signal products (GET)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'Productos encontrados exitosamente',
      data: [mockProducto],
    };

    // ACT
    component.getProducts();
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(component.products().length).toBe(1);
    expect(component.products()[0].product).toBe('Semilla de Maíz');
  });

  // Prueba 3: crear producto sin imagen seleccionada
  it('no debería enviar petición HTTP y debería alertar si no se selecciona imagen al crear', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    component.selectedFile.set(null);

    // ACT
    component.createProduct();

    // ASSERT
    httpMock.expectNone(API_URL);
    expect(alertSpy).toHaveBeenCalledWith('Selecciona la imagen del producto');
  });

  // Prueba 4: crear producto exitosamente (POST)
  it('debería crear un producto enviando FormData, mostrar alerta y recargar lista (POST)', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const getProductsSpy = vi.spyOn(component, 'getProducts').mockImplementation(() => {});
    const fileMock = new File(['contenido'], 'maiz.png', { type: 'image/png' });

    component.productForm = { ...mockProducto };
    component.selectedFile.set(fileMock);

    // ACT
    component.createProduct();
    const req = httpMock.expectOne(API_URL);
    req.flush({ message: 'Producto guardado', data: mockProducto });

    // ASSERT
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('product')).toBe('Semilla de Maíz');
    expect(alertSpy).toHaveBeenCalledWith('Producto creado exitosamente');
    expect(component.showForm()).toBe(false);
    expect(getProductsSpy).toHaveBeenCalled();
  });

  // Prueba 5: actualizar producto sin ID
  it('no debería enviar petición HTTP si productForm no tiene _id al actualizar', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    component.productForm = component.resetProducts();

    // ACT
    component.updateProduct();

    // ASSERT
    httpMock.expectNone(`${API_URL}/undefined`);
    expect(alertSpy).toHaveBeenCalledWith('No se encontró el ID del producto');
  });

  // Prueba 6: actualizar producto exitosamente (PUT)
  it('debería actualizar un producto existente y recargar lista (PUT)', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const getProductsSpy = vi.spyOn(component, 'getProducts').mockImplementation(() => {});
    component.productForm = { ...mockProducto, product: 'Semilla Editada' };

    // ACT
    component.updateProduct();
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush({ message: 'Producto actualizado exitosamente.', data: component.productForm });

    // ASSERT
    expect(req.request.method).toBe('PUT');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('product')).toBe('Semilla Editada');
    expect(alertSpy).toHaveBeenCalledWith('El producto fue actualizado de manera exitosa');
    expect(component.showForm()).toBe(false);
    expect(getProductsSpy).toHaveBeenCalled();
  });

  // Prueba 7: eliminar producto confirmado (DELETE)
  it('debería eliminar el producto si el usuario confirma (DELETE)', () => {
    // ARRANGE
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const getProductsSpy = vi.spyOn(component, 'getProducts').mockImplementation(() => {});

    // ACT
    component.deleteProduct('1');
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush({ message: 'producto eliminado exitosamente' });

    // ASSERT
    expect(req.request.method).toBe('DELETE');
    expect(getProductsSpy).toHaveBeenCalled();
  });

  // Prueba 8: cancelar eliminación
  it('no debería enviar petición DELETE si el usuario cancela la confirmación', () => {
    // ARRANGE
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    // ACT
    component.deleteProduct('1');

    // ASSERT
    httpMock.expectNone(`${API_URL}/1`);
  });

  // Prueba 9: cambiar estado del formulario (crear / editar / cancelar)
  it('debería cambiar correctamente el modo y visibilidad del formulario', () => {
    // ACT & ASSERT - crear
    component.prepareCreate();
    expect(component.mode()).toBe('crear');
    expect(component.showForm()).toBe(true);

    // ACT & ASSERT - editar
    component.selectForEdit(mockProducto);
    expect(component.mode()).toBe('editar');
    expect(component.productForm._id).toBe('1');
    expect(component.showForm()).toBe(true);

    // ACT & ASSERT - cancelar
    component.cancelForm();
    expect(component.showForm()).toBe(false);
    expect(component.selectedFile()).toBeNull();
  });
});