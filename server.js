const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'dotenv.env') });
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.resolve(__dirname)));

app.get('/', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'index.html'));
});

app.get('/home.html', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'home.html'));
});

// Load required env vars early so errors are visible at startup
const requiredEnvVars = ['DB_USER', 'DB_PASSWORD', 'DB_SERVER', 'DB_NAME'];
requiredEnvVars.forEach((name) => {
    if (!process.env[name]) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
});

const dbPort = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : undefined;
const dbInstance = process.env.DB_INSTANCE || undefined;
const dbEncrypt = process.env.DB_ENCRYPT ? process.env.DB_ENCRYPT.toLowerCase() === 'true' : false;
const dbTrustCert = process.env.DB_TRUST_SERVER_CERT ? process.env.DB_TRUST_SERVER_CERT.toLowerCase() === 'true' : true;

// 1. SQL Server Configuration (Optimized for remote SQL Server)
const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
        encrypt: dbEncrypt,
        trustServerCertificate: dbTrustCert,
        enableArithAbort: true
    },
    connectionTimeout: 30000
};

if (dbPort) {
    config.port = dbPort;
}

if (dbInstance) {
    config.options.instanceName = dbInstance;
}

console.log('DB configuration:', {
    server: config.server,
    database: config.database,
    port: config.port,
    instanceName: config.options.instanceName,
    encrypt: config.options.encrypt,
    trustServerCertificate: config.options.trustServerCertificate
});

// Create a single database connection pool at startup
const appPool = new sql.ConnectionPool(config);
const poolConnect = appPool.connect()
    .then(() => console.log('Successfully connected to SQL Server!'))
    .catch(err => console.error('Database connection failed:', err));

// --- PHASE 1: SIGNUP (Store Record) ---
app.post('/signup', async (req, res) => {
    console.log("Signup Request Received. Data:", req.body);
    try {
        await poolConnect; // ensure connection is established
        const { tillAcctNr, tillUsername, tillCurrId, tillBranch, tillActive, tillPwd } = req.body;
        const isActive = tillActive === 'on' || tillActive === 'true' || tillActive === '1';

        const uidResult = await appPool.request()
            .query('SELECT ISNULL(MAX(tillUID), 0) + 1 AS nextUID FROM tblTillUserName');
        const nextUID = uidResult.recordset[0]?.nextUID || 1;

        await appPool.request()
            .input('uid', sql.Int, nextUID)
            .input('acct', sql.NVarChar, tillAcctNr)
            .input('username', sql.NVarChar, tillUsername)
            .input('curr', sql.NVarChar, tillCurrId)
            .input('active', sql.Bit, isActive)
            .input('branch', sql.NVarChar, tillBranch)
            .input('pwd', sql.NVarChar, tillPwd)
            .query('INSERT INTO tblTillUserName (tillUID, tillAcctNr, tillUsername, tillCurrId, tillActive, tillBranch, tillPwd) VALUES (@uid, @acct, @username, @curr, @active, @branch, @pwd)');

        console.log("User stored in tblTillUserName!");
        res.json({ success: true, message: 'Signup Successful!' });
    } catch (err) {
        console.error("Signup Error:", err.message);
        res.status(500).json({ success: false, message: "Signup Database Error: " + err.message });
    }
});

// --- PHASE 2: LOGIN (Verify Record) ---
app.post('/login', async (req, res) => {
    console.log("Login Attempt for:", req.body.tillUsername);
    try {
        await poolConnect; // ensure connection is established
        const { tillUsername, tillPwd } = req.body;

        let result = await appPool.request()
            .input('username', sql.NVarChar, tillUsername)
            .input('pass', sql.NVarChar, tillPwd)
            .query('SELECT * FROM tblTillUserName WHERE tillUsername = @username AND tillPwd = @pass');

        if (result.recordset.length > 0) {
            console.log("Login Verified!");
            res.json({ success: true, message: 'Login Successful!' });
        } else {
            console.log("Login Failed: Invalid credentials.");
            res.status(401).json({ success: false, message: 'Invalid Username or Password' });
        }
    } catch (err) {
        console.error("Login Error:", err.message);
        res.status(500).json({ success: false, message: "Login Database Error" });
    }
});

// Start Server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Press Ctrl+C to stop the server`);
    console.log(`=========================================`);
});
