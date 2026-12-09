import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';

const requestHeaders: Record<string, string> = {
  Accept: 'application/json',
  'User-Agent': 'USE-Sistemas-ERP/2.0 (+http://localhost)',
};

export class CnpjController {
  lookup = asyncHandler(async (req: Request, res: Response) => {
    const cleanedCnpj = String(req.params.cnpj || '').replace(/\D/g, '');
    if (cleanedCnpj.length !== 14) {
      res.status(400).json({ success: false, message: 'CNPJ invalido', code: 'INVALID_CNPJ' });
      return;
    }

    const brasilApiResponse = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanedCnpj}`, { headers: requestHeaders });
    if (brasilApiResponse.ok) {
      const data = await brasilApiResponse.json();
      res.json({ success: true, data });
      return;
    }

    const receitaWsResponse = await fetch(`https://www.receitaws.com.br/v1/cnpj/${cleanedCnpj}`, { headers: requestHeaders });
    if (receitaWsResponse.ok) {
      const fallback = await receitaWsResponse.json() as any;
      if (fallback.status === 'ERROR') {
        res.status(404).json({ success: false, message: 'CNPJ nao encontrado', code: 'NOT_FOUND' });
        return;
      }

      res.json({
        success: true,
        data: {
          cnpj: (fallback.cnpj || cleanedCnpj).replace(/\D/g, ''),
          razao_social: fallback.nome || '',
          nome_fantasia: fallback.fantasia || fallback.nome || '',
          descricao_tipo_logradouro: '',
          logradouro: fallback.logradouro || '',
          numero: fallback.numero || '',
          complemento: fallback.complemento || '',
          bairro: fallback.bairro || '',
          municipio: fallback.municipio || '',
          uf: fallback.uf || '',
          cep: (fallback.cep || '').replace(/\D/g, ''),
          ddd_telefone_1: (fallback.telefone || '').replace(/\D/g, ''),
          email: fallback.email || '',
          porte: fallback.porte || '',
          natureza_juridica: fallback.natureza_juridica || '',
          data_inicio_atividade: fallback.abertura || '',
          capital_social: fallback.capital_social || '0',
          descricao_situacao_cadastral: 'ATIVA',
          cnae_fiscal: fallback.atividade_principal?.[0]?.code || '',
          cnae_fiscal_descricao: fallback.atividade_principal?.[0]?.text || '',
        },
      });
      return;
    }

    res.status(502).json({ success: false, message: 'Servico de consulta indisponivel', code: 'EXTERNAL_SERVICE_ERROR' });
  });
}

