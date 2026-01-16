export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get API key from environment variable
  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  // Get the decision data from request
  const { decision, driving, matter } = req.body;

  if (!decision || !driving || !matter) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Build the prompt
  const prompt = `You are helping someone clarify a decision. They have answered two questions:

1. "What is driving this decision right now?" 
Their answer: "${driving}"

2. "What will matter most after you've decided?"
Their answer: "${matter}"

Your job is to synthesize their answers into clearer language. Do NOT give advice. Do NOT say what they should do. Simply reflect back what's happening in clearer terms.

Write 2-3 sentences that:
- Clarify what's actually driving this decision (in clearer language than they used)
- Name what the later consequence or accountability is (in clearer language than they used)
- Show the tension or tradeoff between the two

Keep it direct, serious, and non-judgmental. No coaching language. No "you should" statements.

Decision being made: ${decision}`;

  try {
    // Call Anthropic API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Anthropic API error:', error);
      return res.status(500).json({ 
        error: error.error?.message || 'API request failed' 
      });
    }

    const data = await response.json();
    const synthesis = data.content[0].text;

    return res.status(200).json({ synthesis });

  } catch (error) {
    console.error('Synthesis error:', error);
    return res.status(500).json({ 
      error: 'Failed to process synthesis' 
    });
  }
}
