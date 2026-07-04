const { verify } = require('./token');

function isAdmin(event) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  const token = header.replace('Bearer ', '').trim();
  const secret = process.env.APP_SECRET;
  const data = secret && verify(token, secret);
  return !!(data && data.admin === true);
}

module.exports = { isAdmin };
