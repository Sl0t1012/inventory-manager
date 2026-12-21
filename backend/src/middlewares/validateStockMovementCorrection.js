
const { body, validationResult } = require('express-validator');

const validateStockMovementCorrection = [
    body('type')
        .notEmpty()
        .withMessage('El tipo de movimiento es obligatorio')
        .bail()
        .isIn(['IN', 'OUT'])
        .withMessage('El tipo de movimiento debe ser IN o OUT'),

    body('quantity')
        .notEmpty()
        .withMessage('La cantidad es obligatoria')
        .bail()
        .isInt({ min: 1 })
        .withMessage('La cantidad debe ser un entero mayor que cero')
        .toInt(),

    body('description')
        .optional({ values: 'null' })
        .isString()
        .withMessage('La descripción debe ser un texto')
        .bail()
        .isLength({ max: 500 })
        .withMessage('La descripción no puede superar los 500 caracteres'),

    body('reason')
        .trim()
        .notEmpty()
        .withMessage('El motivo de la corrección es obligatorio')
        .bail()
        .isLength({ max: 500 })
        .withMessage('El motivo no puede superar los 500 caracteres'),

    (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Error de validación',
                errors: errors.array().map(error => error.msg)
            });
        }

        next();
    }
];

module.exports = validateStockMovementCorrection;
