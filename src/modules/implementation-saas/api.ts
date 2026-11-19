import { httpClient } from '../../lib/httpClient';
import type { ImplementationSaaSOverview } from './types';

export const implementationSaaSApi = {
  async getOverview(organizationId: string): Promise<ImplementationSaaSOverview> {
    const response = await httpClient.get<ImplementationSaaSOverview>(
      `/platform/organizations/${organizationId}/dashboard`
    );
    if (!response.data?.tenant || !Array.isArray(response.data?.criticalImplementations)) {
      throw new Error('O indicador de implantação ainda não está conectado aos dados reais.');
    }
    return response.data;
  },
};
