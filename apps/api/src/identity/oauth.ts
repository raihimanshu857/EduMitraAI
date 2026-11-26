import { Router } from 'express';
import mongoose from 'mongoose';
import { OAuth2Client, CodeChallengeMethod } from 'google-auth-library';
import { env, redis } from '../core/runtime.js';
import { check } from '../core/errors.js';
import { User } from '../db/identity.js';
import { ensureProfile } from './service.js';
import { cookie, randomToken, digest, issue } from './security.js';
import type { Context } from '../core/routes.js';
export const oauth = Router();
function client() {
  check(
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET,
    503,
    'OAUTH_UNAVAILABLE',
    'Google sign-in is unavailable',
  );
  return new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.BACKEND_URL + '/api/v1/auth/google/callback',
  );
}
oauth.get('/auth/google', async (_req, res) => {
  const google = client();
  const state = randomToken(),
    nonce = randomToken(),
    browser = randomToken();
  const proof = await google.generateCodeVerifierAsync();
  await redis.set(
    'edu:oauth:' + digest(state),
    JSON.stringify({ browser: digest(browser), verifier: proof.codeVerifier, nonce }),
    'EX',
    600,
  );
  res.cookie('edu_oauth', browser, { ...cookie, maxAge: 600000 });
  res.redirect(
    google.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      state,
      nonce,
      code_challenge: proof.codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
    }),
  );
});
oauth.get('/auth/google/callback', async (req, res) => {
  const google = client();
  const { state, code } = req.query;
  check(
    typeof state === 'string' &&
      /^[0-9a-f]{64}$/.test(state) &&
      typeof code === 'string' &&
      code.length < 4096 &&
      typeof req.cookies.edu_oauth === 'string',
    400,
    'OAUTH_STATE',
    'Invalid sign-in request',
  );
  const saved = await redis.getdel('edu:oauth:' + digest(state));
  check(saved, 400, 'OAUTH_STATE', 'Sign-in request expired');
  const flow = JSON.parse(saved);
  check(
    flow.browser === digest(req.cookies.edu_oauth),
    400,
    'OAUTH_STATE',
    'Invalid sign-in request',
  );
  res.clearCookie('edu_oauth', cookie);
  const { tokens } = await google.getToken({ code, codeVerifier: flow.verifier });
  check(tokens.id_token, 401, 'OAUTH_ID', 'Google sign-in failed');
  const ticket = await google.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });
  const p = ticket.getPayload();
  check(
    p && p.email && p.email_verified && 'nonce' in p && p.nonce === flow.nonce,
    401,
    'OAUTH_ID',
    'Google identity could not be verified',
  );
  const email = p.email.toLowerCase();
  const context: Context = {
    req,
    res,
    requestId: res.locals.requestId,
    id: '',
    actor: { role: 'GUEST', userId: '', family: '', approved: false },
    afterCommit: null,
  };
  await mongoose.connection.transaction(async () => {
    let user = await User.findOne({ googleSub: p.sub });
    if (!user) {
      check(
        !(await User.exists({ email })),
        409,
        'LINK_REQUIRED',
        'Use your existing sign-in method',
      );
      user = await User.create({
        email,
        name: p.name || email,
        googleSub: p.sub,
        role: 'STUDENT',
        verified: true,
      });
      await ensureProfile(user.id);
    }
    check(user.status === 'active', 401, 'UNAVAILABLE', 'Account unavailable');
    await issue(context, user);
  });
  context.afterCommit?.();
  res.redirect(env.FRONTEND_URL + '/app');
});
