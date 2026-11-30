import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import request from 'supertest';

// =====================================================
// 1. MOCKS (siempre antes de importar el servidor)
// =====================================================

// Token
const mockValidarToken = jest.fn();
jest.unstable_mockModule('../src/ayudas/funciones.js', () => ({
    validarToken: mockValidarToken,
    generarToken: jest.fn(),
}));

// Middleware de imágenes
jest.unstable_mockModule('../src/middleware/uploadImage.js', () => ({
    uploadSingleImage: jest.fn((req, res, cb) => cb(null)),
    uploadUserImage: jest.fn((req, res, cb) => cb(null)),
}));

// Modelo de productos
const mockModelProduct = jest.fn();
mockModelProduct.find = jest.fn();
mockModelProduct.findById = jest.fn();
jest.unstable_mockModule('../src/models/modelProduct.js', () => ({
    default: mockModelProduct,
}));

// Modelo de compras
const mockSave = jest.fn();
const mockModelShopping = jest.fn().mockImplementation((datos) => ({
    ...datos,
    save: mockSave,
}));
mockModelShopping.find = jest.fn();
mockModelShopping.findById = jest.fn();
mockModelShopping.findByIdAndUpdate = jest.fn();
jest.unstable_mockModule('../src/models/modelShopping.js', () => ({
    default: mockModelShopping,
}));

// =====================================================
// 2. IMPORTAR (después de los mocks)
// =====================================================
const { default: modelProduct } = await import('../src/models/modelProduct.js');
const { default: modelShopping } = await import('../src/models/modelShopping.js');
const { default: servidor } = await import('../src/server.js');

// =====================================================
// 3. PRUEBAS
// =====================================================
describe('PRUEBA DE INTEGRACION: Rutas /shopping (Estilo postman)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    // Prueba 1: GET /shopping
    test('GET /shopping status 200', async () => {
        // ARRANGE
        const comprasMock = [{ _id: 's1', totalShopping: 50000 }];
        modelShopping.find.mockResolvedValue(comprasMock);

        // ACT
        const respuesta = await request(servidor).get('/shopping').send();

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(respuesta.headers['content-type']).toMatch(/json/);
        expect(respuesta.body).toEqual({
            message: 'Compras encontradas',
            data: comprasMock,
        });
    });

    // Prueba 2: POST /shopping
    test('POST /shopping crea la compra con el total de los productos', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        modelProduct.findById.mockResolvedValue({
            product: 'Concentrado',
            price: 50000,
            stock: 10,
        });
        mockSave.mockResolvedValue({
            _id: 's1',
            totalShopping: 50000,
            paymentMethod: 'Tarjeta',
        });

        // ACT
        const respuesta = await request(servidor)
            .post('/shopping')
            .send({
                email: 'ana@mail.com',
                paymentMethod: 'Tarjeta',
                addres: 'Calle 1',
                products: ['p1'],
                token: 'tok',
            });

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(mockValidarToken).toHaveBeenCalledWith('tok');
        // Verifica que el controlador sumó bien: no depende de lo que devuelve save
        expect(modelShopping).toHaveBeenCalledWith(
            expect.objectContaining({ totalShopping: 50000, products: ['p1'] })
        );
        expect(respuesta.body).toEqual({
            message: 'Compra creada exitosamente por un valor de: 50000 su metodo de pago es: Tarjeta',
            data: 's1',
        });
    });

    // Prueba 3: GET /shopping/:id
    test('GET /shopping/:id devuelve la compra', async () => {
        // ARRANGE
        modelShopping.findById.mockResolvedValue({ _id: 's1', totalShopping: 50000 });

        // ACT
        const respuesta = await request(servidor).get('/shopping/s1').send();

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(modelShopping.findById).toHaveBeenCalledWith('s1');
        expect(respuesta.body.message).toBe('Compra encontrada');
    });

    // Prueba 4: PATCH /shopping/:id
    test('PATCH /shopping/:id actualiza el estado si el rol es admin', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'admin' });
        modelShopping.findByIdAndUpdate.mockResolvedValue({ _id: 's1', status: 'Entregada' });

        // ACT
        const respuesta = await request(servidor)
            .patch('/shopping/s1')
            .send({ status: 'Entregada', token: 'tok' });

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(modelShopping.findByIdAndUpdate).toHaveBeenCalledWith(
            's1',
            { status: 'Entregada' },
            { new: true, runValidators: true }
        );
        expect(respuesta.body).toEqual({
            message: 'Estado de la compra actualizado exitosamente',
            data: { _id: 's1', status: 'Entregada' },
        });
    });

    // Prueba 5: contrato de la API (PUT no existe)
    test('PUT /shopping/:id no existe (la ruta usa PATCH)', async () => {
        // ACT
        const respuesta = await request(servidor)
            .put('/shopping/s1')
            .send({ status: 'Entregada', token: 'tok' });

        // ASSERT
        expect(respuesta.statusCode).toBe(404);
    });
});