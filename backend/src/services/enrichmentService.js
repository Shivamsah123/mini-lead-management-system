/**
 * Service to enrich lead details using the public Random User API.
 * Handles errors gracefully and uses fallbacks if offline.
 */
async function enrichLeadData(name, email) {
  try {
    // Call external Random User API (no API key required)
    // We fetch a single user with location, picture, and cell phone number
    const response = await fetch('https://randomuser.me/api/?inc=location,picture,cell', {
      signal: AbortSignal.timeout(5000) // 5 seconds timeout
    });
    
    if (!response.ok) {
      throw new Error(`API returned status code: ${response.status}`);
    }
    
    const data = await response.json();
    const result = data.results && data.results[0];
    
    if (!result) {
      throw new Error('API returned empty results');
    }
    
    // Enrich based on random user data
    return {
      enriched: true,
      enriched_at: new Date().toISOString(),
      avatar_url: result.picture?.large || null,
      secondary_phone: result.cell || null,
      location: {
        city: result.location?.city || null,
        state: result.location?.state || null,
        country: result.location?.country || null,
      },
      company_prediction: {
        name: name + ' LLC',
        domain: email.split('@')[1] || 'unknown.com',
      },
      provider: 'Random User API'
    };
  } catch (error) {
    console.warn('Third party enrichment failed, using local fallback:', error.message);
    
    // Graceful fallback: enrich locally so lead creation doesn't fail
    return {
      enriched: false,
      enriched_at: new Date().toISOString(),
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150',
      secondary_phone: null,
      location: {
        city: 'Delhi',
        state: 'NCR',
        country: 'India',
      },
      company_prediction: {
        name: name + ' Corp',
        domain: email.split('@')[1] || 'unknown.com',
      },
      provider: 'Local Enrichment Fallback'
    };
  }
}

module.exports = {
  enrichLeadData,
};
