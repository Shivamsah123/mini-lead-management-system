const db = require('../config/db');

/**
 * Assigns a lead to the least-loaded agent.
 * Handles concurrency safely using an atomic UPDATE query with a subquery.
 * @param {number} leadId - The ID of the lead to assign.
 * @param {object} client - Optional database client for transaction scope.
 * @returns {Promise<number|null>} - The ID of the assigned agent, or null if no agents are available.
 */
async function assignLeadToLeastLoadedAgent(leadId, client = db) {
  try {
    // Single atomic update that locks the row and assigns to the agent with the lowest count
    // Tie-breaker uses user ID to distribute evenly (deterministically acts as round-robin for ties)
    const queryText = `
      UPDATE leads 
      SET assigned_to = (
        SELECT u.id
        FROM users u
        LEFT JOIN leads l ON u.id = l.assigned_to
        WHERE u.role = 'Agent'
        GROUP BY u.id
        ORDER BY COUNT(l.id) ASC, u.id ASC
        LIMIT 1
      )
      WHERE id = $1
      RETURNING assigned_to;
    `;
    
    const result = await client.query(queryText, [leadId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    const assignedAgentId = result.rows[0].assigned_to;
    
    if (assignedAgentId) {
      // Create activity log for lead assignment
      const agentDetails = await client.query('SELECT name, email FROM users WHERE id = $1', [assignedAgentId]);
      const agentName = agentDetails.rows[0]?.name || 'Agent';
      
      await client.query(
        'INSERT INTO activity_logs (lead_id, user_id, action, details) VALUES ($1, NULL, $2, $3)',
        [leadId, 'Lead Assigned', `Lead auto-assigned to agent ${agentName} (${agentDetails.rows[0]?.email})`]
      );
    }
    
    return assignedAgentId;
  } catch (error) {
    console.error('Error in lead auto-assignment service:', error);
    throw error;
  }
}

module.exports = {
  assignLeadToLeastLoadedAgent,
};
