const mongoose = require('mongoose');
const express = require('express');

const Record = require('./models/Record');
const Version = require('./models/Version');
const User = require('./models/User');

const { verifyToken, verifyEditor } = require('./auth');

const app = express();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const port = 3000; 

app.use(express.json());


app.post('/register', async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash(req.body.password, 10);

        const newUser = new User({
            name: req.body.name,
            email: req.body.email,
            password: hashedPassword,
            role: req.body.role
        });

        await newUser.save();

        res.status(201).json({
            message: 'User registered successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Registration failed',
            error: error.message
        });
    }
});


app.post('/login', async (req, res) => {
    try {
        const user = await User.findOne({
            email: req.body.email
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            req.body.password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid password'
            });
        }

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            'MY_SECRET_KEY',
            { expiresIn: '24h' }
        );

        res.status(200).json({
            message: 'Login successful',
            token: token,
            role: user.role
        });

    } catch (error) {
        res.status(500).json({
            message: 'Login failed',
            error: error.message
        });
    }
});

app.post('/records', verifyToken, verifyEditor, async (req, res) => {
    try {
        const assignedUser = await User.findById(req.body.assignedTo);

        if (!assignedUser) {
            return res.status(404).json({
                message: 'Assigned user not found'
            });
        }

        const newRecord = new Record({
            name: req.body.name,
            department: req.body.department,
            createdBy: req.user.userId,
            assignedTo: assignedUser._id
        });

        const savedRecord = await newRecord.save();

        const firstVersion = new Version({
            recordId: savedRecord._id,
            versionNumber: 1,
            name: savedRecord.name,
            department: savedRecord.department
        });

        await firstVersion.save();

        res.status(201).json({
            message: 'Record created and assigned successfully',
            data: savedRecord
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error creating record',
            error: error.message
        });
    }
});

app.get('/records', verifyToken, async (req, res) => {
    try {
        const records = await Record.find({
            $or: [
                { createdBy: req.user.userId },
                { assignedTo: req.user.userId }
            ]
        });

        res.status(200).json(records);

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching records',
            error: error.message
        });
    }
});

app.put('/records/:id', verifyToken, verifyEditor, async (req, res) => {
    try {
     const record = await Record.findOne({
    _id: req.params.id,
    createdBy: req.user.userId
});
        if (!record) {
            return res.status(404).json({
                message: 'Record not found'
            });
        }

        const newVersion = new Version({
            recordId: record._id,
            versionNumber: await Version.countDocuments({
                recordId: record._id
            }) + 1,
            name: req.body.name,
            department: req.body.department
        });

        await newVersion.save();

        record.name = req.body.name;
        record.department = req.body.department;

        await record.save();

        res.status(200).json({
            message: 'Record updated successfully',
            data: record
        });

    } catch (error) {
        res.status(500).json({
            message: 'Error updating record',
            error: error.message
        });
    }
});


app.get('/records/:id/versions', verifyToken, async (req, res) => {
    try {
        const record = await Record.findOne({
            _id: req.params.id,
            $or: [
                { createdBy: req.user.userId },
                { assignedTo: req.user.userId }
            ]
        });

        if (!record) {
            return res.status(404).json({
                message: 'Record not found'
            });
        }

        const versions = await Version.find({
            recordId: record._id
        }).sort({ versionNumber: 1 });

        res.status(200).json(versions);

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching version history',
            error: error.message
        });
    }
});


mongoose.connect('mongodb://127.0.0.1:27017/FSD43')
    .then(() => {
        console.log('MongoDB Connected Successfully');

        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    })
    .catch((error) => {
        console.log('MongoDB Connection Failed:', error);
    });
