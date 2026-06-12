/**
 * Simulates sending transactional emails.
 * In a real production setup, you would use @sendgrid/mail, resend, or nodemailer.
 */
async function sendEmailNotification({ to, subject, html }) {
  try {
    // In test environment, do not spam the console
    if (process.env.NODE_ENV !== 'test') {
      console.log('--- EMAIL OUTBOX SIMULATOR ---');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body (HTML length): ${html.length} chars`);
      console.log('------------------------------');
    }
    return { success: true, messageId: 'sim_' + Math.random().toString(36).substring(7) };
  } catch (error) {
    console.error('Failed to send email notification:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Helper to email agents when a lead is assigned to them.
 */
async function notifyAgentOfAssignment(agentEmail, agentName, leadName, leadId) {
  const subject = `New Lead Assigned: ${leadName}`;
  const html = `
    <h1>Hello ${agentName},</h1>
    <p>A new lead has been assigned to you in the Mini Lead Management System.</p>
    <ul>
      <li><strong>Lead Name:</strong> ${leadName}</li>
      <li><strong>Lead ID:</strong> ${leadId}</li>
    </ul>
    <p>Please log in to your dashboard to view the lead and start working.</p>
  `;
  return sendEmailNotification({ to: agentEmail, subject, html });
}

module.exports = {
  sendEmailNotification,
  notifyAgentOfAssignment,
};
