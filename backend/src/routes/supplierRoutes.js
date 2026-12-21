
const express = require('express');
const router = express.Router();

// Middlewares de autenticación y autorización
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/verifyRole');

// Middlewares de validación
const validateId = require('../middlewares/validateId');
const validateSupplier = require('../middlewares/validateSupplier');

// Controladores
const {
    getSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deleteSupplier
} = require('../controllers/supplierController');

// ========================================
// OBTENER TODOS LOS PROVEEDORES
// USER y ADMIN
// ========================================
router.get('/', verifyToken, getSuppliers);

// ========================================
// OBTENER UN PROVEEDOR POR ID
// USER y ADMIN
// ========================================
router.get('/:id', verifyToken, validateId, getSupplierById);

// ========================================
// CREAR UN PROVEEDOR
// SOLO ADMIN
// ========================================
router.post('/', verifyToken, verifyRole('ADMIN'), validateSupplier, createSupplier);

// ========================================
// ACTUALIZAR UN PROVEEDOR
// SOLO ADMIN
// ========================================
router.put('/:id', verifyToken, verifyRole('ADMIN'), validateId, validateSupplier, updateSupplier);

// ========================================
// ELIMINAR UN PROVEEDOR
// SOLO ADMIN
// ========================================
router.delete('/:id', verifyToken, verifyRole('ADMIN'), validateId, deleteSupplier);

module.exports = router;
