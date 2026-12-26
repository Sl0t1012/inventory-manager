
require('dotenv').config();

// ========================================
// VALIDAR VARIABLES DE ENTORNO
// ========================================

if (!process.env.JWT_SECRET) {
    console.error('ERROR: JWT_SECRET no está configurado en el archivo .env');
    process.exit(1);
}

const express = require('express');
const cors = require('cors');
const pool = require('./config/database');

// ========================================
// IMPORTAR RUTAS
// ========================================

const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const stockMovementRoutes = require('./routes/stockMovementRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');

// ========================================
// IMPORTAR MIDDLEWARES
// ========================================

const { verifyToken } = require('./middlewares/authMiddleware');
const { verifyRole } = require('./middlewares/verifyRole');

// ========================================
// INICIALIZAR APLICACIÓN
// ========================================

const app = express();

// ========================================
// MIDDLEWARES GENERALES
// ========================================

app.use(cors());
app.use(express.json());

// ========================================
// RUTA PRINCIPAL
// ========================================

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'API Inventory Manager funcionando correctamente'
    });
});

// ========================================
// RUTAS DE LOS MÓDULOS
// ========================================

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/stock-movements', stockMovementRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);

// ========================================
// RUTA PROTEGIDA
// ========================================

app.get('/api/protected', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Acceso autorizado',
        user: req.user
    });
});

// ========================================
// RUTA SOLO ADMINISTRADORES
// ========================================

app.get('/api/admin', verifyToken, verifyRole('ADMIN'), (req, res) => {
    res.status(200).json({
        message: 'Bienvenido al área de administración',
        user: req.user
    });
});

// ========================================
// TEST DE CONEXIÓN A BASE DE DATOS
// ========================================

app.get('/api/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.status(200).json({
            message: 'Conexión a PostgreSQL exitosa',
            time: result.rows[0].now
        });

    } catch (error) {
        console.error('Error de conexión a PostgreSQL:', error);

        res.status(500).json({
            message: 'Error al conectar con PostgreSQL'
        });
    }
});

// ========================================
// RUTA NO ENCONTRADA
// ========================================

app.use((req, res) => {
    res.status(404).json({
        message: 'Ruta no encontrada'
    });
});

// ========================================
// MANEJO GLOBAL DE ERRORES
// ========================================

app.use((err, req, res, next) => {
    console.error('Error del servidor:', err);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            message: 'El cuerpo de la solicitud no es un JSON válido'
        });
    }

    res.status(500).json({
        message: 'Error interno del servidor'
    });
});

// ========================================
// INICIAR SERVIDOR
// ========================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
