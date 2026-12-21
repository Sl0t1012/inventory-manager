
const pool = require('../config/database');
const { isIP } = require('node:net');

// ========================================
// OBTENER DIRECCIONES IP BLOQUEADAS
// ========================================
const getBlockedIps = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                ip_address,
                failed_attempts,
                window_started_at,
                blocked_at,
                created_at,
                updated_at
             FROM login_ip_attempts
             WHERE blocked_at IS NOT NULL
             ORDER BY blocked_at DESC`
        );

        return res.status(200).json({
            message: 'Direcciones IP bloqueadas obtenidas correctamente',
            total: result.rows.length,
            blocked_ips: result.rows
        });

    } catch (error) {
        console.error('Error al consultar IP bloqueadas:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });
    }
};


// ========================================
// DESBLOQUEAR DIRECCIÓN IP
// ========================================
const unlockIp = async (req, res) => {
    const { ip_address } = req.body || {};

    // Validar dirección IPv4 o IPv6
    if (
        typeof ip_address !== 'string' ||
        isIP(ip_address.trim()) === 0
    ) {
        return res.status(400).json({
            message: 'Debes proporcionar una dirección IPv4 o IPv6 válida'
        });
    }

    const normalizedIp = ip_address.trim();

    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        // Buscar y bloquear el registro de la IP
        const result = await client.query(
            `SELECT ip_address, blocked_at
             FROM login_ip_attempts
             WHERE ip_address = $1
             FOR UPDATE`,
            [normalizedIp]
        );

        // Comprobar que la IP exista y esté bloqueada
        if (
            result.rows.length === 0 ||
            !result.rows[0].blocked_at
        ) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(404).json({
                message: 'La dirección IP no existe o no está bloqueada'
            });
        }

        // Registrar quién realizó el desbloqueo
        await client.query(
            `INSERT INTO login_ip_unlock_history (
                ip_address,
                unlocked_by
            )
            VALUES ($1, $2)`,
            [normalizedIp, req.user.id]
        );

        // Desbloquear sin eliminar el registro de la IP
        await client.query(
            `UPDATE login_ip_attempts
             SET failed_attempts = 0,
                 window_started_at = CURRENT_TIMESTAMP,
                 blocked_at = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE ip_address = $1`,
            [normalizedIp]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Dirección IP desbloqueada correctamente',
            ip_address: normalizedIp,
            unlocked_by: req.user.id
        });

    } catch (error) {
        if (client && transactionStarted) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error(
                    'Error al revertir la transacción:',
                    rollbackError
                );
            }
        }

        console.error('Error al desbloquear IP:', error);

        return res.status(500).json({
            message: 'Error interno del servidor'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ========================================
// EXPORTAR CONTROLADORES
// ========================================
module.exports = {
    getBlockedIps,
    unlockIp
};
