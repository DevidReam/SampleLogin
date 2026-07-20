const express = require('express');
const sql = require('mssql');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// 1. SQL Server Configuration (Optimized for 2008 R2)
const config = {
    user: 'devid',
    password: 'ets@7777$',
    server: 'localhost',
    database: 'DbProject1',
    options: {
        instanceName: 'SQLEXPRESS', // Correctly identifying your named instance
        encrypt: false,             // Must be false for SQL 2008 R2
        trustServerCertificate: true,
        enableArithAbort: true
    },
    // port: 1433, // Comment this out when using instanceName
    connectionTimeout: 30000
};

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
        const { fullname, email, password } = req.body;

        await appPool.request()
            .input('name', sql.NVarChar, fullname)
            .input('email', sql.NVarChar, email)
            .input('pass', sql.NVarChar, password)
            .query('INSERT INTO tbluser (FullName, Email, Password) VALUES (@name, @email, @pass)');

        console.log("User stored in DbProject1!");
        res.json({ success: true, message: 'Signup Successful!' });
    } catch (err) {
        console.error("Signup Error:", err.message);
        res.status(500).json({ success: false, message: "Signup Database Error: " + err.message });
    }
});

// --- PHASE 2: LOGIN (Verify Record) ---
app.post('/login', async (req, res) => {
    console.log("Login Attempt for:", req.body.email);
    try {
        await poolConnect; // ensure connection is established
        const { email, password } = req.body;

        let result = await appPool.request()
            .input('email', sql.NVarChar, email)
            .input('pass', sql.NVarChar, password)
            .query('SELECT * FROM tbluser WHERE Email = @email AND Password = @pass');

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
