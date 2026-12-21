
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// ========================================
// VERIFICAR AUTENTICACIÓN MEDIANTE JWT
// ========================================

const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Comprobar encabezado
        if (!authHeader) {
            return res.status(401).json({
                message: 'Token de autenticación requerido'
            });
        }

        const parts = authHeader.split(' ');

        if (
            parts.length !== 2 ||
            parts[0] !== 'Bearer' ||
            !parts[1]
        ) {
            return res.status(401).json({
                message: 'Formato de token inválido'
            });
        }

        // Comprobar secreto JWT
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET no está configurado');

            return res.status(500).json({
                message: 'Error de configuración del servidor'
            });
        }

        // Verificar token
        const token = parts[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Verificar que el usuario siga existiendo
        const result = await pool.query(
            `SELECT id, name, email, role
             FROM users
             WHERE id = $1`,
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'El usuario asociado al token ya no existe'
            });
        }

        const user = result.rows[0];

        // Comprobar que el rol del token siga vigente
        if (user.role !== decoded.role) {
            return res.status(401).json({
                message: 'El rol del usuario ha cambiado. Inicia sesión nuevamente'
            });
        }

        // Guardar datos actuales del usuario
        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: 'El token ha expirado'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                message: 'Token inválido'
            });
        }

        console.error('Error al verificar autenticación:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};

// ========================================
// EXPORTAR MIDDLEWARE
// ========================================

module.exports = {
    verifyToken
};
