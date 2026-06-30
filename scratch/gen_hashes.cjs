const bcrypt = require('bcryptjs');
const salt = bcrypt.genSaltSync(10);
console.log('admin123:', bcrypt.hashSync('admin123', salt));
console.log('user123:', bcrypt.hashSync('user123', salt));
