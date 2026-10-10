//-----------------------------
//size tiers in order with the cut rule
const SIZE_TIERS = ['small', 'medium', 'large'];
const BASE_CUT_PERCENT = 5;
const CUT_STEP_PERCENT = 1;

//-----------------------------
//percent for a tier from the base and step
function cutPercentFor(sizeTier) {
    const step = SIZE_TIERS.indexOf(sizeTier);

    //unknown tiers are a programming error
    if (step === -1) {
        throw new Error(`Unknown size tier: ${sizeTier}`);
    }

    return BASE_CUT_PERCENT + step * CUT_STEP_PERCENT;
}

//-----------------------------
//platform cut in whole cents rounded half up
function calculateCut(amountCents, sizeTier) {

    //money should already be in around whole cents
    if (!Number.isInteger(amountCents) || amountCents < 0) {
        throw new Error('Amount must be a non-negative whole number of cents');
    }

    const percent = cutPercentFor(sizeTier);
    const amount = Math.floor((amountCents * percent + 50) / 100);

    return { percent, amount };
}

//-----------------------------
//lowest price in cents for each bigger tier
const TIER_FLOORS_CENTS = { medium: 100000, large: 500000 };

//-----------------------------
//size tier worked out from a price in cents
function sizeTierFor(amountCents) {

    //bad amounts are a programming error
    if (!Number.isInteger(amountCents) || amountCents < 0) {
        throw new Error('Amount must be a non-negative whole number of cents');
    }

    //big orders pay the large cut
    if (amountCents >= TIER_FLOORS_CENTS.large) {
        return 'large';
    }

    //mid sized orders pay the medium cut
    if (amountCents >= TIER_FLOORS_CENTS.medium) {
        return 'medium';
    }

    return 'small';
}

module.exports = { SIZE_TIERS, BASE_CUT_PERCENT, CUT_STEP_PERCENT, TIER_FLOORS_CENTS, cutPercentFor, calculateCut, sizeTierFor };

//------------------------------EOF-----------------------------\\
