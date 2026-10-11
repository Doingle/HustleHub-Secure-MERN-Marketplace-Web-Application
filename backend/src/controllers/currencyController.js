const currencyService = require('../services/currencyService');

//-----------------------------
//latest rates from the server side cache
async function getRates(req, res, next) 
{
    try 
    {
        const rates = await currencyService.getRates();

        //return 200 with base, rates and when they were fetched
        res.status(200).json(rates);

    } 
    catch (err) 
    {

        if (err instanceof currencyService.RatesUnavailableError) 
        {
            res.setHeader('Retry-After', String(err.retryAfterSeconds));

            return res.status(503).json({ error: 'Exchange rates are unavailable right now, prices are shown in rand' });
        }

        next(err);
    }
}

//-----------------------------
//saves the signed in user's display currency
async function updatePreference(req, res, next) 
{
    try 
    {
        const preferredCurrency = await currencyService.savePreferredCurrency(req.user.id, req.body.currency);

        //return 200 with the saved code
        res.status(200).json({ preferredCurrency });

    } 
    catch (err) 
    {
        next(err);
    }
}

module.exports = { getRates, updatePreference };

//------------------------------EOF-----------------------------\\
