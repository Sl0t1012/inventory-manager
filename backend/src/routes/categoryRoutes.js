
const express = require('express');
const router = express.Router();

// Middlewares de autenticación y autorización
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/verifyRole');

// Middleware de validación
const validateId = require('../middlewares/validateId');

// Controladores
const {
    getCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
} = require('../controllers/categoryController');

// ========================================
// OBTENER TODAS LAS CATEGORÍAS
// USER y ADMIN
// ========================================
router.get('/', verifyToken, getCategories);

// ========================================
// OBTENER UNA CATEGORÍA POR ID
// USER y ADMIN
// ========================================
router.get('/:id', verifyToken, validateId, getCategoryById);

// ========================================
// CREAR UNA CATEGORÍA
// SOLO ADMIN
// ========================================
router.post('/', verifyToken, verifyRole('ADMIN'), createCategory);

// ========================================
// ACTUALIZAR UNA CATEGORÍA
// SOLO ADMIN
// ========================================
router.put('/:id', verifyToken, verifyRole('ADMIN'), validateId, updateCategory);

// ========================================
// ELIMINAR UNA CATEGORÍA
// SOLO ADMIN
// ========================================
router.delete('/:id', verifyToken, verifyRole('ADMIN'), validateId, deleteCategory);

module.exports = router;
