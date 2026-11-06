const taxService = require('../services/taxService');

//-----------------------------
//GET /api/bookings/income/tax -> the signed in freelancer's income and estimated tax for a tax year
async function getTaxEstimate(req, res, next) {
    try {
        const estimate = await taxService.getTaxEstimate(req.user, req.query);

        //return 200 with the estimate
        res.status(200).json(estimate);
    } catch (err) {
        next(err);
    }
}

module.exports = { getTaxEstimate };
