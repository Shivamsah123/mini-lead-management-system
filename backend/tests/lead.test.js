const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const db = require('../src/config/db');

// Mock the database pool/query methods
jest.mock('../src/config/db', () => {
  const mPool = {
    connect: jest.fn(),
    query: jest.fn(),
    on: jest.fn(),
    end: jest.fn(),
  };
  return {
    query: jest.fn(),
    pool: mPool,
  };
});

// Mock enrichment service
jest.mock('../src/services/enrichmentService', () => ({
  enrichLeadData: jest.fn().mockResolvedValue({
    enriched: true,
    avatar_url: 'https://example.com/avatar.jpg',
    secondary_phone: '123-456-7890',
    location: { city: 'Test City', state: 'TS', country: 'TC' },
    provider: 'Random User API Mock'
  })
}));

// Mock email service
jest.mock('../src/services/emailService', () => ({
  sendEmailNotification: jest.fn().mockResolvedValue({ success: true }),
  notifyAgentOfAssignment: jest.fn().mockResolvedValue({ success: true })
}));

describe('Authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject login with missing credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({});
    
    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('error');
  });

  it('should authenticate user and return token', async () => {
    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash('password123', 10);
    const mockUser = {
      id: 1,
      name: 'Test Agent',
      email: 'test@agent.com',
      password_hash: passwordHash,
      role: 'Agent',
    };

    db.query.mockResolvedValueOnce({ rows: [mockUser] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@agent.com', password: 'password123' });

    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toEqual('test@agent.com');
  });
});

describe('Leads API Role Protection', () => {
  let agentToken;
  let managerToken;

  beforeAll(() => {
    agentToken = jwt.sign(
      { id: 3, name: 'Alice Agent', email: 'alice@agent.com', role: 'Agent' },
      process.env.JWT_SECRET || 'supersecretjwtkey12345!'
    );
    managerToken = jwt.sign(
      { id: 2, name: 'John Manager', email: 'manager@leadsys.com', role: 'Manager' },
      process.env.JWT_SECRET || 'supersecretjwtkey12345!'
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should block unauthenticated requests to leads listing', async () => {
    const res = await request(app).get('/api/leads');
    expect(res.statusCode).toEqual(401);
  });

  it('should allow agents to view leads', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ count: '1' }] }) // Count query
      .mockResolvedValueOnce({ rows: [{ id: 1, name: 'Lead 1', assigned_to: 3 }] }); // Select query

    const res = await request(app)
      .get('/api/leads')
      .set('Authorization', `Bearer ${agentToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('leads');
  });

  it('should block agents from creating leads', async () => {
    const res = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ name: 'New Lead', email: 'lead@mail.com', phone: '123456', source: 'Web' });

    expect(res.statusCode).toEqual(403);
  });

  it('should allow managers to create leads', async () => {
    // Mock Transaction connection
    const mockClient = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [] }) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 10, name: 'New Lead', email: 'lead@mail.com' }] }) // INSERT
        .mockResolvedValueOnce({ rows: [] }) // Log insert
        .mockResolvedValueOnce({ rows: [] }), // COMMIT
      release: jest.fn(),
    };
    db.pool.connect.mockResolvedValueOnce(mockClient);

    // Mock auto-assignment query returns
    db.query
      .mockResolvedValueOnce({ rows: [{ assigned_to: 3 }] }) // Auto assignment service UPDATE query
      .mockResolvedValueOnce({ rows: [{ name: 'Alice Agent', email: 'alice@agent.com' }] }) // Agent fetch
      .mockResolvedValueOnce({ rows: [] }) // Log assignment
      .mockResolvedValueOnce({
        rows: [{
          id: 10,
          name: 'New Lead',
          email: 'lead@mail.com',
          assignee_name: 'Alice Agent',
          assignee_email: 'alice@agent.com'
        }]
      }); // Final select query

    const res = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'New Lead', email: 'lead@mail.com', phone: '123456', source: 'Web' });

    expect(res.statusCode).toEqual(201);
    expect(res.body.lead.name).toEqual('New Lead');
  });
});
