//-----------------------------------------------------------
//Server Configuration
//-----------------------------------------------------------


//-----------------------------------------------------------
//imports and initialization

//-----------------------------------------------------------
//load environment variables
const app = require('./app');
const PORT = process.env.PORT || 3000;

//-----------------------------------------------------------
//start the server, conduct health check and indc port num
app.listen(PORT, () => {
  console.log(`Active: HustleHub is running on port ${PORT}`);
});

//test script
"scripts"; {
    "start"; "node backend/src/server.js",
    "dev"; "nodemon backend/src/server.js"
}

//-----------------------------------------------------------EOF-----------------------------------------------------------\\