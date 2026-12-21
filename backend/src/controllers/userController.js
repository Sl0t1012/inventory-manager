
const pool = require('../config/database');

// ========================================
// OBTENER TODOS LOS USUARIOS
// ========================================

const getUsers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                name,
                email,
                role,
                created_at,
                updated_at
             FROM users
             ORDER BY id ASC`
        );

        return res.status(200).json(result.rows);

    } catch (error) {
        console.error('Error al obtener usuarios:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// OBTENER UN USUARIO POR ID
// ========================================

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                id,
                name,
                email,
                role,
                created_at,
                updated_at
             FROM users
             WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        return res.status(200).json(result.rows[0]);

    } catch (error) {
        console.error('Error al obtener usuario:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// ACTUALIZAR ROL DE UN USUARIO
// ========================================

const updateUserRole = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { id } = req.params;
        const { role } = req.body;

        // Validar rol
        if (
            typeof role !== 'string' ||
            !['ADMIN', 'USER'].includes(role)
        ) {
            return res.status(400).json({
                message: 'El rol debe ser ADMIN o USER'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Bloquear operaciones simultáneas de administración de usuarios
        await client.query(
            'LOCK TABLE users IN EXCLUSIVE MODE'
        );

        // Buscar usuario
        const userResult = await client.query(
            `SELECT id, name, email, role
             FROM users
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (userResult.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        const user = userResult.rows[0];

        // Evitar que el administrador se quite su propio rol
        if (
            Number(req.user.id) === Number(id) &&
            role !== 'ADMIN'
        ) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'No puedes quitarte tu propio rol de administrador'
            });
        }

        // Evitar quitar el rol al último administrador
        if (user.role === 'ADMIN' && role === 'USER') {
            const adminResult = await client.query(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'ADMIN'`
            );

            if (Number(adminResult.rows[0].total) <= 1) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    message: 'No puedes quitar el rol al último administrador'
                });
            }
        }

        // Actualizar rol
        const result = await client.query(
            `UPDATE users
             SET role = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING
                id,
                name,
                email,
                role,
                created_at,
                updated_at`,
            [role, id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Rol actualizado correctamente',
            user: result.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Error al revertir transacción:', rollbackError);
            }
        }

        console.error('Error al actualizar rol:', error);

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
// ELIMINAR UN USUARIO
// ========================================

const deleteUser = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { id } = req.params;

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Bloquear operaciones simultáneas de administración de usuarios
        await client.query(
            'LOCK TABLE users IN EXCLUSIVE MODE'
        );

        // Buscar y bloquear usuario
        const userResult = await client.query(
            `SELECT id, name, email, role
             FROM users
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (userResult.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Usuario no encontrado'
            });
        }

        const user = userResult.rows[0];

        // Evitar que el administrador elimine su propia cuenta
        if (Number(req.user.id) === Number(id)) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'No puedes eliminar tu propia cuenta'
            });
        }

        // Evitar eliminar al último administrador
        if (user.role === 'ADMIN') {
            const adminResult = await client.query(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'ADMIN'`
            );

            if (Number(adminResult.rows[0].total) <= 1) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    message: 'No puedes eliminar al último administrador'
                });
            }
        }

        // Eliminar usuario
        await client.query(
            `DELETE FROM users
             WHERE id = $1`,
            [id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Usuario eliminado correctamente',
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

        console.error('Error al eliminar usuario:', error);

        // Usuario con registros relacionados
        if (error.code === '23503' || error.code === '23001') {
            return res.status(409).json({
                message: 'No se puede eliminar el usuario porque tiene registros asociados'
            });
        }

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
// EXPORTAR FUNCIONES
// ========================================

module.exports = {
    getUsers,
    getUserById,
    updateUserRole,
    deleteUser
};
