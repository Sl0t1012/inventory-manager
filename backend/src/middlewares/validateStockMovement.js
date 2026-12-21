
const validateStockMovement = (req, res, next) => {

    // Comprobar que el body sea un objeto válido
    if (
        !req.body ||
        typeof req.body !== 'object' ||
        Array.isArray(req.body)
    ) {
        return res.status(400).json({
            message: 'El cuerpo de la solicitud debe ser un objeto JSON válido'
        });
    }

    const {
        product_id,
        type,
        quantity,
        description
    } = req.body;

    const errors = [];

    // Validar ID del producto
    if (
        !Number.isSafeInteger(product_id) ||
        product_id <= 0
    ) {
        errors.push('El ID del producto debe ser un entero positivo');
    }

    // Validar tipo de movimiento
    if (typeof type !== 'string' || !['IN', 'OUT'].includes(type)) {
        errors.push('El tipo de movimiento debe ser IN o OUT');
    }

    // Validar cantidad
    if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0
    ) {
        errors.push('La cantidad debe ser un entero positivo');
    }

    // Validar descripción
    if (
        description !== undefined &&
        description !== null
    ) {
        if (typeof description !== 'string') {
            errors.push('La descripción debe ser un texto');

        } else if (description.length > 500) {
            errors.push('La descripción no puede superar los 500 caracteres');
        }
    }

    // Devolver errores de validación
    if (errors.length > 0) {
        return res.status(400).json({
            message: 'Error de validación',
            errors
        });
    }

    next();
};

module.exports = validateStockMovement;
