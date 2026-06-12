const db = require('../config/db');

// List Activity Logs
exports.listLogs = async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const parsedLimit = parseInt(limit, 10);

  try {
    // Count total log entries
    const countResult = await db.query('SELECT COUNT(*) FROM activity_logs');
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // Fetch logs with details of user and lead
    const query = `
      SELECT al.*, 
             u.name as user_name, u.role as user_role, u.email as user_email,
             l.name as lead_name, l.email as lead_email
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      LEFT JOIN leads l ON al.lead_id = l.id
      ORDER BY al.created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await db.query(query, [parsedLimit, offset]);

    res.status(200).json({
      logs: result.rows,
      pagination: {
        totalItems: totalCount,
        totalPages: Math.ceil(totalCount / parsedLimit),
        currentPage: parseInt(page, 10),
        limit: parsedLimit
      }
    });
  } catch (error) {
    console.error('List activity logs error:', error);
    res.status(500).json({ error: 'Server error retrieving activity logs.' });
  }
};
