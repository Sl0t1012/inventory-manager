
const pool = require('../config/database');

// ========================================
// OBTENER TODOS LOS PRODUCTOS
// ========================================
const getProducts = async (req, res) => {
    try {
        const query = `
            SELECT
                p.id,
                p.name,
                p.description,
                p.sku,
                p.price,
                p.stock,
                p.min_stock,
                p.category_id,
                c.name AS category
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            ORDER BY p.id;
        `;

        const result = await pool.query(query);

        res.json(result.rows);

    } catch (error) {
        console.error('Error al obtener productos:', error);

        res.status(500).json({
            message: 'Error al obtener los productos'
        });
    }
};

// ========================================
// OBTENER UN PRODUCTO POR ID
// ========================================
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT
                p.id,
                p.name,
                p.description,
                p.sku,
                p.price,
                p.stock,
                p.min_stock,
                p.category_id,
                c.name AS category
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            WHERE p.id = $1;
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error('Error al obtener producto:', error);

        res.status(500).json({
            message: 'Error al obtener el producto'
        });
    }
};

// ========================================
// CREAR UN PRODUCTO
// ========================================
const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            sku,
            price,
            stock,
            min_stock,
            category_id
        } = req.body;

        if (!name || price === undefined || price === null) {
            return res.status(400).json({
                message: 'El nombre y el precio son obligatorios'
            });
        }

        const query = `
            INSERT INTO products (
                name,
                description,
                sku,
                price,
                stock,
                min_stock,
                category_id
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `;

        const values = [
            name,
            description ?? null,
            sku ?? null,
            price,
            stock ?? 0,
            min_stock ?? 0,
            category_id ?? null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            message: 'Producto creado correctamente',
            product: result.rows[0]
        });

    } catch (error) {
        console.error('Error al crear producto:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un producto con ese SKU'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'La categoría indicada no existe'
            });
        }

        res.status(500).json({
            message: 'Error al crear el producto'
        });
    }
};

// ========================================
// ACTUALIZAR UN PRODUCTO
// ========================================
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            description,
            sku,
            price,
            stock,
            min_stock,
            category_id
        } = req.body;

        // Verificar que el producto exista
        const existingProduct = await pool.query(
            'SELECT id FROM products WHERE id = $1',
            [id]
        );

        if (existingProduct.rows.length === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        // Actualizar los datos del producto
        const query = `
            UPDATE products
            SET
                name = $1,
                description = $2,
                sku = $3,
                price = $4,
                stock = $5,
                min_stock = $6,
                category_id = $7,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *;
        `;

        const values = [
            name,
            description ?? null,
            sku ?? null,
            price,
            stock ?? 0,
            min_stock ?? 0,
            category_id ?? null,
            id
        ];

        const result = await pool.query(query, values);

        res.json({
            message: 'Producto actualizado correctamente',
            product: result.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar producto:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un producto con ese SKU'
            });
        }

        if (error.code === '23503') {
            return res.status(400).json({
                message: 'La categoría indicada no existe'
            });
        }

        res.status(500).json({
            message: 'Error al actualizar el producto'
        });
    }
};

// ========================================
// ELIMINAR UN PRODUCTO
// ========================================
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar que el producto exista
        const existingProduct = await pool.query(
            'SELECT id FROM products WHERE id = $1',
            [id]
        );

        if (existingProduct.rows.length === 0) {
            return res.status(404).json({
                message: 'Producto no encontrado'
            });
        }

        // Eliminar el producto
        await pool.query(
            'DELETE FROM products WHERE id = $1',
            [id]
        );

        res.json({
            message: 'Producto eliminado correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar producto:', error);

        if (error.code === '23001' || error.code === '23503') {
            return res.status(409).json({
                message: 'No se puede eliminar el producto porque tiene movimientos de inventario registrados'
            });
        }

        res.status(500).json({
            message: 'Error al eliminar el producto'
        });
    }
};

// ========================================
// OBTENER PRODUCTOS CON STOCK BAJO
// ========================================
const getLowStockProducts = async (req, res) => {
    try {
        const query = `
            SELECT
                p.id,
                p.name,
                p.description,
                p.sku,
                p.price,
                p.stock,
                p.min_stock,
                p.category_id,
                c.name AS category,
                (p.min_stock - p.stock) AS stock_deficit
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.id
            WHERE p.stock <= p.min_stock
            ORDER BY p.stock ASC, p.name ASC;
        `;

        const result = await pool.query(query);

        res.status(200).json({
            total: result.rows.length,
            products: result.rows
        });

    } catch (error) {
        console.error(
            'Error al obtener productos con stock bajo:',
            error
        );

        res.status(500).json({
            message: 'Error al obtener los productos con stock bajo'
        });
    }
};

// ========================================
// EXPORTAR CONTROLADORES
// ========================================
module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStockProducts
};
