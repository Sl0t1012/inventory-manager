
const pool = require('../config/database');

// ========================================
// VALIDAR FECHAS REALES
// ========================================

const isValidDate = (date) => {
    const [year, month, day] = date.split('-').map(Number);

    if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }

    const parsedDate = new Date(0);

    parsedDate.setUTCHours(0, 0, 0, 0);
    parsedDate.setUTCFullYear(year, month - 1, day);

    return (
        parsedDate.getUTCFullYear() === year &&
        parsedDate.getUTCMonth() === month - 1 &&
        parsedDate.getUTCDate() === day
    );
};

// ========================================
// REPORTE DE INVENTARIO ACTUAL
// ========================================

const getInventoryReport = async (req, res) => {
    try {
        const query = `
            SELECT
                p.id,
                p.name,
                p.sku,
                p.price,
                p.stock,
                p.min_stock,
                c.name AS category,
                (p.price * p.stock) AS total_value,
                CASE
                    WHEN p.stock <= p.min_stock THEN 'LOW'
                    ELSE 'NORMAL'
                END AS stock_status
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            ORDER BY p.name ASC;
        `;

        const result = await pool.query(query);

        const totalValue = result.rows.reduce(
            (total, product) => total + Number(product.total_value),
            0
        );

        res.status(200).json({
            message: 'Reporte de inventario obtenido correctamente',
            summary: {
                total_products: result.rows.length,
                total_inventory_value: totalValue
            },
            products: result.rows
        });

    } catch (error) {
        console.error('Error al generar reporte de inventario:', error);

        res.status(500).json({
            message: 'Error al generar el reporte de inventario'
        });
    }
};

// ========================================
// REPORTE DE PRODUCTOS CON STOCK BAJO
// ========================================

const getLowStockReport = async (req, res) => {
    try {
        const query = `
            SELECT
                p.id,
                p.name,
                p.sku,
                p.price,
                p.stock,
                p.min_stock,
                c.name AS category,
                (p.min_stock - p.stock) AS stock_deficit
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.stock <= p.min_stock
            ORDER BY p.stock ASC, p.name ASC;
        `;

        const result = await pool.query(query);

        res.status(200).json({
            message: 'Reporte de stock bajo obtenido correctamente',
            summary: {
                total_products: result.rows.length
            },
            products: result.rows
        });

    } catch (error) {
        console.error('Error al generar reporte de stock bajo:', error);

        res.status(500).json({
            message: 'Error al generar el reporte de stock bajo'
        });
    }
};

// ========================================
// REPORTE DE MOVIMIENTOS DE INVENTARIO
// UTILIZA EL ÚLTIMO ESTADO CORREGIDO
// ========================================

const getMovementsReport = async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

        // VALIDAR FORMATO DE FECHAS

        if (start_date && !dateRegex.test(start_date)) {
            return res.status(400).json({
                message: 'La fecha de inicio debe tener formato YYYY-MM-DD'
            });
        }

        if (end_date && !dateRegex.test(end_date)) {
            return res.status(400).json({
                message: 'La fecha de término debe tener formato YYYY-MM-DD'
            });
        }

        // VALIDAR FECHAS REALES

        if (start_date && !isValidDate(start_date)) {
            return res.status(400).json({
                message: 'La fecha de inicio no es válida'
            });
        }

        if (end_date && !isValidDate(end_date)) {
            return res.status(400).json({
                message: 'La fecha de término no es válida'
            });
        }

        // VALIDAR RANGO DE FECHAS

        if (start_date && end_date && start_date > end_date) {
            return res.status(400).json({
                message: 'La fecha de inicio no puede ser posterior a la fecha de término'
            });
        }

        // CONSULTAR MOVIMIENTOS CON SU ÚLTIMA CORRECCIÓN

        let query = `
            SELECT
                sm.id,
                sm.product_id,
                p.name AS product_name,
                p.sku,

                COALESCE(
                    latest.corrected_type,
                    sm.type
                ) AS type,

                COALESCE(
                    latest.corrected_quantity,
                    sm.quantity
                ) AS quantity,

                COALESCE(
                    latest.corrected_description,
                    sm.description
                ) AS description,

                sm.created_at,

                CASE
                    WHEN latest.id IS NOT NULL THEN true
                    ELSE false
                END AS is_corrected

            FROM stock_movements sm

            INNER JOIN products p
                ON p.id = sm.product_id

            LEFT JOIN LATERAL (
                SELECT
                    c.id,
                    c.corrected_type,
                    c.corrected_quantity,
                    c.corrected_description

                FROM stock_movement_corrections c

                WHERE c.movement_id = sm.id

                ORDER BY c.id DESC

                LIMIT 1
            ) latest ON true

            WHERE 1 = 1
        `;

        const values = [];

        // FILTRO FECHA INICIAL

        if (start_date) {
            values.push(start_date);

            query += `
                AND sm.created_at >= $${values.length}::date
            `;
        }

        // FILTRO FECHA FINAL
        // INCLUYE TODO EL DÍA SELECCIONADO

        if (end_date) {
            values.push(end_date);

            query += `
                AND sm.created_at < (
                    $${values.length}::date + INTERVAL '1 day'
                )
            `;
        }

        query += `
            ORDER BY sm.created_at DESC, sm.id DESC
        `;

        const result = await pool.query(query, values);

        // CALCULAR TOTALES UTILIZANDO
        // LAS CANTIDADES Y TIPOS CORREGIDOS

        const totalEntries = result.rows
            .filter(movement => movement.type === 'IN')
            .reduce(
                (total, movement) => total + Number(movement.quantity),
                0
            );

        const totalExits = result.rows
            .filter(movement => movement.type === 'OUT')
            .reduce(
                (total, movement) => total + Number(movement.quantity),
                0
            );

        res.status(200).json({
            message: 'Reporte de movimientos obtenido correctamente',

            summary: {
                total_movements: result.rows.length,
                total_entry_quantity: totalEntries,
                total_exit_quantity: totalExits
            },

            movements: result.rows
        });

    } catch (error) {
        console.error('Error al generar reporte de movimientos:', error);

        res.status(500).json({
            message: 'Error al generar el reporte de movimientos'
        });
    }
};

// ========================================
// EXPORTAR FUNCIONES
// ========================================

module.exports = {
    getInventoryReport,
    getLowStockReport,
    getMovementsReport
};
