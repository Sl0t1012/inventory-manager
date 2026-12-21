
const express = require('express');
const router = express.Router();

// ========================================
// MIDDLEWARES DE AUTENTICACIÓN Y AUTORIZACIÓN
// ========================================
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/verifyRole');

// ========================================
// MIDDLEWARES DE VALIDACIÓN
// ========================================
const validateId = require('../middlewares/validateId');
const validateStockMovement = require('../middlewares/validateStockMovement');
const validateStockMovementCorrection = require('../middlewares/validateStockMovementCorrection');
const validateBulkStockMovement = require('../middlewares/validateBulkStockMovement');

// ========================================
// CONTROLADORES
// ========================================
const {
    getStockMovements,
    getStockMovementsByProduct,
    createStockMovement,
    createBulkStockMovement,
    correctStockMovement,
    getStockMovementCorrections
} = require('../controllers/stockMovementController');

// ========================================
// OBTENER TODOS LOS MOVIMIENTOS
// ADMIN Y USER
// ========================================
router.get(
    '/',
    verifyToken,
    getStockMovements
);

// ========================================
// OBTENER MOVIMIENTOS DE UN PRODUCTO
// ADMIN Y USER
// ========================================
router.get(
    '/product/:id',
    verifyToken,
    validateId,
    getStockMovementsByProduct
);

// ========================================
// REGISTRAR SALIDA MÚLTIPLE
// ADMIN Y USER
// ========================================
router.post(
    '/bulk',
    verifyToken,
    validateBulkStockMovement,
    createBulkStockMovement
);

// ========================================
// REGISTRAR MOVIMIENTO INDIVIDUAL
// ADMIN Y USER
// ========================================
router.post(
    '/',
    verifyToken,
    validateStockMovement,
    createStockMovement
);

// ========================================
// CORREGIR MOVIMIENTO
// SOLO ADMIN
// ========================================
router.put(
    '/:id/correction',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    validateStockMovementCorrection,
    correctStockMovement
);

// ========================================
// CONSULTAR HISTORIAL DE CORRECCIONES
// ADMIN Y USER
// ========================================
router.get(
    '/:id/corrections',
    verifyToken,
    validateId,
    getStockMovementCorrections
);

// ========================================
// EXPORTAR RUTAS
// ========================================
module.exports = router;
