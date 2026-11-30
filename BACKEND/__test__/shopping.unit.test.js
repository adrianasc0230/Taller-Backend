import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// 1. funciones.js (token)
const mockValidarToken = jest.fn();
const mockGenerarToken = jest.fn();
jest.unstable_mockModule('../src/ayudas/funciones.js', () => ({
    validarToken: mockValidarToken,
    generarToken: mockGenerarToken,
}));

// 2. controllerProduct (se importa pero no se usa)
jest.unstable_mockModule('../src/controller/controllerProduct.js', () => ({
    default: {},
}));

// 3. Modelo de productos (solo findById)
const mockModelProduct = jest.fn();
mockModelProduct.findById = jest.fn();
jest.unstable_mockModule('../src/models/modelProduct.js', () => ({
    default: mockModelProduct,
}));

// 4. Modelo de compras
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

const { default: modelProduct } = await import('../src/models/modelProduct.js');
const { default: modelShopping } = await import('../src/models/modelShopping.js');
const { default: controllerShopping } = await import(
    '../src/controller/controllerShopping.js'
);

describe('PRUEBA UNITARIA AGROANIMA: ControllerShopping.js', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

        // Prueba 1 createShopping (éxito: suma los precios)
    test('createShopping debe sumar los precios y crear la compra', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        modelProduct.findById
            .mockResolvedValueOnce({ product: 'Concentrado', price: 50000, stock: 10 })
            .mockResolvedValueOnce({ product: 'Juguete', price: 15000, stock: 5 });
        mockSave.mockResolvedValue({ _id: 's1', totalShopping: 65000, paymentMethod: 'tarjeta' });
        const req = {
            body: {
                email: 'ana@mail.com',
                paymentMethod: 'tarjeta',
                addres: 'Calle 1',
                status: 'pendiente',
                products: ['p1', 'p2'],
                token: 'tok',
            },
        };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(mockValidarToken).toHaveBeenCalledWith('tok');
        expect(modelShopping).toHaveBeenCalledWith(
            expect.objectContaining({ totalShopping: 65000, products: ['p1', 'p2'] })
        );
        expect(res.json).toHaveBeenCalledWith({
            message: 'Compra creada exitosamente por un valor de: 65000 su metodo de pago es: tarjeta',
            data: 's1',
        });
    });

    // Prueba 2 createShopping (rol no válido: documenta el fallo actual)
    test('createShopping responde "Rol no valido" pero sigue y crea la compra (falta return)', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'admin' });
        mockSave.mockResolvedValue({ _id: 's1', totalShopping: 0, paymentMethod: 'efectivo' });
        const req = {
            body: { email: 'a@a.com', paymentMethod: 'efectivo', products: [], token: 'tok' },
        };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenNthCalledWith(1, {
            message: 'Rol no valido para operación',
            data: null,
        });
        // sin return, el código continúa y responde una segunda vez
        expect(mockSave).toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledTimes(2);
    });

    // Prueba 3 createShopping (producto sin stock: documenta el fallo actual)
    test('createShopping debe avisar si un producto no tiene stock', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        modelProduct.findById.mockResolvedValue({ product: 'Concentrado', price: 50000, stock: 0 });
        mockSave.mockResolvedValue({}); // sin _id: así solo queda la respuesta de stock
        const req = { body: { products: ['p1'], token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({
            message: 'No hay stock de: Concentrado',
            data: null,
        });
        // sin return, la compra se guarda igual con total 0
        expect(mockSave).toHaveBeenCalled();
    });

    // Prueba 4 createShopping (producto inexistente: null.stock lanza error)
    test('createShopping debe avisar si un producto de la compra no existe', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        modelProduct.findById.mockResolvedValue(null);
        mockSave.mockResolvedValue({});
        const req = { body: { products: ['p999'], token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ocurrió un error con un producto de la compra, ID: p999',
            data: null,
        });
    });

    // Prueba 5 createShopping (branch: save sin _id)
    test('createShopping no debe llamar res.json si la compra guardada no tiene _id', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        mockSave.mockResolvedValue({});
        const req = { body: { products: [], token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(res.json).not.toHaveBeenCalled();
    });

    // Prueba 6 createShopping (catch exterior)
    test('createShopping debe responder error si falla la validación del token', async () => {
        // ARRANGE
        const simulatedError = new Error('Token inválido');
        mockValidarToken.mockRejectedValue(simulatedError);
        const req = { body: { products: [], token: 'malo' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.createShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ocurrio un error creando la compra.',
            data: simulatedError,
        });
    });
        // Prueba 7 readShopping (éxito)
    test('readShopping debe responder con las compras encontradas', async () => {
        // ARRANGE
        const comprasMock = [
            { _id: 's1', totalShopping: 65000 },
            { _id: 's2', totalShopping: 15000 },
        ];
        modelShopping.find.mockResolvedValue(comprasMock);
        const req = {};
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.readShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Compras encontradas',
            data: comprasMock,
        });
    });

    // Prueba 8 readShopping (catch)
    test('readShopping debe responder mensaje de error si falla la bd', async () => {
        // ARRANGE
        const simulatedError = new Error('Fallo de conexion a Mongo');
        modelShopping.find.mockRejectedValue(simulatedError);
        const req = {};
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.readShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ocurrió un error encontrando las compras',
            data: simulatedError,
        });
    });

    // Prueba 9 readShoppingID (éxito)
    test('readShoppingID debe responder con la compra encontrada', async () => {
        // ARRANGE
        const compraMock = { _id: 's1', totalShopping: 65000 };
        modelShopping.findById.mockResolvedValue(compraMock);
        const req = { params: { id: 's1' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.readShoppingID(req, res);

        // ASSERT
        expect(modelShopping.findById).toHaveBeenCalledWith('s1');
        expect(res.json).toHaveBeenCalledWith({
            message: 'Compra encontrada',
            data: compraMock,
        });
    });

    // Prueba 10 readShoppingID (branch: compra sin _id)
    test('readShoppingID no debe llamar res.json si la compra no tiene _id', async () => {
        // ARRANGE
        modelShopping.findById.mockResolvedValue({});
        const req = { params: { id: 's1' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.readShoppingID(req, res);

        // ASSERT
        expect(res.json).not.toHaveBeenCalled();
    });

    // Prueba 11 readShoppingID (catch; también cubre id inexistente: null._id)
    test('readShoppingID debe responder mensaje de error si falla la bd', async () => {
        // ARRANGE
        const simulatedError = new Error('Fallo buscando la compra');
        modelShopping.findById.mockRejectedValue(simulatedError);
        const req = { params: { id: 's1' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.readShoppingID(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ocurrió un error encontrando la compra',
            data: simulatedError,
        });
    });

    // Prueba 12 updateShopping (éxito)
    test('updateShopping debe actualizar el estado si el rol es admin', async () => {
        // ARRANGE
        const compraActualizada = { _id: 's1', status: 'enviada' };
        mockValidarToken.mockResolvedValue({ rol: 'admin' });
        modelShopping.findByIdAndUpdate.mockResolvedValue(compraActualizada);
        const req = { params: { id: 's1' }, body: { status: 'enviada', token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.updateShopping(req, res);

        // ASSERT
        expect(mockValidarToken).toHaveBeenCalledWith('tok');
        expect(modelShopping.findByIdAndUpdate).toHaveBeenCalledWith(
            's1',
            { status: 'enviada' },
            { new: true, runValidators: true }
        );
        expect(res.json).toHaveBeenCalledTimes(1);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Estado de la compra actualizado exitosamente',
            data: compraActualizada,
        });
    });

    // Prueba 13 updateShopping (rol no admin: documenta el fallo de seguridad)
    test('updateShopping responde "Rol no valido" pero actualiza igual (falta return)', async () => {
        // ARRANGE
        const compraActualizada = { _id: 's1', status: 'cancelada' };
        mockValidarToken.mockResolvedValue({ rol: 'user' });
        modelShopping.findByIdAndUpdate.mockResolvedValue(compraActualizada);
        const req = { params: { id: 's1' }, body: { status: 'cancelada', token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.updateShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenNthCalledWith(1, {
            message: 'Rol no valido para operación',
            data: null,
        });
        // sin return, un usuario sin permiso igual modifica la compra
        expect(modelShopping.findByIdAndUpdate).toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledTimes(2);
    });

    // Prueba 14 updateShopping (compra no encontrada)
    test('updateShopping debe responder "Compra no encontrada" si el id no existe', async () => {
        // ARRANGE
        mockValidarToken.mockResolvedValue({ rol: 'admin' });
        modelShopping.findByIdAndUpdate.mockResolvedValue(null);
        const req = { params: { id: 's999' }, body: { status: 'enviada', token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.updateShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Compra no encontrada',
            data: null,
        });
    });

    // Prueba 15 updateShopping (catch)
    test('updateShopping debe responder mensaje de error si falla la bd', async () => {
        // ARRANGE
        const simulatedError = new Error('Fallo actualizando la compra');
        mockValidarToken.mockResolvedValue({ rol: 'admin' });
        modelShopping.findByIdAndUpdate.mockRejectedValue(simulatedError);
        const req = { params: { id: 's1' }, body: { status: 'enviada', token: 'tok' } };
        const res = { json: jest.fn() };

        // ACT
        await controllerShopping.updateShopping(req, res);

        // ASSERT
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ocurrió un error actualizando el estado de la compra',
            data: simulatedError,
        });
    });
});