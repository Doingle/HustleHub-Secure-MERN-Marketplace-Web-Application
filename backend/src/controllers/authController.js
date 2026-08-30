//-----------------------------------------------------------
//authController.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//HTTP request handlers for authentication

const register = (req, res) => {
    res.status(201).json({ message: "Registration endpoint worked" });
}

const login = (req, res) => {
    res.status(200).json({ message: "Login endpoint worked" });
}

const getCurrentUser = (req, res) => {
    res.status(200).json({ message: "Get current user endpoint worked" });
}

module.exports = { register, login, getCurrentUser };

//-----------------------------------------------------------EOF-----------------------------------------------------------\\
