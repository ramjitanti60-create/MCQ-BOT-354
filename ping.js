
const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  const { url } = event.queryStringParameters;

  if (!url) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'No URL provided' }),
    };
  }

  try {
    console.log(`Cloud Engine: Pinging ${url}...`);
    const response = await fetch(url, { 
      method: 'GET',
      headers: { 'User-Agent': 'BotKeeper-Cloud-Watchdog/2.0' }
    });
    
    return {
      statusCode: 200,
      body: JSON.stringify({ 
        status: 'success', 
        message: 'Bot is alive', 
        timestamp: new Date().toISOString() 
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        status: 'error', 
        message: 'Bot server is down', 
        error: error.message 
      }),
    };
  }
};
