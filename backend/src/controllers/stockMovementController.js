
const pool = require('../config/database');

// ========================================
// OBTENER TODOS LOS MOVIMIENTOS
// MUESTRA EL ÚLTIMO ESTADO CORREGIDO
// ========================================
const getStockMovements = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                sm.id,
                sm.product_id,
                p.name AS product_name,
                p.sku,
                COALESCE(latest.corrected_type, sm.type) AS type,
                COALESCE(latest.corrected_quantity, sm.quantity) AS quantity,
                COALESCE(latest.corrected_description, sm.description) AS description,
                sm.created_at,
                CASE
                    WHEN latest.id IS NOT NULL THEN true
                    ELSE false
                END AS is_corrected
             FROM stock_movements sm
             INNER JOIN products p ON sm.product_id = p.id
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
             ORDER BY sm.created_at DESC, sm.id DESC`
        );

        return res.status(200).json(result.rows);

    } catch (error) {
        console.error('Error al obtener movimientos:', error);

        return res.status(500).json({
            message: 'Error al obtener los movimientos de inventario'
        });
    }
};

// ========================================
// OBTENER MOVIMIENTOS POR PRODUCTO
// ========================================
const getStockMovementsByProduct = async (req, res) => {
    const { id } = req.params;

    try {
        const productResult = await pool.query(
            `SELECT id, name
             FROM products
             WHERE id = $1`,
            [id]
        );

        if (productResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        const result = await pool.query(
            `SELECT
                sm.id,
                sm.product_id,
                p.name AS product_name,
                p.sku,
                COALESCE(latest.corrected_type, sm.type) AS type,
                COALESCE(latest.corrected_quantity, sm.quantity) AS quantity,
                COALESCE(latest.corrected_description, sm.description) AS description,
                sm.created_at,
                CASE
                    WHEN latest.id IS NOT NULL THEN true
                    ELSE false
                END AS is_corrected
             FROM stock_movements sm
             INNER JOIN products p ON sm.product_id = p.id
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
             WHERE sm.product_id = $1
             ORDER BY sm.created_at DESC, sm.id DESC`,
            [id]
        );

        return res.status(200).json(result.rows);

    } catch (error) {
        console.error('Error al obtener movimientos del producto:', error);

        return res.status(500).json({
            message: 'Error al obtener los movimientos del producto'
        });
    }
};

// ========================================
// CREAR MOVIMIENTO INDIVIDUAL
// ========================================
const createStockMovement = async (req, res) => {
    const { product_id, type, quantity, description } = req.body;

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const productResult = await client.query(
            `SELECT id, name, stock
             FROM products
             WHERE id = $1
             FOR UPDATE`,
            [product_id]
        );

        if (productResult.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        const product = productResult.rows[0];
        const currentStock = Number(product.stock);

        let newStock;

        if (type === 'IN') {
            newStock = currentStock + quantity;
        } else {
            if (quantity > currentStock) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    message: 'Stock insuficiente para realizar esta salida',
                    available_stock: currentStock
                });
            }

            newStock = currentStock - quantity;
        }

        if (
            !Number.isSafeInteger(newStock) ||
            newStock < 0 ||
            newStock > 2147483647
        ) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'El movimiento produciría un stock inválido'
            });
        }

        await client.query(
            `UPDATE products
             SET stock = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [newStock, product_id]
        );

        const movementResult = await client.query(
            `INSERT INTO stock_movements (
                product_id,
                type,
                quantity,
                description
             )
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [
                product_id,
                type,
                quantity,
                description || null
            ]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(201).json({
            message: 'Movimiento registrado correctamente',
            movement: movementResult.rows[0],
            product: {
                id: product.id,
                name: product.name,
                previous_stock: currentStock,
                new_stock: newStock
            }
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Error al revertir movimiento:', rollbackError);
            }
        }

        console.error('Error al crear movimiento:', error);

        return res.status(500).json({
            message: 'Error al registrar el movimiento de inventario'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ========================================
// REGISTRAR SALIDA MÚLTIPLE
// TODO SE PROCESA EN UNA TRANSACCIÓN
// ========================================
const createBulkStockMovement = async (req, res) => {
    const { items, description } = req.body;

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Ordenar los productos por ID para mantener
        // un orden consistente al bloquear registros.
        const orderedItems = [...items].sort(
            (a, b) => a.product_id - b.product_id
        );

        const movements = [];

        for (const item of orderedItems) {
            const { product_id, quantity } = item;

            const productResult = await client.query(
                `SELECT id, name, stock
                 FROM products
                 WHERE id = $1
                 FOR UPDATE`,
                [product_id]
            );

            if (productResult.rows.length === 0) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(404).json({
                    message: `El producto con ID ${product_id} no existe`
                });
            }

            const product = productResult.rows[0];
            const currentStock = Number(product.stock);

            if (quantity > currentStock) {
                await client.query('ROLLBACK');
                transactionStarted = false;

                return res.status(400).json({
                    message: `Stock insuficiente para ${product.name}`,
                    product_id,
                    product_name: product.name,
                    available_stock: currentStock,
                    requested_quantity: quantity
                });
            }

            const newStock = currentStock - quantity;

            await client.query(
                `UPDATE products
                 SET stock = $1,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [newStock, product_id]
            );

            const movementResult = await client.query(
                `INSERT INTO stock_movements (
                    product_id,
                    type,
                    quantity,
                    description
                 )
                 VALUES ($1, 'OUT', $2, $3)
                 RETURNING *`,
                [product_id, quantity, description.trim()]
            );

            movements.push({
                movement: movementResult.rows[0],
                product: {
                    id: product.id,
                    name: product.name,
                    previous_stock: currentStock,
                    new_stock: newStock
                }
            });
        }

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(201).json({
            message: 'Salidas de inventario registradas correctamente',
            total_products: movements.length,
            movements
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Error al revertir salidas múltiples:', rollbackError);
            }
        }

        console.error('Error al registrar salidas múltiples:', error);

        return res.status(500).json({
            message: 'Error al registrar las salidas múltiples de inventario'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ========================================
// CORREGIR MOVIMIENTO DE INVENTARIO
// SOLO ADMINISTRADORES
// ========================================
const correctStockMovement = async (req, res) => {
    const { id } = req.params;
    const { type, quantity, description, reason } = req.body;

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const movementResult = await client.query(
            `SELECT id, product_id, type, quantity, description
             FROM stock_movements
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (movementResult.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Movimiento no encontrado'
            });
        }

        const movement = movementResult.rows[0];

        const correctionResult = await client.query(
            `SELECT corrected_type, corrected_quantity, corrected_description
             FROM stock_movement_corrections
             WHERE movement_id = $1
             ORDER BY id DESC
             LIMIT 1`,
            [id]
        );

        let previousType = movement.type;
        let previousQuantity = Number(movement.quantity);
        let previousDescription = movement.description;

        if (correctionResult.rows.length > 0) {
            const lastCorrection = correctionResult.rows[0];

            previousType = lastCorrection.corrected_type;
            previousQuantity = Number(lastCorrection.corrected_quantity);
            previousDescription = lastCorrection.corrected_description;
        }

        const productResult = await client.query(
            `SELECT id, name, stock
             FROM products
             WHERE id = $1
             FOR UPDATE`,
            [movement.product_id]
        );

        if (productResult.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'Producto asociado al movimiento no encontrado'
            });
        }

        const product = productResult.rows[0];
        const currentStock = Number(product.stock);

        const previousEffect =
            previousType === 'IN' ? previousQuantity : -previousQuantity;

        const correctedEffect =
            type === 'IN' ? quantity : -quantity;

        const newStock =
            currentStock - previousEffect + correctedEffect;

        if (
            !Number.isSafeInteger(newStock) ||
            newStock < 0 ||
            newStock > 2147483647
        ) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'La corrección produciría un stock inválido',
                available_stock: currentStock
            });
        }

        await client.query(
            `UPDATE products
             SET stock = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [newStock, product.id]
        );

        const historyResult = await client.query(
            `INSERT INTO stock_movement_corrections (
                movement_id,
                previous_type,
                previous_quantity,
                previous_description,
                corrected_type,
                corrected_quantity,
                corrected_description,
                reason,
                corrected_by
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
                id,
                previousType,
                previousQuantity,
                previousDescription,
                type,
                quantity,
                description || null,
                reason,
                req.user.id
            ]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Movimiento corregido correctamente',
            correction: historyResult.rows[0],
            product: {
                id: product.id,
                name: product.name,
                previous_stock: currentStock,
                new_stock: newStock
            }
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Error al revertir la corrección:', rollbackError);
            }
        }

        console.error('Error al corregir movimiento:', error);

        return res.status(500).json({
            message: 'Error al corregir el movimiento de inventario'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ========================================
// OBTENER HISTORIAL DE CORRECCIONES
// ========================================
const getStockMovementCorrections = async (req, res) => {
    const { id } = req.params;

    try {
        const movementResult = await pool.query(
            `SELECT id
             FROM stock_movements
             WHERE id = $1`,
            [id]
        );

        if (movementResult.rows.length === 0) {
            return res.status(404).json({
                message: 'Movimiento no encontrado'
            });
        }

        const result = await pool.query(
            `SELECT
                c.id,
                c.movement_id,
                c.previous_type,
                c.previous_quantity,
                c.previous_description,
                c.corrected_type,
                c.corrected_quantity,
                c.corrected_description,
                c.reason,
                c.corrected_by,
                u.name AS corrected_by_name,
                c.created_at
             FROM stock_movement_corrections c
             INNER JOIN users u ON c.corrected_by = u.id
             WHERE c.movement_id = $1
             ORDER BY c.id DESC`,
            [id]
        );

        return res.status(200).json({
            movement_id: Number(id),
            total_corrections: result.rows.length,
            corrections: result.rows
        });

    } catch (error) {
        console.error('Error al consultar correcciones:', error);

        return res.status(500).json({
            message: 'Error al consultar el historial de correcciones'
        });
    }
};

// ========================================
// EXPORTAR CONTROLADORES
// ========================================
module.exports = {
    getStockMovements,
    getStockMovementsByProduct,
    createStockMovement,
    createBulkStockMovement,
    correctStockMovement,
    getStockMovementCorrections
};
