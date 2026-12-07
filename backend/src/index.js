require('dotenv').config();

const express = require('express');
const app = express();

const main = require('./config/db');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const authRouter = require('./routes/userAuth');
const redisClient = require('./config/redis');
const problemRouter = require('./routes/problemCreator');
const submitRouter = require('./routes/submit');
const aiRouter = require('./routes/aiChatting');
const videoRouter = require('./routes/videoCreator');
const profileRouter = require('./routes/userProfile');

// ------------------------------------
// CORS CONFIGURATION
// ------------------------------------

const allowedOrigins = (process.env.CORS_ORIGINS ||
    'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {

        // Allow requests from configured frontend origins.
        // Requests without an Origin header can also access
        // the API, for example, through server-side tools.
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error(`CORS blocked for origin: ${origin}`)
        );
    },

    credentials: true,

    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    allowedHeaders: ['Content-Type', 'Authorization']
};

// ------------------------------------
// GLOBAL MIDDLEWARE
// ------------------------------------

app.set('trust proxy', 1);
app.use(cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

// ------------------------------------
// HEALTH CHECK
// ------------------------------------

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Strike backend is running'
    });
});

// ------------------------------------
// API ROUTES
// ------------------------------------

app.use('/user', authRouter);
app.use('/problem', problemRouter);
app.use('/submission', submitRouter);
app.use('/ai', aiRouter);
app.use('/video', videoRouter);
app.use('/profile', profileRouter);

// ------------------------------------
// DATABASE CONNECTION
// ------------------------------------

const initializeConnection = async () => {
    try {

        await Promise.all([
            main(),
            redisClient.connect()
        ]);

        console.log('Database and Redis connected successfully');

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Strike backend running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Backend startup failed:', error);
        process.exit(1);
    }
};

initializeConnection();