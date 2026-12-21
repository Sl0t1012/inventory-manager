
const express = require('express');
const router = express.Router();

// ========================================
// MIDDLEWARE DE AUTENTICACIÓN
// ========================================
const { verifyToken } = require('../middlewares/authMiddleware');

// ========================================
// CONTROLADORES
// ========================================
const {
    getDashboardStats
} = require('../controllers/dashboardController');

// ========================================
// OBTENER ESTADÍSTICAS DEL DASHBOARD
// USER y ADMIN
// ========================================
router.get(
    '/',
    verifyToken,
    getDashboardStats
);

// ========================================
// EXPORTAR RUTAS
// ========================================
module.exports = router;
