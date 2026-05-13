import "dotenv/config";

import express from "express";
import bodyParser from "body-parser";
import cors from "cors";

import viewEngine from "./config/viewEngine.js";
import initWebRoute from "./routes/web.js";
import initApiRoute from "./routes/api.js";
import configDB from "./config/configdb.js";

const app = express();

const PORT = process.env.PORT || 3000;

// Config CORS
app.use(cors());

// Config body parser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Hoặc dùng express built-in parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// View Engine
viewEngine(app);

// Routes
initWebRoute(app);
initApiRoute(app);

// Database
configDB();

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});