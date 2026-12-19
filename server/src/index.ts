import { checkAiStatus } from './ai/visionClient.js';
import { createApp } from './app.js';
import { config } from './config.js';

/** Starts the API server. Run it with: npm run dev */
createApp().listen(config.port, async () => {
  console.log(`DatePe Photo Analyzer API is running on http://localhost:${config.port}`);

  // Tell the developer straight away whether the AI step will work.
  const ai = await checkAiStatus();
  if (ai.state === 'ready') console.log(ai.message);
  else console.log(`AI not in use: ${ai.message} Reports will use the technical checks only.`);
});
