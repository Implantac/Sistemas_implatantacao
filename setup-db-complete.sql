-- Script completo para setup inicial PostgreSQL ERP
-- Execute no pgAdmin ou psql

-- 1. Criar banco
CREATE DATABASE implantacao;

-- 2. Conectar ao banco implantacao e executar resto

\c implantacao;

-- 3. Schema inicial + todas tabelas principais
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  cnpj VARCHAR(18) UNIQUE NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  address TEXT,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'consultant',
  company_id UUID REFERENCES companies(id),
  avatar TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Hash placeholder bloqueado. Crie/atualize o admin pelo bootstrap com BOOTSTRAP_ADMIN_PASSWORD.
INSERT INTO companies (id, name, cnpj, status) VALUES 
('accc438f-58a4-43a3-95c7-3824376256e1', 'USE Sistemas', '12.345.678/0001-99', 'active');

INSERT INTO users (name, email, password, role, company_id, is_active) VALUES 
('Admin USE', 'etcsuporte889@gmail.com', 'disabled-password-hash', 'admin_saas', 'accc438f-58a4-43a3-95c7-3824376256e1', true);

-- Tabelas essenciais para login funcionar
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  company_id UUID REFERENCES companies(id),
  status VARCHAR(50) DEFAULT 'planning',
  budget DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_projects_company ON projects(company_id);

-- Sucesso!
SELECT 'Database setup complete! Login ready.' as message;
