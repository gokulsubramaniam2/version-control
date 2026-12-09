const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    department: {
        type: String,
        required: true
    },
    createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true},

    assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
}

}, {
    timestamps: true
});

const Record = mongoose.model('Record', recordSchema);

module.exports = Record;
