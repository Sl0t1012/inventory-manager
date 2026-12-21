
const express = require('express');
const router = express.Router();

// Middlewares de autenticación y autorización
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/verifyRole');

// Middleware de validación
const validateId = require('../middlewares/validateId');

// Controladores
const {
    getUsers,
    getUserById,
    updateUserRole,
    deleteUser
} = require('../controllers/userController');

// ========================================
// OBTENER TODOS LOS USUARIOS
// SOLO ADMIN
// ========================================
router.get(
    '/',
    verifyToken,
    verifyRole('ADMIN'),
    getUsers
);

// ========================================
// OBTENER UN USUARIO POR ID
// SOLO ADMIN
// ========================================
router.get(
    '/:id',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    getUserById
);

// ========================================
// ACTUALIZAR ROL DE UN USUARIO
// SOLO ADMIN
// ========================================
router.put(
    '/:id/role',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    updateUserRole
);

// ========================================
// ELIMINAR UN USUARIO
// SOLO ADMIN
// ========================================
router.delete(
    '/:id',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    deleteUser
);

module.exports = router;
