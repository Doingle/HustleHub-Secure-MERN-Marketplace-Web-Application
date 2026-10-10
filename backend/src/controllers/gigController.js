const gigService = require('../services/gigService');
const { isModelValidationError, toValidationDetails } = require('../utils/modelErrors');

//-----------------------------
//model rule failures become a 400
function handleError(err, res, next) {

    //schema rules failed so answer like validate
    if (isModelValidationError(err)) {

        //return 400 with validation details
        return res.status(400).json({ error: 'Invalid input', details: toValidationDetails(err) });
    }

    next(err);
}

//-----------------------------
//lists public live gigs with search
async function listGigs(req, res, next) {
    try {
        const result = await gigService.listLiveGigs(req.query);

        //return 200 with list result
        res.status(200).json(result);

    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//lists all gigs owned by the freelancer
async function listMyGigs(req, res, next) {
    try {
        const gigs = await gigService.listMyGigs(req.user);

        //return 200 with user gigs
        res.status(200).json({ gigs });

    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//gets single gig details
async function getGig(req, res, next) {
    try {
        const gig = await gigService.getGig(req.params.id, req.user);

        //return 200 with gig object
        res.status(200).json({ gig });

    } catch (err) {
        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//creates a new gig
async function createGig(req, res, next) {
    try {
        const gig = await gigService.createGig(req.user, req.body);

        //return 201 with created gig
        res.status(201).json({ gig });
    } catch (err) {

        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//updates an existing gig
async function updateGig(req, res, next) {
    try {
        const gig = await gigService.updateGig(req.params.id, req.user, req.body);

        //return 200 with updated gig
        res.status(200).json({ gig });

    } catch (err) {
        //forward error to model error handler
        handleError(err, res, next);
    }
}

//-----------------------------
//soft deletes a gig
async function deleteGig(req, res, next) {
    try {
        await gigService.deleteGig(req.params.id, req.user);

        //return 204 no content
        res.status(204).end();

    } catch (err) {
        //forward error to model error handler
        handleError(err, res, next);
    }
}

module.exports = { listGigs, listMyGigs, getGig, createGig, updateGig, deleteGig };

//------------------------------EOF-----------------------------\\
