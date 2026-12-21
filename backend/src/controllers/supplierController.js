const pool = require('../config/database');

// Obtener todos los proveedores
const getSuppliers = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM suppliers ORDER BY id ASC'
        );

        res.json(result.rows);

    } catch (error) {
        console.error('Error al obtener proveedores:', error.message);
        res.status(500).json({
            message: 'Error al obtener los proveedores'
        });
    }
};

// Obtener un proveedor por ID
const getSupplierById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'SELECT * FROM suppliers WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Proveedor no encontrado'
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error('Error al obtener proveedor:', error.message);
        res.status(500).json({
            message: 'Error al obtener el proveedor'
        });
    }
};

// Crear un proveedor
const createSupplier = async (req, res) => {
    try {
        const {
            name,
            commercial_name,
            rut,
            business_activity,
            dte_email,
            contact_name,
            phone,
            email,
            address,
            commune,
            city,
            bank_account_holder,
            bank_account_holder_rut,
            bank_name,
            bank_account_type,
            bank_account_number,
            payment_notification_email,
            payment_method,
            payment_terms,
            dispatch_conditions,
            product_categories,
            notes
        } = req.body;

        const query = `
            INSERT INTO suppliers (
                name,
                commercial_name,
                rut,
                business_activity,
                dte_email,
                contact_name,
                phone,
                email,
                address,
                commune,
                city,
                bank_account_holder,
                bank_account_holder_rut,
                bank_name,
                bank_account_type,
                bank_account_number,
                payment_notification_email,
                payment_method,
                payment_terms,
                dispatch_conditions,
                product_categories,
                notes
            )
            VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
                $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
            )
            RETURNING *
        `;

        const values = [
            name.trim(),
            commercial_name ?? null,
            rut ?? null,
            business_activity ?? null,
            dte_email ?? null,
            contact_name ?? null,
            phone ?? null,
            email ?? null,
            address ?? null,
            commune ?? null,
            city ?? null,
            bank_account_holder ?? null,
            bank_account_holder_rut ?? null,
            bank_name ?? null,
            bank_account_type ?? null,
            bank_account_number ?? null,
            payment_notification_email ?? null,
            payment_method ?? null,
            payment_terms ?? null,
            dispatch_conditions ?? null,
            product_categories ?? null,
            notes ?? null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            message: 'Proveedor creado correctamente',
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error('Error al crear proveedor:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un proveedor con ese RUT'
            });
        }

        res.status(500).json({
            message: 'Error al crear el proveedor'
        });
    }
};

// Actualizar un proveedor
const updateSupplier = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            commercial_name,
            rut,
            business_activity,
            dte_email,
            contact_name,
            phone,
            email,
            address,
            commune,
            city,
            bank_account_holder,
            bank_account_holder_rut,
            bank_name,
            bank_account_type,
            bank_account_number,
            payment_notification_email,
            payment_method,
            payment_terms,
            dispatch_conditions,
            product_categories,
            notes
        } = req.body;

        const query = `
            UPDATE suppliers
            SET
                name = $1,
                commercial_name = $2,
                rut = $3,
                business_activity = $4,
                dte_email = $5,
                contact_name = $6,
                phone = $7,
                email = $8,
                address = $9,
                commune = $10,
                city = $11,
                bank_account_holder = $12,
                bank_account_holder_rut = $13,
                bank_name = $14,
                bank_account_type = $15,
                bank_account_number = $16,
                payment_notification_email = $17,
                payment_method = $18,
                payment_terms = $19,
                dispatch_conditions = $20,
                product_categories = $21,
                notes = $22,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $23
            RETURNING *
        `;

        const values = [
            name.trim(),
            commercial_name ?? null,
            rut ?? null,
            business_activity ?? null,
            dte_email ?? null,
            contact_name ?? null,
            phone ?? null,
            email ?? null,
            address ?? null,
            commune ?? null,
            city ?? null,
            bank_account_holder ?? null,
            bank_account_holder_rut ?? null,
            bank_name ?? null,
            bank_account_type ?? null,
            bank_account_number ?? null,
            payment_notification_email ?? null,
            payment_method ?? null,
            payment_terms ?? null,
            dispatch_conditions ?? null,
            product_categories ?? null,
            notes ?? null,
            id
        ];

        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Proveedor no encontrado'
            });
        }

        res.json({
            message: 'Proveedor actualizado correctamente',
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar proveedor:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Ya existe un proveedor con ese RUT'
            });
        }

        res.status(500).json({
            message: 'Error al actualizar el proveedor'
        });
    }
};

// Eliminar un proveedor
const deleteSupplier = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM suppliers WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Proveedor no encontrado'
            });
        }

        res.json({
            message: 'Proveedor eliminado correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar proveedor:', error.message);
        res.status(500).json({
            message: 'Error al eliminar el proveedor'
        });
    }
};

module.exports = {
    getSuppliers,
    getSupplierById,
    createSupplier,
    updateSupplier,
    deleteSupplier
};