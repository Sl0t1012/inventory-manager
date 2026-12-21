
const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middlewares/authMiddleware');

const {
    getInventoryReport,
    getLowStockReport,
    getMovementsReport
} = require('../controllers/reportController');

// ========================================
// REPORTE DE INVENTARIO ACTUAL
// ========================================

router.get(
    '/inventory',
    verifyToken,
    getInventoryReport
);

// ========================================
// REPORTE DE PRODUCTOS CON STOCK BAJO
// ========================================

router.get(
    '/low-stock',
    verifyToken,
    getLowStockReport
);

// ========================================
// REPORTE DE MOVIMIENTOS
// ========================================

router.get(
    '/movements',
    verifyToken,
    getMovementsReport
);

module.exports = router;
