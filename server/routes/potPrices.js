const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const { logActivity } = require('../services/activityService');

// ONE set of pots: each pot size has one price, used everywhere.
// GET /api/pot-prices
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM pot_prices ORDER BY pot_size');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /api/pot-prices - upsert { pot_size, price }
router.post('/', async (req, res) => {
    const { pot_size, price } = req.body;
    if (!pot_size || price === undefined || isNaN(parseFloat(price))) {
        return res.status(400).json({ error: 'pot_size and a numeric price are required' });
    }
    try {
        const result = await pool.query(
            `INSERT INTO pot_prices (pot_size, price) VALUES ($1, $2)
             ON CONFLICT (pot_size) DO UPDATE SET price = EXCLUDED.price, updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
            [pot_size.trim(), parseFloat(price)]
        );
        await logActivity('POT_PRICE_SET', `Pot price for ${pot_size.trim()} set to $${parseFloat(price).toFixed(2)}`, { pot_size, price });
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE /api/pot-prices/:id
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM pot_prices WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
