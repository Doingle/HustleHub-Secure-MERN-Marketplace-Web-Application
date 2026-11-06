//-----------------------------------------------------------
//validationMiddleware.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//-----------------------------
//request parts validate can check
const LOCATIONS = ['body', 'params', 'query'];

//-----------------------------
//validates body params and query with zod
function validate(schemas) {
    //a single schema means body only
    const byLocation = typeof schemas.safeParse === 'function' ? { body: schemas } : schemas;

    return (req, res, next) => {
        const details = [];
        const parsed = {};

        //parse each part that has a schema
        for (const location of LOCATIONS) {
            // eslint-disable-next-line security/detect-object-injection -- location comes from the fixed LOCATIONS list
            const schema = byLocation[location];

            //skip parts with no schema
            if (!schema) {
                continue;
            }

            // eslint-disable-next-line security/detect-object-injection -- location comes from the fixed LOCATIONS list
            const result = schema.safeParse(req[location] ?? {});

            //collect issues and keep checking other parts
            if (!result.success) {
                for (const issue of result.error.issues) {
                    details.push({ location, path: issue.path, message: issue.message });
                }
                continue;
            }

            // eslint-disable-next-line security/detect-object-injection -- location comes from the fixed LOCATIONS list
            parsed[location] = result.data;
        }

        //issues fail the whole request
        if (details.length > 0) {
            return res.status(400).json({ error: 'Invalid input', details });
        }

        //swap in cleaned body
        if (parsed.body !== undefined) {
            req.body = parsed.body;
        }

        //swap in cleaned params
        if (parsed.params !== undefined) {
            req.params = parsed.params;
        }

        if (parsed.query !== undefined) {
            Object.defineProperty(req, 'query', { value: parsed.query, writable: true, configurable: true, enumerable: true });
        }

        next();
    };
}

module.exports = { validate };