import { beforeEach, describe, expect, jest, test } from '@jest/globals';

// 1. Simular jsonwebtoken
const mockSign = jest.fn();
const mockVerify = jest.fn();
jest.unstable_mockModule('jsonwebtoken', () => ({
    default: { sign: mockSign, verify: mockVerify },
}));

const { generarToken, validarToken } = await import('../src/ayudas/funciones.js');

describe('PRUEBA UNITARIA AGROANIMA: funciones.js', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Prueba 1 generarToken (éxito)
    test('generarToken debe resolver con el token generado', async () => {
        // ARRANGE
        const payload = { id: 'u1', rol: 'user' };
        mockSign.mockImplementation((datos, clave, opciones, cb) => cb(null, 'token-falso'));

        // ACT
        const resultado = generarToken(payload);

        // ASSERT
        await expect(resultado).resolves.toBe('token-falso');
        expect(mockSign).toHaveBeenCalledWith(
            payload,
            'clave secreta',
            { expiresIn: '1h' },
            expect.any(Function)
        );
    });

    // Prueba 2 generarToken (error)
    test('generarToken debe rechazar si jwt.sign devuelve error', async () => {
        // ARRANGE
        const simulatedError = new Error('Fallo al firmar');
        mockSign.mockImplementation((datos, clave, opciones, cb) => cb(simulatedError));

        // ACT
        const resultado = generarToken({ id: 'u1' });

        // ASSERT
        await expect(resultado).rejects.toBe(simulatedError);
    });

    // Prueba 3 validarToken (sin token)
    test('validarToken debe rechazar con "Token no proporcionado" si no hay token', async () => {
        // ACT
        const resultado = validarToken(undefined);

        // ASSERT
        await expect(resultado).rejects.toThrow('Token no proporcionado');
        expect(mockVerify).not.toHaveBeenCalled();
    });

    // Prueba 4 validarToken (token válido)
    test('validarToken debe resolver con el payload decodificado', async () => {
        // ARRANGE
        const payload = { id: 'u1', rol: 'admin' };
        mockVerify.mockImplementation((token, clave, cb) => cb(null, payload));

        // ACT
        const resultado = validarToken('token-valido');

        // ASSERT
        await expect(resultado).resolves.toEqual(payload);
        expect(mockVerify).toHaveBeenCalledWith(
            'token-valido',
            'clave secreta',
            expect.any(Function)
        );
    });

    // Prueba 5 validarToken (token inválido o vencido)
    test('validarToken debe rechazar si jwt.verify devuelve error', async () => {
        // ARRANGE
        const simulatedError = new Error('jwt expired');
        mockVerify.mockImplementation((token, clave, cb) => cb(simulatedError));

        // ACT
        const resultado = validarToken('token-vencido');

        // ASSERT
        await expect(resultado).rejects.toBe(simulatedError);
    });
});