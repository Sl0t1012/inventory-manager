
const express = require('express');
const router = express.Router();

// ========================================
// MIDDLEWARES DE AUTENTICACIÓN
// ========================================
const { verifyToken } = require('../middlewares/authMiddleware');
const { verifyRole } = require('../middlewares/verifyRole');

// ========================================
// MIDDLEWARES DE VALIDACIÓN
// ========================================
const validateProduct = require('../middlewares/validateProduct');
const validateId = require('../middlewares/validateId');

// ========================================
// CONTROLADORES
// ========================================
const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStockProducts
} = require('../controllers/productController');

// ========================================
// OBTENER PRODUCTOS CON STOCK BAJO
// USER y ADMIN
// IMPORTANTE: esta ruta debe ir antes de /:id
// ========================================
router.get('/low-stock', verifyToken, getLowStockProducts);

// ========================================
// OBTENER TODOS LOS PRODUCTOS
// USER y ADMIN
// ========================================
router.get('/', verifyToken, getProducts);

// ========================================
// OBTENER UN PRODUCTO POR ID
// USER y ADMIN
// ========================================
router.get('/:id', verifyToken, validateId, getProductById);

// ========================================
// CREAR UN PRODUCTO
// Solo ADMIN
// ========================================
router.post(
    '/',
    verifyToken,
    verifyRole('ADMIN'),
    validateProduct,
    createProduct
);

// ========================================
// ACTUALIZAR UN PRODUCTO
// Solo ADMIN
// ========================================
router.put(
    '/:id',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    validateProduct,
    updateProduct
);

// ========================================
// ELIMINAR UN PRODUCTO
// Solo ADMIN
// ========================================
router.delete(
    '/:id',
    verifyToken,
    verifyRole('ADMIN'),
    validateId,
    deleteProduct
);

// ========================================
// EXPORTAR RUTAS
// ========================================
module.exports = router;
