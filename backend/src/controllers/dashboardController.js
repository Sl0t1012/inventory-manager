
const pool = require('../config/database');

// ========================================
// OBTENER ESTADÍSTICAS DEL DASHBOARD
// ========================================
const getDashboardStats = async (req, res) => {
    try {

        // Consultar estadísticas generales
        const query = `
            SELECT
                (SELECT COUNT(*) FROM products) AS total_products,

                (SELECT COUNT(*) FROM categories) AS total_categories,

                (SELECT COUNT(*) FROM suppliers) AS total_suppliers,

                (
                    SELECT COALESCE(
                        SUM(price * stock),
                        0
                    )
                    FROM products
                ) AS total_inventory_value,

                (
                    SELECT COUNT(*)
                    FROM products
                    WHERE stock <= min_stock
                ) AS low_stock_products,

                (
                    SELECT COUNT(*)
                    FROM stock_movements
                    WHERE type = 'IN'
                ) AS total_entries,

                (
                    SELECT COUNT(*)
                    FROM stock_movements
                    WHERE type = 'OUT'
                ) AS total_exits;
        `;

        const result = await pool.query(query);

        const stats = result.rows[0];

        res.status(200).json({
            message: 'Estadísticas obtenidas correctamente',

            statistics: {
                total_products: Number(stats.total_products),
                total_categories: Number(stats.total_categories),
                total_suppliers: Number(stats.total_suppliers),
                total_inventory_value: Number(stats.total_inventory_value),
                low_stock_products: Number(stats.low_stock_products),
                total_entries: Number(stats.total_entries),
                total_exits: Number(stats.total_exits)
            }
        });

    } catch (error) {

        console.error(
            'Error al obtener estadísticas del dashboard:',
            error
        );

        res.status(500).json({
            message: 'Error al obtener las estadísticas del dashboard'
        });
    }
};

// ========================================
// EXPORTAR CONTROLADORES
// ========================================
module.exports = {
    getDashboardStats
};
