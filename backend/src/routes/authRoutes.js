
const express = require('express');
const router = express.Router();

// ========================================
// IMPORTAR CONTROLADORES
// ========================================

const {
    register,
    login
} = require('../controllers/authController');

const {
    getBlockedIps,
    unlockIp
} = require('../controllers/loginSecurityController');

// ========================================
// IMPORTAR MIDDLEWARES
// ========================================

const {
    verifyToken
} = require('../middlewares/authMiddleware');

const {
    verifyRole
} = require('../middlewares/verifyRole');

// ========================================
// REGISTRAR USUARIO
// ========================================

router.post('/register', register);

// ========================================
// INICIAR SESIÓN
// ========================================

router.post('/login', login);

// ========================================
// CONSULTAR IP BLOQUEADAS (SOLO ADMIN)
// ========================================

router.get(
    '/blocked-ips',
    verifyToken,
    verifyRole('ADMIN'),
    getBlockedIps
);

// ========================================
// DESBLOQUEAR IP (SOLO ADMIN)
// ========================================

router.post(
    '/blocked-ips/unlock',
    verifyToken,
    verifyRole('ADMIN'),
    unlockIp
);

// ========================================
// EXPORTAR RUTAS
// ========================================

module.exports = router;
