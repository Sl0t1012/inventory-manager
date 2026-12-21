
const validateProduct = (req, res, next) => {
    const {
        name,
        description,
        sku,
        price,
        stock,
        min_stock,
        category_id
    } = req.body;

    const errors = [];

    // Validar nombre
    if (typeof name !== 'string' || name.trim() === '') {
        errors.push('El nombre del producto es obligatorio');
    } else if (name.trim().length > 150) {
        errors.push('El nombre no puede superar los 150 caracteres');
    }

    // Validar descripción
    if (description !== undefined &&
        description !== null &&
        typeof description !== 'string') {
        errors.push('La descripción debe ser un texto');
    }

    // Validar SKU
    if (sku !== undefined && sku !== null) {
        if (typeof sku !== 'string' || sku.trim() === '') {
            errors.push('El SKU debe ser un texto válido');
        } else if (sku.trim().length > 50) {
            errors.push('El SKU no puede superar los 50 caracteres');
        }
    }

    // Validar precio
    if (
        typeof price !== 'number' ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        errors.push('El precio debe ser un número mayor o igual a cero');
    }

    // Validar stock
    if (
        stock !== undefined &&
        (!Number.isInteger(stock) || stock < 0)
    ) {
        errors.push('El stock debe ser un número entero no negativo');
    }

    // Validar stock mínimo
    if (
        min_stock !== undefined &&
        (!Number.isInteger(min_stock) || min_stock < 0)
    ) {
        errors.push('El stock mínimo debe ser un número entero no negativo');
    }

    // Validar categoría
    if (
        category_id !== undefined &&
        category_id !== null &&
        (!Number.isInteger(category_id) || category_id <= 0)
    ) {
        errors.push('El ID de categoría debe ser un entero positivo');
    }

    // Si existen errores, responder con código 400
    if (errors.length > 0) {
        return res.status(400).json({
            message: 'Error de validación',
            errors
        });
    }

    next();
};

module.exports = validateProduct;
