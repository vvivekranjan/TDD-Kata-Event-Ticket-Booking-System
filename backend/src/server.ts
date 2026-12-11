import 'dotenv/config';
import { createApp } from './app';
import { parseEnv } from './config/env';

const env = parseEnv(process.env);
const app = createApp({ frontendUrl: env.FRONTEND_URL });

app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
