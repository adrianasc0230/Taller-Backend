import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import request from 'supertest';

// =====================================================
// 1. MOCKS (siempre antes de importar el servidor)
// =====================================================

// bcryptjs
const mockBcrypt = { hash: jest.fn(), compare: jest.fn() };
jest.unstable_mockModule('bcryptjs', () => ({ default: mockBcrypt }));

// nodemailer (lo usa forgotPassword)
const mockSendMail = jest.fn();
jest.unstable_mockModule('nodemailer', () => ({
    default: { createTransport: jest.fn(() => ({ sendMail: mockSendMail })) },
}));

// Middleware de imágenes
jest.unstable_mockModule('../src/middleware/uploadImage.js', () => ({
    uploadSingleImage: jest.fn((req, res, cb) => {
        req.file = { filename: 'imagen_prueba.png' };
        cb(null);
    }),
    uploadUserImage: jest.fn((req, res, cb) => {
        req.file = { filename: 'usuario_prueba.png' };
        cb(null);
    }),
}));

// Modelo de usuario
const mockSave = jest.fn();
const mockModelUser = jest.fn().mockImplementation((datos) => ({
    ...datos,
    save: mockSave,
}));
mockModelUser.find = jest.fn();
mockModelUser.findById = jest.fn();
mockModelUser.findOne = jest.fn();
mockModelUser.findByIdAndDelete = jest.fn();
mockModelUser.findByIdAndUpdate = jest.fn();
jest.unstable_mockModule('../src/models/modelUsuer.js', () => ({
    default: mockModelUser,
}));

// =====================================================
// 2. IMPORTAR (después de los mocks)
// =====================================================
const { default: modelUsuer } = await import('../src/models/modelUsuer.js');
const { default: servidor } = await import('../src/server.js');

// =====================================================
// 3. PRUEBAS
// =====================================================
describe('PRUEBA DE INTEGRACION: Rutas /users (Estilo postman)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'log').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    // Prueba 1: GET /users
    test('GET /users status 200', async () => {
        // ARRANGE
        const usuariosMock = [{ _id: 'u1', name: 'Ana', email: 'ana@mail.com' }];
        modelUsuer.find.mockResolvedValue(usuariosMock);

        // ACT
        const respuesta = await request(servidor).get('/user').send();

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(respuesta.headers['content-type']).toMatch(/json/);
        expect(respuesta.body).toEqual({
            message: 'Usuarios encontrados exitosamente',
            data: usuariosMock,
        });
    });

    // Prueba 2: GET /users cuando falla la base de datos
    test('GET /users responde el mensaje de error si falla la bd', async () => {
        // ARRANGE
        modelUsuer.find.mockRejectedValue(new Error('Fallo de conexion'));

        // ACT
        const respuesta = await request(servidor).get('/user').send();

        // ASSERT
        // El controlador no usa res.status(), por eso el error también llega como 200
        expect(respuesta.statusCode).toBe(200);
        expect(respuesta.body.message).toBe('Ocurrió un error al encontrar los usuarios');
    });

    // Prueba 3: POST /users
    test('POST /users crea el usuario con la contraseña hasheada', async () => {
        // ARRANGE
        mockBcrypt.hash.mockResolvedValue('hash123');
        mockSave.mockResolvedValue({ _id: 'u1', rol: 'user' });

        // ACT
        const respuesta = await request(servidor)
            .post('/user')
            .send({ name: 'Ana', email: 'ana@mail.com', password: '1234' });

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(mockBcrypt.hash).toHaveBeenCalledWith('1234', 12);
        expect(respuesta.body).toEqual({
            message: 'Usuario creado exitosamente con el rol de: user',
            data: { _id: 'u1', rol: 'user' },
        });
    });

    // Prueba 4: GET /users/:id
    test('GET /users/:id devuelve el usuario', async () => {
        // ARRANGE
        modelUsuer.findById.mockResolvedValue({ _id: 'u1', name: 'Ana' });

        // ACT
        const respuesta = await request(servidor).get('/user/u1').send();

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(modelUsuer.findById).toHaveBeenCalledWith('u1');
        expect(respuesta.body.message).toBe('Usuario encontrado');
    });

    // Prueba 5: PUT /users/:id
    test('PUT /users/:id actualiza el usuario', async () => {
        // ARRANGE
        // Imagen por defecto: así el controlador no toca el disco real
        modelUsuer.findById.mockResolvedValue({
            _id: 'u1',
            image: 'images/users/logindefault.png',
        });
        modelUsuer.findByIdAndUpdate.mockResolvedValue({ _id: 'u1', name: 'Ana Nueva' });

        // ACT
        const respuesta = await request(servidor)
            .put('/user/u1')
            .send({ name: 'Ana Nueva' });

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(modelUsuer.findByIdAndUpdate).toHaveBeenCalledWith(
            'u1',
            { name: 'Ana Nueva', image: 'images/users/usuario_prueba.png' },
            { new: true }
        );
        expect(respuesta.body.message).toBe('Usuario actualizado exitosamente');
    });

    // Prueba 6: DELETE /users/:id
    test('DELETE /users/:id elimina el usuario', async () => {
        // ARRANGE
        modelUsuer.findByIdAndDelete.mockResolvedValue({
            _id: 'u1',
            image: 'images/users/logindefault.png',
        });

        // ACT
        const respuesta = await request(servidor).delete('/user/u1').send();

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(respuesta.body).toEqual({
            message: 'El usuario con el ID:u1 ha sido borrado',
            data: null,
        });
    });

    // Prueba 7: POST /users/forgotPassword
    test('POST /users/forgotPassword envía la contraseña temporal', async () => {
        // ARRANGE
        process.env.EMAIL_NODE = 'soporte@test.com';
        process.env.PASS_NODE = 'clave-test';
        modelUsuer.findOne.mockResolvedValue({
            name: 'Ana',
            save: jest.fn().mockResolvedValue(),
        });
        mockBcrypt.hash.mockResolvedValue('hash-temporal');
        mockSendMail.mockResolvedValue({});

        // ACT
        const respuesta = await request(servidor)
            .post('/user/forgotPassword')
            .send({ email: 'ana@mail.com' });

        // ASSERT
        expect(respuesta.statusCode).toBe(200);
        expect(mockSendMail).toHaveBeenCalledWith(
            expect.objectContaining({ to: 'ana@mail.com' })
        );
        expect(respuesta.body).toEqual({
            result: 'fine',
            message: 'se ha enviado una nueva contraseña al correo registrado',
        });
    });
});