const mongoose = require('mongoose');

const versionSchema = new mongoose.Schema({
    recordId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Record',
        required: true
    },
    versionNumber: {
        type: Number,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    department: {
        type: String,
        required: true
    }
}, {
    timestamps: true
});

const Version = mongoose.model('Version', versionSchema);

module.exports = Version;