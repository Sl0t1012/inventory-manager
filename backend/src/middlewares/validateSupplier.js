
// Normalizar un RUT chileno
const normalizeRut = (rut) => {
    const cleanRut = rut
        .replace(/[.\-\s]/g, '')
        .toUpperCase();

    return cleanRut.replace(/^(\d+)([0-9K])$/, '$1-$2');
};

// Validar el dígito verificador de un RUT chileno
const isValidRut = (rut) => {
    if (typeof rut !== 'string') {
        return false;
    }

    const cleanRut = rut
        .replace(/[.\-\s]/g, '')
        .toUpperCase();

    if (!/^\d{7,8}[0-9K]$/.test(cleanRut)) {
        return false;
    }

    const body = cleanRut.slice(0, -1);
    const enteredDigit = cleanRut.slice(-1);

    let sum = 0;
    let multiplier = 2;

    for (let i = body.length - 1; i >= 0; i--) {
        sum += Number(body[i]) * multiplier;

        multiplier++;

        if (multiplier > 7) {
            multiplier = 2;
        }
    }

    const remainder = sum % 11;
    const result = 11 - remainder;

    let calculatedDigit;

    if (result === 11) {
        calculatedDigit = '0';
    } else if (result === 10) {
        calculatedDigit = 'K';
    } else {
        calculatedDigit = String(result);
    }

    return enteredDigit === calculatedDigit;
};

const validateSupplier = (req, res, next) => {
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

    const errors = [];

    // Validar razón social
    if (typeof name !== 'string' || name.trim() === '') {
        errors.push('La razón social es obligatoria');
    } else if (name.trim().length > 150) {
        errors.push('La razón social no puede superar los 150 caracteres');
    }

    // Validar campos de texto opcionales
    const textFields = [
        { value: commercial_name, name: 'El nombre comercial', max: 150 },
        { value: rut, name: 'El RUT', max: 12 },
        { value: business_activity, name: 'El giro comercial', max: 200 },
        { value: dte_email, name: 'El correo DTE', max: 150 },
        { value: contact_name, name: 'El contacto comercial', max: 150 },
        { value: phone, name: 'El teléfono', max: 30 },
        { value: email, name: 'El correo comercial', max: 150 },
        { value: commune, name: 'La comuna', max: 100 },
        { value: city, name: 'La ciudad', max: 100 },
        { value: bank_account_holder, name: 'El titular de la cuenta', max: 150 },
        { value: bank_account_holder_rut, name: 'El RUT del titular', max: 12 },
        { value: bank_name, name: 'El banco', max: 100 },
        { value: bank_account_type, name: 'El tipo de cuenta', max: 50 },
        { value: bank_account_number, name: 'El número de cuenta', max: 50 },
        { value: payment_notification_email, name: 'El correo de notificación de pago', max: 150 },
        { value: payment_method, name: 'La forma de pago', max: 100 },
        { value: payment_terms, name: 'El plazo de pago', max: 150 }
    ];

    for (const field of textFields) {
        if (field.value !== undefined && field.value !== null) {
            if (typeof field.value !== 'string') {
                errors.push(`${field.name} debe ser texto`);
            } else if (field.value.length > field.max) {
                errors.push(`${field.name} no puede superar los ${field.max} caracteres`);
            }
        }
    }

    // Validar RUT de la empresa
    if (typeof rut === 'string' && rut.trim() !== '') {
        if (!isValidRut(rut)) {
            errors.push('El RUT del proveedor no es válido');
        }
    }

    // Validar RUT del titular de la cuenta bancaria
    if (
        typeof bank_account_holder_rut === 'string' &&
        bank_account_holder_rut.trim() !== ''
    ) {
        if (!isValidRut(bank_account_holder_rut)) {
            errors.push('El RUT del titular de la cuenta no es válido');
        }
    }

    // Validar campos de texto sin límite definido
    const longTextFields = [
        { value: address, name: 'La dirección' },
        { value: dispatch_conditions, name: 'Las condiciones de despacho' },
        { value: product_categories, name: 'Los productos o rubros' },
        { value: notes, name: 'Las notas internas' }
    ];

    for (const field of longTextFields) {
        if (
            field.value !== undefined &&
            field.value !== null &&
            typeof field.value !== 'string'
        ) {
            errors.push(`${field.name} debe ser texto`);
        }
    }

    if (errors.length > 0) {
        return res.status(400).json({
            message: 'Error de validación',
            errors
        });
    }

    // Normalizar RUT antes de continuar al controlador
    if (typeof req.body.rut === 'string' && req.body.rut.trim() !== '') {
        req.body.rut = normalizeRut(req.body.rut);
    }

    if (
        typeof req.body.bank_account_holder_rut === 'string' &&
        req.body.bank_account_holder_rut.trim() !== ''
    ) {
        req.body.bank_account_holder_rut = normalizeRut(
            req.body.bank_account_holder_rut
        );
    }

    next();
};

module.exports = validateSupplier;
