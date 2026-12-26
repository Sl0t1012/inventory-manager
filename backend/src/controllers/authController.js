
const pool = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// ========================================
// CONFIGURACIÓN DE SEGURIDAD
// ========================================

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;
const MAX_PASSWORD_BYTES = 72;

// ========================================
// REGISTRAR USUARIO
// ========================================

const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        // Validar campos obligatorios
        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Nombre, correo y contraseña son obligatorios'
            });
        }

        // Validar nombre
        if (
            typeof name !== 'string' ||
            name.trim().length === 0 ||
            name.trim().length > 150
        ) {
            return res.status(400).json({
                message: 'El nombre debe tener entre 1 y 150 caracteres'
            });
        }

        // Validar correo
        if (
            typeof email !== 'string' ||
            email.trim().length === 0 ||
            email.trim().length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                message: 'El correo electrónico no es válido'
            });
        }

        // Validar contraseña
        if (
            typeof password !== 'string' ||
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
        ) {
            return res.status(400).json({
                message: 'La contraseña debe tener al menos 8 caracteres y no superar 72 bytes'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Verificar correo duplicado
        const existingUser = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: 'Ya existe un usuario con ese correo electrónico'
            });
        }

        // Encriptar contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        // Registro público: siempre asigna USER
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
             VALUES ($1, $2, $3, 'USER')
             RETURNING id, name, email, role, created_at`,
            [name.trim(), normalizedEmail, hashedPassword]
        );

        return res.status(201).json({
            message: 'Usuario registrado correctamente',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Error al registrar usuario:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un usuario con ese correo electrónico'
            });
        }

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// INICIAR SESIÓN
// ========================================

const login = async (req, res) => {
    const { email, password } = req.body || {};
    const ipAddress = req.ip;

    // Validar campos obligatorios
    if (!email || !password) {
        return res.status(400).json({
            message: 'Correo y contraseña son obligatorios'
        });
    }

    // Validar correo
    if (
        typeof email !== 'string' ||
        email.trim().length === 0 ||
        email.trim().length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        return res.status(400).json({
            message: 'El correo electrónico no es válido'
        });
    }

    // Validar contraseña
    if (
        typeof password !== 'string' ||
        password.length === 0 ||
        Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
    ) {
        return res.status(400).json({
            message: 'La contraseña debe ser válida'
        });
    }

    // Verificar JWT_SECRET
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado');

        return res.status(500).json({
            message: 'Error de configuración del servidor'
        });
    }

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Crear registro de IP si todavía no existe
        await client.query(
            `INSERT INTO login_ip_attempts (ip_address)
             VALUES ($1)
             ON CONFLICT (ip_address) DO NOTHING`,
            [ipAddress]
        );

        // Bloquear el registro para serializar los intentos
        const ipResult = await client.query(
            `SELECT *
             FROM login_ip_attempts
             WHERE ip_address = $1
             FOR UPDATE`,
            [ipAddress]
        );

        const ipRecord = ipResult.rows[0];

        // Comprobar bloqueo permanente
        if (ipRecord.blocked_at) {
            await client.query('COMMIT');
            transactionStarted = false;

            return res.status(429).json({
                message: 'Esta dirección IP está bloqueada. Contacta a un administrador.'
            });
        }

        // Comprobar si terminó la ventana de 15 minutos
        const windowExpired =
            Date.now() - new Date(ipRecord.window_started_at).getTime()
            >= WINDOW_MINUTES * 60 * 1000;

        const currentAttempts = windowExpired
            ? 0
            : ipRecord.failed_attempts;

        const normalizedEmail = email.trim().toLowerCase();

        // Buscar usuario
        const result = await client.query(
            `SELECT id, name, email, password, role
             FROM users
             WHERE email = $1`,
            [normalizedEmail]
        );

        let user = null;
        let passwordMatch = false;

        if (result.rows.length > 0) {
            user = result.rows[0];

            passwordMatch = await bcrypt.compare(
                password,
                user.password
            );
        }

        // ========================================
        // CREDENCIALES INCORRECTAS
        // ========================================

        if (!passwordMatch) {
            const newAttempts = currentAttempts + 1;
            const shouldBlock = newAttempts >= MAX_ATTEMPTS;

            await client.query(
                `UPDATE login_ip_attempts
                 SET failed_attempts = $2,
                     window_started_at = CASE
                         WHEN $3 THEN CURRENT_TIMESTAMP
                         ELSE window_started_at
                     END,
                     blocked_at = CASE
                         WHEN $4 THEN CURRENT_TIMESTAMP
                         ELSE blocked_at
                     END,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE ip_address = $1`,
                [
                    ipAddress,
                    newAttempts,
                    windowExpired,
                    shouldBlock
                ]
            );

            await client.query('COMMIT');
            transactionStarted = false;

            if (shouldBlock) {
                return res.status(429).json({
                    message: 'Has alcanzado el límite de intentos. Tu dirección IP ha sido bloqueada.'
                });
            }

            return res.status(401).json({
                message: 'Correo o contraseña incorrectos',
                remaining_attempts: MAX_ATTEMPTS - newAttempts
            });
        }

        // ========================================
        // CREDENCIALES CORRECTAS
        // ========================================

        // Reiniciar contador
        await client.query(
            `UPDATE login_ip_attempts
             SET failed_attempts = 0,
                 window_started_at = CURRENT_TIMESTAMP,
                 updated_at = CURRENT_TIMESTAMP
             WHERE ip_address = $1
               AND blocked_at IS NULL`,
            [ipAddress]
        );

        // Generar token JWT
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '8h'
            }
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Inicio de sesión exitoso',
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Error al revertir transacción:', rollbackError);
            }
        }

        console.error('Error al iniciar sesión:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ========================================
// OBTENER PERFIL DEL USUARIO AUTENTICADO
// ========================================

const getMe = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role, created_at, updated_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        return res.status(200).json({
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Error al obtener el perfil:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// ACTUALIZAR PERFIL DEL USUARIO AUTENTICADO
// ========================================

const updateMe = async (req, res) => {
    try {
        const { name, email } = req.body || {};

        if (name === undefined && email === undefined) {
            return res.status(400).json({
                message: 'Debes indicar el nombre o el correo electrónico'
            });
        }

        if (name !== undefined) {
            if (
                typeof name !== 'string' ||
                name.trim().length === 0 ||
                name.trim().length > 150
            ) {
                return res.status(400).json({
                    message: 'El nombre debe tener entre 1 y 150 caracteres'
                });
            }
        }

        if (email !== undefined) {
            if (
                typeof email !== 'string' ||
                email.trim().length === 0 ||
                email.trim().length > 150 ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
            ) {
                return res.status(400).json({
                    message: 'El correo electrónico no es válido'
                });
            }
        }

        const currentResult = await pool.query(
            `SELECT id, name, email
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (currentResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        const currentUser = currentResult.rows[0];
        const nextName =
            name === undefined ? currentUser.name : name.trim();
        const nextEmail =
            email === undefined
                ? currentUser.email
                : email.trim().toLowerCase();

        if (nextEmail !== currentUser.email) {
            const duplicate = await pool.query(
                `SELECT id
                 FROM users
                 WHERE email = $1
                   AND id <> $2`,
                [nextEmail, req.user.id]
            );

            if (duplicate.rows.length > 0) {
                return res.status(409).json({
                    message: 'Ya existe un usuario con ese correo electrónico'
                });
            }
        }

        const result = await pool.query(
            `UPDATE users
             SET name = $1,
                 email = $2,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3
             RETURNING id, name, email, role, created_at, updated_at`,
            [nextName, nextEmail, req.user.id]
        );

        return res.status(200).json({
            message: 'Perfil actualizado correctamente',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar el perfil:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un usuario con ese correo electrónico'
            });
        }

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// CAMBIAR CONTRASEÑA DEL USUARIO AUTENTICADO
// ========================================

const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body || {};

        if (
            typeof current_password !== 'string' ||
            current_password.length === 0
        ) {
            return res.status(400).json({
                message: 'Debes indicar tu contraseña actual'
            });
        }

        if (
            typeof new_password !== 'string' ||
            new_password.length < 8 ||
            Buffer.byteLength(new_password, 'utf8') > MAX_PASSWORD_BYTES
        ) {
            return res.status(400).json({
                message: 'La nueva contraseña debe tener al menos 8 caracteres y no superar 72 bytes'
            });
        }

        if (current_password === new_password) {
            return res.status(400).json({
                message: 'La nueva contraseña debe ser diferente a la actual'
            });
        }

        const result = await pool.query(
            `SELECT id, password
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        const passwordMatches = await bcrypt.compare(
            current_password,
            result.rows[0].password
        );

        if (!passwordMatches) {
            return res.status(400).json({
                message: 'La contraseña actual no es correcta'
            });
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);

        await pool.query(
            `UPDATE users
             SET password = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [hashedPassword, req.user.id]
        );

        return res.status(200).json({
            message: 'Contraseña actualizada correctamente'
        });

    } catch (error) {
        console.error('Error al cambiar la contraseña:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// EXPORTAR FUNCIONES
// ========================================

module.exports = {
    register,
    login,
    getMe,
    updateMe,
    changePassword
};
