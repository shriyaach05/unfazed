const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    therapist: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Therapist', 
        required: true, 
        index: true 
    },
    name: { 
        type: String, 
        required: true, 
        trim: true 
    },
    sessionCount: { 
        type: Number, 
        enum: [3, 6, 12], 
        required: true 
    },
    perSessionRate: {
        type: Number, 
        required: true, 
        min: 100 
    }, // paise
    validityDays: { 
        type: Number, 
        default: 90, 
        min: 1, 
        max: 365 
    },
    active: { 
        type: Boolean, 
        default: true 
    },
  },

  { timestamps: true }
);

module.exports = mongoose.model('Package', packageSchema);