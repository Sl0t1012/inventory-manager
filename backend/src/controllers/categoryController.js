
const pool = require('../config/database');

// Obtener todas las categorías
const getCategories = async (req, res) => {
    try {
        const query = `
            SELECT
                id,
                name,
                description,
                created_at
            FROM categories
            ORDER BY id ASC;
        `;

        const result = await pool.query(query);

        res.json(result.rows);

    } catch (error) {
        console.error('Error al obtener categorías:', error);

        res.status(500).json({
            message: 'Error al obtener las categorías'
        });
    }
};

// Obtener una categoría por ID
const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT
                id,
                name,
                description,
                created_at
            FROM categories
            WHERE id = $1;
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Categoría no encontrada'
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error('Error al obtener categoría:', error);

        res.status(500).json({
            message: 'Error al obtener la categoría'
        });
    }
};

// Crear una categoría
const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        const query = `
            INSERT INTO categories (
                name,
                description
            )
            VALUES ($1, $2)
            RETURNING id, name, description, created_at;
        `;

        const values = [
            name.trim(),
            description ?? null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            message: 'Categoría creada correctamente',
            category: result.rows[0]
        });

    } catch (error) {
        console.error('Error al crear categoría:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe una categoría con ese nombre'
            });
        }

        res.status(500).json({
            message: 'Error al crear la categoría'
        });
    }
};

// Actualizar una categoría
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const query = `
            UPDATE categories
            SET
                name = $1,
                description = $2
            WHERE id = $3
            RETURNING id, name, description, created_at;
        `;

        const values = [
            name.trim(),
            description ?? null,
            id
        ];

        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Categoría no encontrada'
            });
        }

        res.json({
            message: 'Categoría actualizada correctamente',
            category: result.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar categoría:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe una categoría con ese nombre'
            });
        }

        res.status(500).json({
            message: 'Error al actualizar la categoría'
        });
    }
};

// Eliminar una categoría
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            DELETE FROM categories
            WHERE id = $1
            RETURNING id;
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Categoría no encontrada'
            });
        }

        res.json({
            message: 'Categoría eliminada correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar categoría:', error);

        res.status(500).json({
            message: 'Error al eliminar la categoría'
        });
    }
};

module.exports = {
    getCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
};
