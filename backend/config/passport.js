const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('./db');
const dotenv = require('dotenv');

dotenv.config();

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
        const { id, displayName, emails, photos } = profile;
        const email = emails[0].value;
        const avatarUrl = photos[0].value;

        // Check if user exists
        const [rows] = await pool.query('SELECT * FROM users WHERE google_id = ? OR email = ?', [id, email]);
        
        let user;
        if (rows.length > 0) {
            user = rows[0];
            // Update google_id if it was just an email-based user before
            if (!user.google_id) {
                await pool.query('UPDATE users SET google_id = ?, avatar_url = ? WHERE id = ?', [id, avatarUrl, user.id]);
                user.google_id = id;
                user.avatar_url = avatarUrl;
            }
        } else {
            // Create new user
            const [result] = await pool.query(
                'INSERT INTO users (name, email, google_id, avatar_url) VALUES (?, ?, ?, ?)',
                [displayName, email, id, avatarUrl]
            );
            user = {
                id: result.insertId,
                name: displayName,
                email: email,
                google_id: id,
                avatar_url: avatarUrl
            };
        }
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
  }
));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
        done(null, rows[0]);
    } catch (err) {
        done(err, null);
    }
});

module.exports = passport;
