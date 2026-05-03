const express = require('express');
const router = express.Router();
const Message = require('../models/Message');

// Get message history for a room
router.get('/:room', async (req, res) => {
  try {
    const { room } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const messages = await Message.find({ room })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete all messages in a room (admin)
router.delete('/:room', async (req, res) => {
  try {
    await Message.deleteMany({ room: req.params.room });
    res.json({ message: 'Messages cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
