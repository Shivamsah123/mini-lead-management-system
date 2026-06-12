-- Seed Users
-- Hashed passwords correspond to: 'password123'
-- Hashed using bcrypt: $2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS

INSERT INTO users (name, email, password_hash, role) VALUES
('System Admin', 'admin@leadsys.com', '$2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS', 'Admin'),
('John Manager', 'manager@leadsys.com', '$2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS', 'Manager'),
('Alice Agent', 'alice@leadsys.com', '$2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS', 'Agent'),
('Bob Agent', 'bob@leadsys.com', '$2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS', 'Agent'),
('Charlie Agent', 'charlie@leadsys.com', '$2a$10$.lTXMUHS6nC7SmzP1SnKOOjx2dAFLTRvk/HBBZHEk27crhzsZYxsS', 'Agent');

-- Seed Leads
INSERT INTO leads (name, email, phone, source, status, assigned_to, notes, enrichment_data) VALUES
('Acme Corp', 'contact@acme.com', '+1-555-0199', 'Website', 'New', 3, 'Interested in our enterprise plan.', '{"company": "Acme Corp", "industry": "Technology", "employee_count": 500}'),
('Globex Biotech', 'info@globex.com', '+1-555-0144', 'LinkedIn', 'Contacted', 4, 'Follow up next Tuesday.', '{"company": "Globex Biotech", "industry": "Healthcare", "employee_count": 120}'),
('Initech Software', 'hr@initech.com', '+1-555-0122', 'Cold Call', 'Qualified', 3, 'Demo scheduled.', '{"company": "Initech Software", "industry": "Software", "employee_count": 45}'),
('Umbrella Corp', 'safety@umbrella.com', '+1-555-0177', 'Referral', 'Lost', 5, 'Budget mismatch.', '{"company": "Umbrella Corp", "industry": "Pharmaceuticals", "employee_count": 10000}'),
('Veer Industries', 'hello@veer.in', '+91-98765-43210', 'Website', 'Won', 4, 'Contract signed!', '{"company": "Veer Industries", "industry": "Manufacturing", "employee_count": 2500}');

-- Seed Activity Logs
INSERT INTO activity_logs (lead_id, user_id, action, details) VALUES
(1, 2, 'Lead Created', 'Lead created by John Manager'),
(1, 2, 'Lead Assigned', 'Assigned automatically to Alice Agent (least workload)'),
(2, 2, 'Lead Created', 'Lead created by John Manager'),
(2, 2, 'Lead Assigned', 'Assigned automatically to Bob Agent (least workload)'),
(2, 3, 'Status Changed', 'Status updated from New to Contacted by Alice Agent'),
(3, 2, 'Lead Created', 'Lead created by John Manager'),
(3, 2, 'Lead Assigned', 'Assigned automatically to Alice Agent (least workload)'),
(4, 2, 'Lead Created', 'Lead created by John Manager'),
(4, 2, 'Lead Assigned', 'Assigned automatically to Charlie Agent (least workload)'),
(5, 2, 'Lead Created', 'Lead created by John Manager'),
(5, 2, 'Lead Assigned', 'Assigned automatically to Bob Agent (least workload)'),
(5, 4, 'Status Changed', 'Status updated from Contacted to Won by Bob Agent');
