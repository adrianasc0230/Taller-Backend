import { describe, expect, test } from '@jest/globals';
import modelShopping from '../src/models/modelShopping.js';

// Documento correcto: cada prueba parte de aquí y rompe UNA sola regla
const datosValidos = {
    email: 'ana@mail.com',
    paymentMethod: 'Tarjeta',
    totalShopping: 65000,
    status: 'Aprobada',
    products: ['p1', 'p2'],
};

// Devuelve los errores de validación por campo, o null si el documento es válido
async function validar(datos) {
    try {
        await new modelShopping(datos).validate();
        return null;
    } catch (error) {
        return error.errors;
    }
}

describe('PRUEBA UNITARIA AGROANIMA: modelShopping.js', () => {
    // Prueba 1 (camino feliz)
    test('debe validar una compra con todos los campos correctos', async () => {
        expect(await validar(datosValidos)).toBeNull();
    });

    // Prueba 2 (campos opcionales)
    test('debe validar una compra sin addres ni token', async () => {
        const { addres, token, ...sinOpcionales } = datosValidos;
        expect(await validar(sinOpcionales)).toBeNull();
    });

    // Prueba 3 (default de status)
    test('debe asignar status "Aprobada" por defecto', () => {
        const { status, ...sinStatus } = datosValidos;
        const compra = new modelShopping(sinStatus);
        expect(compra.status).toBe('Aprobada');
    });

    // Prueba 4 (enum de status)
    test('debe rechazar un status que no está en la lista', async () => {
        const errores = await validar({ ...datosValidos, status: 'Perdida' });
        expect(errores.status.message).toBe('Estado de compra no valido');
    });

    // Prueba 5 (match de email)
    test('debe rechazar un email con formato inválido', async () => {
        const errores = await validar({ ...datosValidos, email: 'esto-no-es-un-correo' });
        expect(errores.email.message).toMatch(/Email invalido/);
    });

    // Prueba 6 (email obligatorio)
    test('debe rechazar una compra sin email', async () => {
        const { email, ...sinEmail } = datosValidos;
        const errores = await validar(sinEmail);
        expect(errores.email).toBeDefined();
    });

    // Prueba 7 (trim)
    test('debe recortar los espacios del email antes de validarlo', async () => {
        const compra = new modelShopping({ ...datosValidos, email: '  ana@mail.com  ' });
        expect(compra.email).toBe('ana@mail.com');
        await expect(compra.validate()).resolves.toBeUndefined();
    });

    // Prueba 8 (enum de paymentMethod)
    test('debe rechazar un método de pago que no está en la lista', async () => {
        const errores = await validar({ ...datosValidos, paymentMethod: 'Bitcoin' });
        expect(errores.paymentMethod.message).toBe('Metodo de pago no valido');
    });

    // Prueba 9 (min de totalShopping)
    test('debe rechazar un total menor o igual a 0', async () => {
        const errores = await validar({ ...datosValidos, totalShopping: 0 });
        expect(errores.totalShopping.message).toBe('El valor debe ser mayor a 0');
    });

    // Prueba 10 (totalShopping obligatorio)
    test('debe rechazar una compra sin total', async () => {
        const { totalShopping, ...sinTotal } = datosValidos;
        const errores = await validar(sinTotal);
        expect(errores.totalShopping).toBeDefined();
    });

    // Prueba 11 (validador personalizado de products: arreglo vacío)
    test('debe rechazar una compra con la lista de productos vacía', async () => {
        const errores = await validar({ ...datosValidos, products: [] });
        expect(errores.products).toBeDefined();
    });

    // Prueba 12 (validador personalizado de products: un solo producto)
    test('debe aceptar una compra con un solo producto', async () => {
        expect(await validar({ ...datosValidos, products: ['p1'] })).toBeNull();
    });
});