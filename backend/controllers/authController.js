const User = require('../models/User');
const Student = require('../models/Student');
const Volunteer = require('../models/Volunteer');
const generateToken = require('../utils/generateToken');

/**
 * Creates a User and its role-specific profile, rolling back the User record if
 * profile creation fails validation so retries are never blocked by orphans.
 */
const registerWithProfile = async (req, res, next, { role, ProfileModel }) => {
    let createdUser = null;
    try {
        const { email, password, ...profileData } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        createdUser = await User.create({
            email,
            password,
            role
        });

        const profile = await ProfileModel.create({
            userId: createdUser._id,
            ...profileData
        });

        res.status(201).json({
            _id: createdUser._id,
            email: createdUser.email,
            role: createdUser.role,
            token: generateToken(createdUser._id),
            profile
        });
    } catch (error) {
        if (createdUser) {
            await User.findByIdAndDelete(createdUser._id).catch(() => {});
        }
        next(error);
    }
};

// @desc    Register student
// @route   POST /api/v1/auth/register/student
// @access  Public
const registerStudent = (req, res, next) =>
    registerWithProfile(req, res, next, { role: 'student', ProfileModel: Student });

// @desc    Register volunteer
// @route   POST /api/v1/auth/register/volunteer
// @access  Public
const registerVolunteer = (req, res, next) =>
    registerWithProfile(req, res, next, { role: 'volunteer', ProfileModel: Volunteer });

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Check for user
        const user = await User.findOne({ email }).select('+password');

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Update last login
        user.lastLogin = Date.now();
        await user.save();

        // Get profile based on role
        let profile;
        if (user.role === 'student') {
            profile = await Student.findOne({ userId: user._id });
        } else if (user.role === 'volunteer') {
            profile = await Volunteer.findOne({ userId: user._id });
        }

        res.json({
            _id: user._id,
            email: user.email,
            role: user.role,
            token: generateToken(user._id),
            profile
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
const getMe = async (req, res, next) => {
    try {
        let profile;
        if (req.user.role === 'student') {
            profile = await Student.findOne({ userId: req.user._id });
        } else if (req.user.role === 'volunteer') {
            profile = await Volunteer.findOne({ userId: req.user._id });
        }

        res.json({
            _id: req.user._id,
            email: req.user.email,
            role: req.user.role,
            profile
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerStudent,
    registerVolunteer,
    login,
    getMe
};
