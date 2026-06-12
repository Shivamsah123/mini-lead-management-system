const db = require('../config/db');
const { assignLeadToLeastLoadedAgent } = require('../services/leadAssignmentService');
const { enrichLeadData } = require('../services/enrichmentService');
const { notifyAgentOfAssignment } = require('../services/emailService');

// Create Lead
exports.createLead = async (req, res) => {
  const { name, email, phone, source, notes } = req.body;

  if (!name || !email || !phone || !source) {
    return res.status(400).json({ error: 'Name, email, phone, and source are required.' });
  }

  try {
    // 1. Enrich Lead Data
    const enrichmentData = await enrichLeadData(name, email);

    // Start database transaction
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      // 2. Insert Lead
      const insertQuery = `
        INSERT INTO leads (name, email, phone, source, notes, status, enrichment_data)
        VALUES ($1, $2, $3, $4, $5, 'New', $6)
        RETURNING *;
      `;
      
      const insertResult = await client.query(insertQuery, [
        name,
        email.toLowerCase(),
        phone,
        source,
        notes || '',
        JSON.stringify(enrichmentData)
      ]);
      
      const newLead = insertResult.rows[0];

      // 3. Log Creation Activity
      await client.query(
        'INSERT INTO activity_logs (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
        [newLead.id, req.user.id, 'Lead Created', `Lead "${name}" created by ${req.user.name}`]
      );

      await client.query('COMMIT');

      // 4. Run Auto-Assignment (outside user creation transaction, or in a separate step)
      // The auto-assignment service runs its own update + activity logging
      const assignedAgentId = await assignLeadToLeastLoadedAgent(newLead.id);

      // Fetch the updated lead with assignee name
      const finalResult = await db.query(`
        SELECT l.*, u.name as assignee_name, u.email as assignee_email
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        WHERE l.id = $1
      `, [newLead.id]);
      
      const finalizedLead = finalResult.rows[0];

      // 5. Send Email Notification to the agent if assigned
      if (assignedAgentId && finalizedLead.assignee_email) {
        await notifyAgentOfAssignment(
          finalizedLead.assignee_email,
          finalizedLead.assignee_name,
          finalizedLead.name,
          finalizedLead.id
        );
      }

      res.status(201).json({
        message: 'Lead created successfully',
        lead: finalizedLead
      });
    } catch (transactionError) {
      await client.query('ROLLBACK');
      throw transactionError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({ error: 'Server error during lead creation.' });
  }
};

// List Leads
exports.listLeads = async (req, res) => {
  const { page = 1, limit = 10, search = '', status = '', source = '', sortBy = 'created_at', order = 'desc' } = req.query;
  const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
  const parsedLimit = parseInt(limit, 10);

  const queryParams = [];
  let queryConditions = [];

  // Role-based filtering
  if (req.user.role === 'Agent') {
    queryParams.push(req.user.id);
    queryConditions.push(`l.assigned_to = $${queryParams.length}`);
  }

  // Filter: Search Name/Email/Phone
  if (search) {
    queryParams.push(`%${search.toLowerCase()}%`);
    queryConditions.push(`(lower(l.name) LIKE $${queryParams.length} OR lower(l.email) LIKE $${queryParams.length} OR l.phone LIKE $${queryParams.length})`);
  }

  // Filter: Status
  if (status) {
    queryParams.push(status);
    queryConditions.push(`l.status = $${queryParams.length}`);
  }

  // Filter: Source
  if (source) {
    queryParams.push(source);
    queryConditions.push(`l.source = $${queryParams.length}`);
  }

  const whereClause = queryConditions.length > 0 ? `WHERE ${queryConditions.join(' AND ')}` : '';

  // Prevent SQL injection on sorting
  const allowedSortFields = ['name', 'email', 'status', 'source', 'created_at', 'updated_at'];
  const sortField = allowedSortFields.includes(sortBy) ? `l.${sortBy}` : 'l.created_at';
  const sortOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  try {
    // 1. Fetch total count
    const countQuery = `
      SELECT COUNT(*) 
      FROM leads l
      ${whereClause}
    `;
    const countResult = await db.query(countQuery, queryParams);
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // 2. Fetch list with pagination
    // Add page-specific query parameters
    queryParams.push(parsedLimit);
    const limitPlaceholder = `$${queryParams.length}`;
    queryParams.push(offset);
    const offsetPlaceholder = `$${queryParams.length}`;

    const selectQuery = `
      SELECT l.*, u.name as assignee_name, u.email as assignee_email
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      ${whereClause}
      ORDER BY ${sortField} ${sortOrder}
      LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
    `;

    const result = await db.query(selectQuery, queryParams);

    res.status(200).json({
      leads: result.rows,
      pagination: {
        totalItems: totalCount,
        totalPages: Math.ceil(totalCount / parsedLimit),
        currentPage: parseInt(page, 10),
        limit: parsedLimit
      }
    });
  } catch (error) {
    console.error('List leads error:', error);
    res.status(500).json({ error: 'Server error listing leads.' });
  }
};

// Get Lead by ID
exports.getLeadById = async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      SELECT l.*, u.name as assignee_name, u.email as assignee_email
      FROM leads l
      LEFT JOIN users u ON l.assigned_to = u.id
      WHERE l.id = $1
    `;
    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const lead = result.rows[0];

    // Authorization validation for Agents
    if (req.user.role === 'Agent' && lead.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You cannot view this lead.' });
    }

    // Fetch specific activity logs for this lead
    const logsQuery = `
      SELECT al.*, u.name as user_name, u.role as user_role, u.email as user_email
      FROM activity_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE al.lead_id = $1
      ORDER BY al.created_at DESC
    `;
    const logsResult = await db.query(logsQuery, [id]);

    res.status(200).json({
      lead,
      logs: logsResult.rows
    });
  } catch (error) {
    console.error('Get lead detail error:', error);
    res.status(500).json({ error: 'Server error loading lead details.' });
  }
};

// Update Lead
exports.updateLead = async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, source, status, assigned_to, notes } = req.body;

  try {
    // 1. Fetch current lead state
    const currentResult = await db.query('SELECT * FROM leads WHERE id = $1', [id]);
    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const currentLead = currentResult.rows[0];

    // Authorization validation
    if (req.user.role === 'Agent') {
      // Agents can only update status & notes on leads assigned to them
      if (currentLead.assigned_to !== req.user.id) {
        return res.status(403).json({ error: 'Forbidden. You do not own this lead.' });
      }

      // Filter input: Agents cannot edit name, email, phone, source, or assigned_to
      if (name || email || phone || source || assigned_to !== undefined) {
        return res.status(403).json({ error: 'Forbidden. Agents can only update lead Status and Notes.' });
      }
    }

    // Build update query dynamically
    const fieldsToUpdate = {};
    const logEntries = [];

    if (req.user.role === 'Admin' || req.user.role === 'Manager') {
      if (name !== undefined && name !== currentLead.name) fieldsToUpdate.name = name;
      if (email !== undefined && email !== currentLead.email) fieldsToUpdate.email = email.toLowerCase();
      if (phone !== undefined && phone !== currentLead.phone) fieldsToUpdate.phone = phone;
      if (source !== undefined && source !== currentLead.source) fieldsToUpdate.source = source;
      
      if (assigned_to !== undefined && assigned_to !== currentLead.assigned_to) {
        fieldsToUpdate.assigned_to = assigned_to;
        logEntries.push({
          action: 'Lead Assigned',
          details: assigned_to 
            ? `Lead assigned manually by ${req.user.name}` 
            : `Lead unassigned manually by ${req.user.name}`
        });
      }
    }

    // Shared updates
    if (status !== undefined && status !== currentLead.status) {
      const validStatuses = ['New', 'Contacted', 'Qualified', 'Lost', 'Won'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid lead status.' });
      }
      fieldsToUpdate.status = status;
      logEntries.push({
        action: 'Status Changed',
        details: `Status updated from "${currentLead.status}" to "${status}" by ${req.user.name}`
      });
    }

    if (notes !== undefined && notes !== currentLead.notes) {
      fieldsToUpdate.notes = notes;
    }

    // If no changes, return lead
    if (Object.keys(fieldsToUpdate).length === 0) {
      return res.status(200).json({ message: 'No changes detected.', lead: currentLead });
    }

    // Add updated_at timestamp
    fieldsToUpdate.updated_at = new Date();

    // Build SQL query
    const setClause = [];
    const values = [];
    let counter = 1;

    for (const [key, val] of Object.entries(fieldsToUpdate)) {
      setClause.push(`${key} = $${counter}`);
      values.push(val);
      counter++;
    }

    values.push(id);
    const updateQuery = `
      UPDATE leads
      SET ${setClause.join(', ')}
      WHERE id = $${counter}
      RETURNING *;
    `;

    // Start transaction to execute update and log events
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const updateResult = await client.query(updateQuery, values);
      const updatedLead = updateResult.rows[0];

      // Add general update log if no specific status/assigned action happened
      if (logEntries.length === 0) {
        logEntries.push({
          action: 'Lead Updated',
          details: `Lead details updated by ${req.user.name}`
        });
      }

      // Execute all log entries
      for (const log of logEntries) {
        await client.query(
          'INSERT INTO activity_logs (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)',
          [id, req.user.id, log.action, log.details]
        );
      }

      await client.query('COMMIT');

      // Fetch final updated lead with names
      const finalResult = await db.query(`
        SELECT l.*, u.name as assignee_name, u.email as assignee_email
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        WHERE l.id = $1
      `, [id]);

      res.status(200).json({
        message: 'Lead updated successfully',
        lead: finalResult.rows[0]
      });
    } catch (transactionError) {
      await client.query('ROLLBACK');
      throw transactionError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({ error: 'Server error during lead update.' });
  }
};

// Delete Lead
exports.deleteLead = async (req, res) => {
  const { id } = req.params;

  try {
    const checkResult = await db.query('SELECT name FROM leads WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    const leadName = checkResult.rows[0].name;

    await db.query('DELETE FROM leads WHERE id = $1', [id]);

    // Note: Log entries cascade delete automatically in DB.
    // Console log for observability
    console.log(`[OBSERVABILITY] Lead ID ${id} (${leadName}) was deleted by User ${req.user.name} (${req.user.role})`);

    res.status(200).json({ message: `Lead "${leadName}" deleted successfully.` });
  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({ error: 'Server error deleting lead.' });
  }
};
