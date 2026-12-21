
const verifyRole = (...allowedRoles) => {
    return (req, res, next) => {

        // Comprobar que exista un usuario autenticado
        if (!req.user) {
            return res.status(401).json({
                message: 'Debes iniciar sesión para acceder'
            });
        }

        // Comprobar que el rol esté autorizado
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'No tienes permisos para realizar esta acción'
            });
        }

        // El usuario tiene permisos
        next();
    };
};

module.exports = {
    verifyRole
};
