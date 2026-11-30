import { describe, expect, test } from '@jest/globals';
import modelUsuer from '../src/models/modelUsuer.js';

// Documento correcto: cada prueba parte de aquí y rompe UNA sola regla
const datosValidos = {
    name: 'Ana Maria',
    email: 'ana@mail.com',
    password: 'Abcdef1!',
    idCard: '1000123456',
    telefono: '3001234567',
};

// Devuelve los errores de validación por campo, o null si el documento es válido
async function validar(datos) {
    try {
        await new modelUsuer(datos).validate();
        return null;
    } catch (error) {
        return error.errors;
    }
}

describe('PRUEBA UNITARIA AGROANIMA: modelUsuer.js', () => {
    // ---------- Camino feliz y valores por defecto ----------

    // Prueba 1
    test('debe validar un usuario con todos los campos correctos', async () => {
        expect(await validar(datosValidos)).toBeNull();
    });

    // Prueba 2 (default de rol)
    test('debe asignar rol "user" por defecto si no se envía', () => {
        const usuario = new modelUsuer(datosValidos);
        expect(usuario.rol).toBe('user');
    });

    // Prueba 3 (default de image)
    test('debe asignar la imagen por defecto si no se envía', () => {
        const usuario = new modelUsuer(datosValidos);
        expect(usuario.image).toBe('images/users/logindefault.png');
    });

    // ---------- rol: setter (línea 24) y enum ----------

    // Prueba 4 (rama verdadera del setter)
    test('debe convertir el rol a minúsculas', () => {
        const usuario = new modelUsuer({ ...datosValidos, rol: 'ADMIN' });
        expect(usuario.rol).toBe('admin');
    });

    // Prueba 5 (rama falsa del setter)
    test('debe asignar "user" si el rol llega vacío', () => {
        const usuario = new modelUsuer({ ...datosValidos, rol: '' });
        expect(usuario.rol).toBe('user');
    });

    // Prueba 6 (enum)
    test('debe rechazar un rol que no está en la lista', async () => {
        const errores = await validar({ ...datosValidos, rol: 'superadmin' });
        expect(errores.rol).toBeDefined();
    });

    // ---------- Campos obligatorios ----------

    // Pruebas 7 a 11 (una por campo, con test.each)
    test.each(['name', 'email', 'password', 'idCard', 'telefono'])(
        'debe rechazar un usuario sin %s',
        async (campo) => {
            const datos = { ...datosValidos };
            delete datos[campo];
            const errores = await validar(datos);
            expect(errores[campo]).toBeDefined();
        }
    );

    // ---------- name ----------

    // Prueba 12
    test('debe rechazar un nombre con números', async () => {
        const errores = await validar({ ...datosValidos, name: 'Ana123' });
        expect(errores.name.message).toBe('Invalid name');
    });

    // Prueba 13
    test('debe aceptar un nombre con tildes y espacios', async () => {
        expect(await validar({ ...datosValidos, name: 'José Peña' })).toBeNull();
    });

    // Prueba 14 (trim)
    test('debe recortar los espacios del nombre', () => {
        const usuario = new modelUsuer({ ...datosValidos, name: '  Ana  ' });
        expect(usuario.name).toBe('Ana');
    });

    // ---------- email ----------

    // Prueba 15
    test('debe rechazar un email con formato inválido', async () => {
        const errores = await validar({ ...datosValidos, email: 'esto-no-es-un-correo' });
        expect(errores.email.message).toMatch(/Invalid email/);
    });

    // ---------- password ----------

    // Prueba 16
    test('debe rechazar una contraseña sin mayúscula', async () => {
        const errores = await validar({ ...datosValidos, password: 'abcdefg1!' });
        expect(errores.password.message).toMatch(/Invalid password/);
    });

    // Prueba 17
    test('debe rechazar una contraseña de menos de 8 caracteres', async () => {
        const errores = await validar({ ...datosValidos, password: 'Ab1!' });
        expect(errores.password).toBeDefined();
    });

    // Prueba 18
    test('debe aceptar una contraseña con mayúscula, minúscula, número y símbolo', async () => {
        expect(await validar({ ...datosValidos, password: 'Abcdef1!' })).toBeNull();
    });

    // Prueba 19 (documenta un hallazgo: el regex no tiene "$" al final)
    test('acepta una contraseña de 20 caracteres aunque la regla dice máximo 15', async () => {
        const larga = 'Abcdefg1!' + 'a'.repeat(11); // 20 caracteres
        expect(await validar({ ...datosValidos, password: larga })).toBeNull();
    });

    // Prueba 20 (hallazgo: un hash de bcrypt cuyo 8º carácter es "." falla)
    test('rechaza un hash de bcrypt cuyo 8º carácter es "."', async () => {
        const hash = '$2a$12$.' + 'Abcdefghijklmnopqrstuv0123456789ABCDEFGHIJKLMNO';
        const errores = await validar({ ...datosValidos, password: hash });
        expect(errores.password).toBeDefined();
    });

    // Prueba 21 (el mismo hash con otro 8º carácter sí pasa)
    test('acepta un hash de bcrypt cuyo 8º carácter es alfanumérico', async () => {
        const hash = '$2a$12$N' + 'fG7kq9XeYz0aBcDeFgHiJkLmNoPqRsTuVwXyZ01234';
        expect(await validar({ ...datosValidos, password: hash })).toBeNull();
    });

    // ---------- telefono ----------

    // Prueba 22
    test('debe rechazar un teléfono demasiado corto', async () => {
        const errores = await validar({ ...datosValidos, telefono: '123' });
        expect(errores.telefono).toBeDefined();
    });

    // Prueba 23
    test('debe aceptar un teléfono con prefijo +', async () => {
        expect(await validar({ ...datosValidos, telefono: '+573001234567' })).toBeNull();
    });
});