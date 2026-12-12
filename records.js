const cors = require('cors');
require('dotenv').config();

const mongoose = require('mongoose');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const Record = require('./models/Record');
const Version = require('./models/Version');
const User = require('./models/User');

const { verifyToken, verifyEditor } = require('./auth');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors({
    origin: 'http://localhost:5173'
}));


app.use(express.json());

// REGISTER
app.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, editorCode } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !password ||
            !role
        ) {
            return res.status(400).json({
                message: 'All required fields must be provided'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters'
            });
        }

        if (!['EDITOR', 'VIEWER'].includes(role)) {
            return res.status(400).json({
                message: 'Invalid role selected'
            });
        }

        if (
            role === 'EDITOR' &&
            (
                !process.env.EDITOR_REGISTRATION_CODE ||
                editorCode !== process.env.EDITOR_REGISTRATION_CODE
            )
        ) {
            return res.status(403).json({
                message: 'Invalid editor registration code'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        await newUser.save();

        res.status(201).json({
            message: 'User registered successfully',
            role: newUser.role
        });

    } catch (error) {
        console.error('Registration error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        res.status(500).json({
            message: 'Registration failed'
        });
    }
});

// LOGIN
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '24h'
            }
        );

        res.status(200).json({
            message: 'Login successful',
            token,
            role: user.role
        });

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Login failed'
        });
    }
});

// VIEW OWN PROFILE
app.get('/profile', verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select('-password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json(user);

    } catch (error) {
        console.error('Profile error:', error);

        res.status(500).json({
            message: 'Error fetching profile'
        });
    }
});

  
app.get('/users', verifyToken, verifyEditor, async (req, res) => {
    try {
        const users = await User.find().select('name email role');

        res.status(200).json(users);

    } catch (error) {
        res.status(500).json({
            message: 'Error fetching users'
        });
    }
});


// CREATE AND ASSIGN RECORD
app.post('/records', verifyToken, verifyEditor, async (req, res) => {
    try {
        const { name, department, assignedTo } = req.body;

        if (
            typeof name !== 'string' ||
            typeof department !== 'string' ||
            !name.trim() ||
            !department.trim() ||
            !assignedTo
        ) {
            return res.status(400).json({
                message: 'Name, department and assignedTo are required'
            });
        }

        if (!mongoose.isValidObjectId(assignedTo)) {
            return res.status(400).json({
                message: 'Invalid assigned user ID'
            });
        }

        const assignedUser = await User.findById(assignedTo);

        if (!assignedUser) {
            return res.status(404).json({
                message: 'Assigned user not found'
            });
        }

        const newRecord = new Record({
            name: name.trim(),
            department: department.trim(),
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
        console.error('Record creation error:', error);

        res.status(500).json({
            message: 'Error creating record'
        });
    }
});

// VIEW ACCESSIBLE RECORDS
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
        console.error('Record fetching error:', error);

        res.status(500).json({
            message: 'Error fetching records'
        });
    }
});

// UPDATE RECORD AND CREATE NEW VERSION
app.put('/records/:id', verifyToken, verifyEditor, async (req, res) => {
    try {
        const { name, department } = req.body;

        if (
            typeof name !== 'string' ||
            typeof department !== 'string' ||
            !name.trim() ||
            !department.trim()
        ) {
            return res.status(400).json({
                message: 'Name and department are required'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid record ID'
            });
        }

        const record = await Record.findOne({
            _id: req.params.id,
            createdBy: req.user.userId
        });

        if (!record) {
            return res.status(404).json({
                message: 'Record not found or you are not its creator'
            });
        }

        const versionCount = await Version.countDocuments({
            recordId: record._id
        });

        const newVersion = new Version({
            recordId: record._id,
            versionNumber: versionCount + 1,
            name: name.trim(),
            department: department.trim()
        });

        await newVersion.save();

        record.name = name.trim();
        record.department = department.trim();

        await record.save();

        res.status(200).json({
            message: 'Record updated successfully',
            data: record
        });

    } catch (error) {
        console.error('Record update error:', error);

        res.status(500).json({
            message: 'Error updating record'
        });
    }
});

// VIEW VERSION HISTORY
app.get('/records/:id/versions', verifyToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid record ID'
            });
        }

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
        }).sort({
            versionNumber: 1
        });

        res.status(200).json(versions);

    } catch (error) {
        console.error('Version history error:', error);

        res.status(500).json({
            message: 'Error fetching version history'
        });
    }
});

// DATABASE CONNECTION AND SERVER START
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB Connected Successfully');

        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB Connection Failed:', error);
    });
