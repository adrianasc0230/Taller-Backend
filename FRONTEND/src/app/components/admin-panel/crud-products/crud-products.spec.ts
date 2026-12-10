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

  // Prueba 2: cargar productos en ngOnInit y renderizar HTML (GET)
  it('debería cargar los productos al iniciar y renderizar la tabla (GET)', () => {
    // ARRANGE
    const mockRespuesta = {
      message: 'Productos encontrados exitosamente',
      data: [mockProducto],
    };

    // ACT
    fixture.detectChanges(); // Ejecuta ngOnInit() -> getProducts()
    const req = httpMock.expectOne(API_URL);
    req.flush(mockRespuesta);
    fixture.detectChanges(); // Renderiza la tabla en crud-products.html

    // ASSERT
    expect(req.request.method).toBe('GET');
    expect(component.products().length).toBe(1);
    expect(component.products()[0].product).toBe('Semilla de Maíz');
  });

  // Prueba 3: error al cargar productos
  it('debería registrar error en consola si falla getProducts', () => {
    // ARRANGE
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // ACT
    component.getProducts();
    const req = httpMock.expectOne(API_URL);
    req.flush('Error', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Error al cargar los productos', expect.anything());
  });

  // Prueba 4: seleccionar archivo en onFileSelected
  it('debería guardar el archivo seleccionado en selectedFile', () => {
    // ARRANGE
    const fileMock = new File(['contenido'], 'foto.png', { type: 'image/png' });
    const eventMock = { target: { files: [fileMock] } } as unknown as Event;

    // ACT
    component.onFileSelected(eventMock);

    // ASSERT
    expect(component.selectedFile()).toBe(fileMock);
  });

  // Prueba 5: crear producto sin imagen seleccionada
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

  // Prueba 6: crear producto exitosamente (POST)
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

  // Prueba 7: error al crear producto
  it('debería mostrar alerta y registrar error si falla createProduct', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fileMock = new File(['contenido'], 'maiz.png', { type: 'image/png' });

    component.productForm = { ...mockProducto };
    component.selectedFile.set(fileMock);

    // ACT
    component.createProduct();
    const req = httpMock.expectOne(API_URL);
    req.flush('Error', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Ocurrio un error al crear el producto', expect.anything());
    expect(alertSpy).toHaveBeenCalledWith('Ocurrio un error al crear el producto');
  });

  // Prueba 8: actualizar producto sin ID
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

  // Prueba 9: actualizar producto con imagen exitosamente (PUT)
  it('debería actualizar un producto existente con imagen y recargar lista (PUT)', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const getProductsSpy = vi.spyOn(component, 'getProducts').mockImplementation(() => {});
    const fileMock = new File(['contenido'], 'nueva.png', { type: 'image/png' });

    component.productForm = { ...mockProducto, product: 'Semilla Editada' };
    component.selectedFile.set(fileMock);

    // ACT
    component.updateProduct();
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush({ message: 'Producto actualizado exitosamente.', data: component.productForm });

    // ASSERT
    expect(req.request.method).toBe('PUT');
    expect((req.request.body as FormData).get('images')).toBe(fileMock);
    expect(alertSpy).toHaveBeenCalledWith('El producto fue actualizado de manera exitosa');
    expect(component.showForm()).toBe(false);
    expect(getProductsSpy).toHaveBeenCalled();
  });

  // Prueba 10: error al actualizar producto
  it('debería mostrar alerta y registrar error si falla updateProduct', () => {
    // ARRANGE
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    component.productForm = { ...mockProducto };

    // ACT
    component.updateProduct();
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush('Error', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Error al actualizar producto', expect.anything());
    expect(alertSpy).toHaveBeenCalledWith('Error al actualizar producto');
  });

  // Prueba 11: eliminar producto confirmado (DELETE)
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

  // Prueba 12: error al eliminar producto
  it('debería registrar error en consola si falla deleteProduct', () => {
    // ARRANGE
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // ACT
    component.deleteProduct('1');
    const req = httpMock.expectOne(`${API_URL}/1`);
    req.flush('Error', { status: 500, statusText: 'Internal Server Error' });

    // ASSERT
    expect(consoleSpy).toHaveBeenCalledWith('Error al eliminar el producto', expect.anything());
  });

  // Prueba 13: cancelar eliminación
  it('no debería enviar petición DELETE si el usuario cancela la confirmación', () => {
    // ARRANGE
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    // ACT
    component.deleteProduct('1');

    // ASSERT
    httpMock.expectNone(`${API_URL}/1`);
  });

  // Prueba 14: cambiar estado del formulario y renderizarlo en el HTML
  it('debería cambiar correctamente el modo y visibilidad del formulario', () => {
    // ARRANGE
    vi.spyOn(component, 'getProducts').mockImplementation(() => {});

    // ACT & ASSERT - crear
    component.prepareCreate();
    fixture.detectChanges(); // Renderiza el formulario en crud-products.html
    expect(component.mode()).toBe('crear');
    expect(component.showForm()).toBe(true);

    // ACT & ASSERT - editar
    component.selectForEdit(mockProducto);
    fixture.detectChanges();
    expect(component.mode()).toBe('editar');
    expect(component.productForm._id).toBe('1');
    expect(component.showForm()).toBe(true);

    // ACT & ASSERT - cancelar
    component.cancelForm();
    fixture.detectChanges();
    expect(component.showForm()).toBe(false);
    expect(component.selectedFile()).toBeNull();
  });

  // Prueba 15: onFileSelected sin archivo (cubre el 100% de ramas en crud-products.ts)
  it('no debería modificar selectedFile si no se selecciona ningún archivo', () => {
    // ARRANGE
    const eventMock = { target: { files: [] } } as unknown as Event;

    // ACT
    component.onFileSelected(eventMock);

    // ASSERT
    expect(component.selectedFile()).toBeNull();
  });

  // Prueba 16: renderizar tabla vacía (cubre el bloque @empty / sin datos del HTML)
  it('debería renderizar correctamente cuando no hay productos', () => {
    // ACT
    fixture.detectChanges();
    const req = httpMock.expectOne(API_URL);
    req.flush({ message: 'Sin productos', data: [] });
    fixture.detectChanges();

    // ASSERT
    expect(component.products().length).toBe(0);
  });
});