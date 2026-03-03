const fs = require('fs');
const path = require('path');
function mainPage(req, res, next) {
    fs.readFile(
        path.join(__dirname, 'public', 'page.html'),
        'utf8',
        (err, data) => {
            if (err) {
                res.status(500).send('Ошибка чтения файла');
                return;
            }

            res.send(data);
        },
    );
}
function authPage(req, res, next) {
    fs.readFile(
        path.join(__dirname, 'public', 'auth.html'),
        'utf8',
        (err, data) => {
            if (err) {
                res.status(500).send('Ошибка чтения файла');
                return;
            }
            const html = data.replace('{{username}}', req.user.username);
            res.send(html);
        },
    );
}
module.exports.mainPage = mainPage;
module.exports.authPage = authPage;
