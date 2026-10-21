import express from 'express';
import { apiApp } from '../server/api';

const app = express();

// Vercel sends /api/* requests to this function. Pass the original API path
// through a query parameter so the existing Express routes keep working.
app.use((req, _res, next) => {
  const route = req.query.route;
  if (typeof route === 'string' && route.length > 0) {
    const queryStart = req.url.indexOf('?');
    const originalQuery = queryStart >= 0
      ? req.url.slice(queryStart + 1).split('&').filter((part) => !part.startsWith('route=')).join('&')
      : '';
    req.url = `/api/${route}${originalQuery ? `?${originalQuery}` : ''}`;
  }
  next();
});

app.use(apiApp);

export default app;
