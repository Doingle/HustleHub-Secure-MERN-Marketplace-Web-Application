//-----------------------------------------------------------
//frontendMiddleware.js
//-----------------------------------------------------------

const path = require('path');
const fs = require('fs');
const express = require('express');

//-----------------------------------------------------------
//serves the BUILT React app (frontend/dist) from the same origin as the API, which means:
//  - the strict Content Security Policy and the other security headers cover the actual UI, not just JSON responses
//  - the browser never makes a cross-origin call, so CORS and third-party cookies are not involved at all
//  - one URL, one TLS certificate
//
//it switches itself on when frontend/dist/index.html exists (run `npm run build` in frontend/). Nothing changes in development:
//the Vite dev server on :5173 is still what you use while coding.
//options: FRONTEND_DIST=<folder> to serve a different build, SERVE_FRONTEND=false to turn it off
function serveFrontend(app) {
    if (process.env.SERVE_FRONTEND === 'false') {
        return false;
    }

    const dist = path.resolve(process.env.FRONTEND_DIST || path.join(__dirname, '..', '..', '..', 'frontend', 'dist'));
    const indexFile = path.join(dist, 'index.html');
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path comes from server config (FRONTEND_DIST), never from a request
    if (!fs.existsSync(indexFile)) {
        return false;
    }

    //hashed files in /assets never change under the same name, so they can be cached for a year.
    //index.html is the entry point and must always be re-checked, otherwise users keep an old build.
    //dotfiles are never served and the index is returned by the fallback below, not by static
    app.use(
        express.static(dist, {
            index: false,
            dotfiles: 'ignore',
            setHeaders(res, filePath) {
                if (/[\\/]assets[\\/]/.test(filePath)) {
                    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
                } else {
                    res.setHeader('Cache-Control', 'no-cache');
                }
            },
        })
    );

    //single page app fallback: a browser asking for /login or /freelancer/gigs gets the app, which then routes client side.
    //anything under /api is excluded, so an unknown API route still answers with the JSON 404, never an HTML page.
    //a path that names a file (/assets/old.js, /robots.txt) but was not found above is a genuine 404, not the app:
    //returning index.html for it would hand a browser HTML where it expected a script or image
    app.get(/^\/(?!api(\/|$)).*/, (req, res, next) => {
        //a hidden path (/.env, /.git/config) is never an app route either: answer 404 instead of a misleading 200
        if (!req.accepts('html') || path.extname(req.path) || /(^|\/)\./.test(req.path)) {
            return next();
        }
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
    });

    return true;
}

module.exports = { serveFrontend };
