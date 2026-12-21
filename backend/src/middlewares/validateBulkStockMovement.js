
const validateBulkStockMovement = (req, res, next) => {
    const { items, description } = req.body || {};

    const errors = [];

    // Validar lista de productos
    if (!Array.isArray(items) || items.length === 0) {
        errors.push('Debes seleccionar al menos un producto');
    } else {
        if (items.length > 100) {
            errors.push('No puedes registrar más de 100 productos por operación');
        }

        const productIds = new Set();

        items.forEach((item, index) => {
            if (
                !item ||
                typeof item !== 'object' ||
                Array.isArray(item)
            ) {
                errors.push(`El producto de la posición ${index + 1} no es válido`);
                return;
            }

            const { product_id, quantity } = item;

            if (
                !Number.isSafeInteger(product_id) ||
                product_id <= 0
            ) {
                errors.push(`El ID del producto en la posición ${index + 1} debe ser un entero positivo`);
            } else if (productIds.has(product_id)) {
                errors.push(`El producto con ID ${product_id} está repetido`);
            } else {
                productIds.add(product_id);
            }

            if (
                !Number.isSafeInteger(quantity) ||
                quantity <= 0
            ) {
                errors.push(`La cantidad del producto en la posición ${index + 1} debe ser un entero positivo`);
            }
        });
    }

    // Validar motivo de la salida
    if (typeof description !== 'string' || !description.trim()) {
        errors.push('Debes indicar el motivo de la salida');
    } else if (description.trim().length > 500) {
        errors.push('El motivo no puede superar los 500 caracteres');
    }

    if (errors.length > 0) {
        return res.status(400).json({
            message: 'Error de validación',
            errors
        });
    }

    next();
};

module.exports = validateBulkStockMovement;
