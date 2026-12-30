import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { env } from "./env.config.js";

export interface GoogleProfileData {
  googleId: string;
  email: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  profilePicture?: string | undefined;
}

passport.use(
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: env.GOOGLE_CALLBACK_URL,
     
    },
    (accessToken, refreshToken, profile, done) => {
      const email = profile.emails?.[0]?.value;

      if (!email) {
        return done(new Error("Google account email is unavailable"));
      }

      const googleProfile: GoogleProfileData = {
        googleId: profile.id,
        email: email.toLowerCase(),
        emailVerified: profile.emails?.[0]?.verified === true,
        firstName: profile.name?.givenName || "Google",
        lastName: profile.name?.familyName || "User",
        profilePicture: profile.photos?.[0]?.value,
      };

      return done(null, googleProfile as unknown as Express.User);
    },
  ),
);

export default passport;
