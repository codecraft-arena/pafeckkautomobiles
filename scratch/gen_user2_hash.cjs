const bcrypt = require('bcryptjs');
const salt = bcrypt.genSaltSync(10);
console.log('user456:', bcrypt.hashSync('user456', salt));
