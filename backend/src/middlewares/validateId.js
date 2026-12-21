const validateId = (req, res, next) => {
    const { id } = req.params;

    // Validar que el ID sea un entero positivo
    if (
        !/^\d+$/.test(id) ||
        !Number.isSafeInteger(Number(id)) ||
        Number(id) <= 0
    ) {
        return res.status(400).json({
            message: 'El ID debe ser un número entero positivo'
        });
    }

    next();
};

module.exports = validateId;