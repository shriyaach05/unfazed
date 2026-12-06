const { EventEmitter } = require('events');

// One shared bus. Domain code emits events; it never imports email or WhatsApp code.
module.exports = new EventEmitter();