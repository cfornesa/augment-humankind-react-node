import { createApp } from './app.js';
import { readConfig, startupSummary } from './config.js';

const config = readConfig();
const port = config.port;
const app = createApp();

app.listen(port, () => {
  console.log(`API listening: ${startupSummary(config)}`);
});
