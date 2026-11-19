import { BaseRepository, type QueryOptions } from './BaseRepository';
import type { Company } from '../types';

export class CompanyRepository extends BaseRepository {
  constructor() {
    super('companies');
  }

  async findAll(organizationId: string, opts: QueryOptions = {}): Promise<Company[]> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { clause } = this.buildPagination(opts);
    const orderBy = this.buildOrderBy({ orderBy: 'created_at', orderDirection: 'DESC', ...opts });

    const { rows } = await this.exec<Company>(
      `SELECT id, organization_id AS "organizationId", name, fantasy_name AS "fantasyName",
              cnpj, segment, implanted_system AS "implantedSystem", responsible_name AS "responsibleName",
              email, phone, status,
              address, contract_data AS "contractData",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM companies
       WHERE organization_id = $1
       ${orderBy}
       ${clause}`,
      [orgId],
      orgId,
      'CompanyRepository.findAll'
    );
    return rows;
  }

  async findById(id: string, organizationId: string): Promise<Company | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<Company>(
      `SELECT id, organization_id AS "organizationId", name, fantasy_name AS "fantasyName",
              cnpj, segment, implanted_system AS "implantedSystem", responsible_name AS "responsibleName",
              email, phone, status,
              address, contract_data AS "contractData",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM companies
       WHERE id = $1 AND organization_id = $2
       LIMIT 1`,
      [id, orgId],
      orgId,
      'CompanyRepository.findById'
    );
    return rows[0] || null;
  }

  async create(data: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>, organizationId: string): Promise<Company> {
    const orgId = this.normalizeOrganizationId(organizationId, data.organizationId);
    const { rows } = await this.exec<Company>(
      `INSERT INTO companies (organization_id, name, fantasy_name, cnpj, segment, implanted_system,
                             responsible_name, email, phone, status, address, contract_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, organization_id AS "organizationId", name, fantasy_name AS "fantasyName",
                 cnpj, segment, implanted_system AS "implantedSystem", responsible_name AS "responsibleName",
                 email, phone, status,
                 address, contract_data AS "contractData",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [orgId, data.name, data.fantasyName, data.cnpj, data.segment || null,
       data.implantedSystem || null, data.responsibleName || null, data.email, data.phone,
       data.status || 'lead', JSON.stringify(data.address || {}), JSON.stringify(data.contractData || {})],
      orgId,
      'CompanyRepository.create'
    );
    return rows[0];
  }

  async update(id: string, data: Partial<Company>, organizationId: string): Promise<Company | null> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
    if (data.fantasyName !== undefined) { fields.push(`fantasy_name = $${idx++}`); values.push(data.fantasyName); }
    if (data.cnpj !== undefined) { fields.push(`cnpj = $${idx++}`); values.push(data.cnpj); }
    if (data.segment !== undefined) { fields.push(`segment = $${idx++}`); values.push(data.segment); }
    if (data.implantedSystem !== undefined) { fields.push(`implanted_system = $${idx++}`); values.push(data.implantedSystem); }
    if (data.responsibleName !== undefined) { fields.push(`responsible_name = $${idx++}`); values.push(data.responsibleName); }
    if (data.email !== undefined) { fields.push(`email = $${idx++}`); values.push(data.email); }
    if (data.phone !== undefined) { fields.push(`phone = $${idx++}`); values.push(data.phone); }
    if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
    if (data.address !== undefined) { fields.push(`address = $${idx++}`); values.push(JSON.stringify(data.address)); }
    if (data.contractData !== undefined) { fields.push(`contract_data = $${idx++}`); values.push(JSON.stringify(data.contractData)); }

    if (fields.length === 0) return this.findById(id, orgId);

    values.push(id, orgId);
    const { rows } = await this.exec<Company>(
      `UPDATE companies
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx++} AND organization_id = $${idx}
       RETURNING id, organization_id AS "organizationId", name, fantasy_name AS "fantasyName",
                 cnpj, segment, implanted_system AS "implantedSystem", responsible_name AS "responsibleName",
                 email, phone, status,
                 address, contract_data AS "contractData",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
      orgId,
      'CompanyRepository.update'
    );
    return rows[0] || null;
  }

  async delete(id: string, organizationId: string): Promise<boolean> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rowCount } = await this.exec(
      'DELETE FROM companies WHERE id = $1 AND organization_id = $2',
      [id, orgId],
      orgId,
      'CompanyRepository.delete'
    );
    return (rowCount || 0) > 0;
  }

  async count(organizationId: string): Promise<number> {
    const orgId = this.normalizeOrganizationId(organizationId);
    const { rows } = await this.exec<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM companies WHERE organization_id = $1',
      [orgId],
      orgId
    );
    return parseInt(rows[0]?.count || '0', 10);
  }
}

