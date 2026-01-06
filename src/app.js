const express = require("express");
const cors = require("cors");
const requestLogger = require("./middleware/requestLogger");
const apiKeyValidator = require("./middleware/apiKeyValidator");
const leadRoutes = require("./modules/lead/leadRoutes");
const scoreRoutes = require("./modules/score/scoreRoutes");
const newsletterRoutes = require("./modules/newsletter/newsletterRoutes");
const countryCodeRoutes = require("./modules/countrycode/countryCodeRoutes");

const app = express();

// Global Config
app.set("trust proxy", 1);

// Middlewares
const path = require("path");

// Middlewares
app.use(require("./middleware/contextMiddleware"));


app.use(cors());

// Jan 3, 2026
// app.use(cors({
//     origin: "http://127.0.0.1:5502"
// }));

app.use(express.json());
app.use(requestLogger);

// Serve Frontend Static Files (BEFORE API Key Validator)
app.use(express.static(path.join(__dirname, "../../frontend")));

// Public routes (no API key required)
app.use("/", countryCodeRoutes); // mounts /country-codes

app.use(apiKeyValidator);

const { errorHandler } = require("./middleware/errorHandler");

// Protected routes (API key required)
app.use("/", leadRoutes);   // mounts /lead
app.use("/", scoreRoutes);  // mounts /score-update
app.use("/", newsletterRoutes); // mounts /newsletter

// Error Handler (must be last)
app.use(errorHandler);

module.exports = app;
